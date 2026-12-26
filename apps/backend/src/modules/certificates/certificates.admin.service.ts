import type { CertificateDto, RoleSlug } from "@portfolio/shared-types";
import { certificateUpsertSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import {
  assertSupabaseWriteOk,
  requireSupabaseAdminClient,
} from "../../database/supabaseAdmin.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";

function normalizeCertificateStorageRef(
  env: BackendEnv,
  rawUrlOrPath: string | null | undefined,
): string | null {
  if (!rawUrlOrPath) return null;
  const trimmed = rawUrlOrPath.trim();
  if (!trimmed) return null;

  // Recover canonical private/<file> when editing a certificate loaded with a signed URL
  if (env.supabaseUrl) {
    const base = env.supabaseUrl.replace(/\/+$/, "");
    for (const prefix of [
      `${base}/storage/v1/object/sign/certificate-assets/`,
      `${base}/storage/v1/object/public/certificate-assets/`,
    ]) {
      if (trimmed.startsWith(prefix)) {
        const rel = trimmed.slice(prefix.length).split("?")[0] ?? "";
        return decodeURIComponent(rel).replace(/^\/+/, "") || null;
      }
    }
  }

  return trimmed;
}
import { HttpError } from "../../middleware/errorHandler.js";
import { recordAdminActivity } from "../../services/activityLog.service.js";
import {
  getDevCmsStore,
  markDevCatalogMutated,
  persistDevCmsStore,
} from "../../services/devCmsStore.js";
import { resolvePrivateAssetSignedUrl } from "../storage/storage.service.js";

export async function listAdminCertificates(env: BackendEnv): Promise<{
  certificates: CertificateDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = requireSupabaseAdminClient(env, "list certificates");
  if (!supabase) {
    const store = getDevCmsStore(env);
    return {
      certificates: [...store.certificates].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
      ),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("certificates")
    .select(
      "slug,title,issuer,issuer_key,credential_id,issue_date,summary,verify_url,preview_storage_bucket,preview_storage_path,pdf_storage_bucket,pdf_storage_path,is_published,display_order,role_certificates(roles(slug))",
    )
    .order("display_order", { ascending: true });

  if (error || !data) {
    throw new HttpError(502, "Failed to load certificates from Supabase.");
  }

  const certificates: CertificateDto[] = await Promise.all(
    data.map(async (row) => {
      let previewImageUrl: string | null = null;
      const previewBucket = row.preview_storage_bucket || "certificate-assets";
      if (row.preview_storage_path) {
        if (
          row.preview_storage_path.startsWith("private/") &&
          previewBucket === "certificate-assets"
        ) {
          const signed = await supabase.storage
            .from(previewBucket)
            .createSignedUrl(row.preview_storage_path, 900);
          previewImageUrl = signed.data?.signedUrl ?? null;
        } else {
          previewImageUrl = resolvePublicAssetUrl(
            env.supabaseUrl,
            previewBucket,
            row.preview_storage_path,
          );
        }
      }

      const relatedRoleIds: RoleSlug[] = Array.isArray(row.role_certificates)
        ? row.role_certificates
            .map((rc) => {
              const r = Array.isArray(rc.roles) ? rc.roles[0] : rc.roles;
              return r?.slug as RoleSlug | undefined;
            })
            .filter((s): s is RoleSlug => Boolean(s))
        : [];

      return {
        id: row.slug,
        name: row.title,
        issuer: row.issuer,
        logoKey: (row.issuer_key || "generic") as CertificateDto["logoKey"],
        issueDate: row.issue_date ?? null,
        credentialId: row.credential_id ?? null,
        verifyUrl: row.verify_url ?? null,
        documentUrl: null,
        pdfPath: row.pdf_storage_path ?? null,
        hasPrivatePdf: Boolean(row.pdf_storage_path),
        previewImageUrl,
        focusTag: row.summary,
        isPublished: row.is_published !== false,
        displayOrder: row.display_order ?? 0,
        relatedRoleIds,
      };
    }),
  );

  return { certificates, source: "supabase" };
}

export async function upsertAdminCertificate(
  env: BackendEnv,
  payload: unknown,
  actorUsername: string,
  targetSlug?: string,
): Promise<CertificateDto> {
  const raw =
    payload && typeof payload === "object"
      ? { ...(payload as Record<string, unknown>) }
      : {};
  if (targetSlug && !raw.id) {
    raw.id = targetSlug;
  }
  const parsed = certificateUpsertSchema.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid certificate payload.",
    );
  }
  const input = parsed.data;
  const lookupSlug = targetSlug ?? input.id;

  const supabase = requireSupabaseAdminClient(env, "save certificate");
  if (!supabase) {
    const store = getDevCmsStore(env);
    const existing = store.certificates.find((c) => c.id === lookupSlug);
    const pdfPath =
      input.pdfPath !== undefined ? input.pdfPath || null : (existing?.pdfPath ?? null);

    const dto: CertificateDto = {
      id: input.id,
      name: input.name,
      issuer: input.issuer,
      logoKey: input.logoKey,
      issueDate: input.issueDate || null,
      credentialId: input.credentialId || null,
      verifyUrl: input.verifyUrl || null,
      documentUrl: null,
      pdfPath,
      hasPrivatePdf: Boolean(pdfPath),
      previewImageUrl: input.previewImageUrl || null,
      focusTag: input.focusTag || `${input.issuer} credential`,
      isPublished: input.isPublished,
      displayOrder: input.displayOrder,
      relatedRoleIds: input.relatedRoleIds,
    };

    const idx = store.certificates.findIndex((c) => c.id === lookupSlug);
    if (idx >= 0) {
      store.certificates[idx] = dto;
    } else {
      store.certificates.push(dto);
    }

    for (const role of store.roles) {
      const assigned = new Set(role.assignedCertificateIds ?? []);
      assigned.delete(lookupSlug);
      if (input.relatedRoleIds.includes(role.id)) {
        assigned.add(dto.id);
      }
      role.assignedCertificateIds = Array.from(assigned);
    }

    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: idx >= 0 ? "update_certificate" : "create_certificate",
      entityType: "certificate",
      entityId: dto.id,
      summary: `${idx >= 0 ? "Updated" : "Created"} certificate "${dto.name}".`,
    });
    return dto;
  }

  const { data: existingCert } = await supabase
    .from("certificates")
    .select("id,pdf_storage_path")
    .eq("slug", lookupSlug)
    .maybeSingle();

  const pdfPathValue =
    input.pdfPath !== undefined
      ? input.pdfPath || null
      : (existingCert?.pdf_storage_path ?? null);

  const rowValues = {
    slug: input.id,
    title: input.name,
    issuer: input.issuer,
    issuer_key: input.logoKey,
    credential_id: input.credentialId || null,
    issue_date: input.issueDate || null,
    summary: input.focusTag || `${input.issuer} verified credential`,
    verify_url: input.verifyUrl || null,
    preview_storage_bucket: "certificate-assets",
    preview_storage_path: normalizeCertificateStorageRef(env, input.previewImageUrl),
    pdf_storage_bucket: "certificate-assets",
    pdf_storage_path: pdfPathValue,
    is_published: input.isPublished,
    display_order: input.displayOrder,
  };

  let certUuid: string;
  if (existingCert) {
    const { error: updErr } = await supabase
      .from("certificates")
      .update(rowValues)
      .eq("id", existingCert.id);
    if (updErr) {
      throw new HttpError(400, `Could not update certificate: ${updErr.message}`);
    }
    certUuid = existingCert.id;
  } else {
    const { data: insData, error: insErr } = await supabase
      .from("certificates")
      .insert(rowValues)
      .select("id")
      .single();
    if (insErr || !insData) {
      throw new HttpError(400, `Could not create certificate: ${insErr?.message ?? "unknown"}`);
    }
    certUuid = insData.id;
  }

  const { error: delCertRoleErr } = await supabase
    .from("role_certificates")
    .delete()
    .eq("certificate_id", certUuid);
  assertSupabaseWriteOk(delCertRoleErr, "clear certificate role assignments");
  if (input.relatedRoleIds.length > 0) {
    const { data: roleRows, error: roleLookupErr } = await supabase
      .from("roles")
      .select("id,slug")
      .in("slug", input.relatedRoleIds);
    assertSupabaseWriteOk(roleLookupErr, "lookup roles for certificate");
    const links = (roleRows ?? []).map((r, idx) => ({
      role_id: r.id,
      certificate_id: certUuid,
      display_order: idx + 1,
    }));
    if (links.length > 0) {
      const { error: insCertRoleErr } = await supabase
        .from("role_certificates")
        .insert(links);
      assertSupabaseWriteOk(insCertRoleErr, "save certificate role assignments");
    }
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: existingCert ? "update_certificate" : "create_certificate",
    entityType: "certificate",
    entityId: input.id,
    summary: `${existingCert ? "Updated" : "Created"} certificate "${input.name}".`,
  });

  const { certificates } = await listAdminCertificates(env);
  return certificates.find((c) => c.id === input.id) ?? certificates[0];
}

export async function deleteAdminCertificate(
  env: BackendEnv,
  slug: string,
  actorUsername: string,
): Promise<void> {
  const supabase = requireSupabaseAdminClient(env, "delete certificate");
  if (!supabase) {
    const store = getDevCmsStore(env);
    const idx = store.certificates.findIndex((c) => c.id === slug);
    if (idx < 0) {
      throw new HttpError(404, `Certificate "${slug}" not found.`);
    }
    const [removed] = store.certificates.splice(idx, 1);
    for (const r of store.roles) {
      if (r.assignedCertificateIds) {
        r.assignedCertificateIds = r.assignedCertificateIds.filter((cid) => cid !== slug);
      }
    }
    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: "delete_certificate",
      entityType: "certificate",
      entityId: slug,
      summary: `Deleted certificate "${removed.name}".`,
    });
    return;
  }

  const { error, data } = await supabase
    .from("certificates")
    .delete()
    .eq("slug", slug)
    .select("title")
    .maybeSingle();

  if (error || !data) {
    throw new HttpError(404, `Certificate "${slug}" could not be deleted or was not found.`);
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: "delete_certificate",
    entityType: "certificate",
    entityId: slug,
    summary: `Deleted certificate "${data.title}".`,
  });
}

export async function getCertificatePrivatePdfUrl(
  env: BackendEnv,
  slug: string,
): Promise<string> {
  const { certificates } = await listAdminCertificates(env);
  const cert = certificates.find((c) => c.id === slug);
  if (!cert || !cert.pdfPath) {
    throw new HttpError(404, "No private PDF document is attached to this certificate.");
  }
  if (cert.pdfPath.startsWith("http://") || cert.pdfPath.startsWith("https://")) {
    return cert.pdfPath;
  }
  return resolvePrivateAssetSignedUrl(env, "certificate-assets", cert.pdfPath);
}
