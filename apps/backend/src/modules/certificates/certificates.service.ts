import type { CertificateDto, RoleSlug } from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import {
  getSupabaseAdminClient,
  getSupabaseReadClient,
} from "../../database/supabaseAdmin.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";
import {
  getDevCmsStore,
  hasDevCatalogMutations,
} from "../../services/devCmsStore.js";

export async function listCertificates(env: BackendEnv): Promise<{
  certificates: CertificateDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = getSupabaseReadClient(env);
  const supabaseAdmin = getSupabaseAdminClient(env);
  if (!supabase || hasDevCatalogMutations(env)) {
    const store = getDevCmsStore(env);
    return {
      certificates: [...store.certificates]
        .filter((c) => c.isPublished !== false)
        .map((c) => ({
          ...c,
          // Never expose internal private storage paths on public responses
          pdfPath: undefined,
          documentUrl: null,
        }))
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("certificates")
    .select(
      "slug,title,issuer,issuer_key,credential_id,issue_date,summary,verify_url,preview_storage_bucket,preview_storage_path,pdf_storage_path,is_published,display_order,role_certificates(roles(slug,is_published))",
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data) {
    if (error) {
      console.error(
        `[portfolio-backend/certificates] Supabase read failed: ${error.message}`,
      );
    }
    const store = getDevCmsStore(env);
    return {
      certificates: store.certificates.filter((c) => c.isPublished !== false),
      source: "fallback",
    };
  }

  const certificates: CertificateDto[] = await Promise.all(
    data.map(async (row) => {
      let previewImageUrl: string | null = null;
      const bucket = row.preview_storage_bucket || "certificate-assets";
      const previewPath = row.preview_storage_path;

      if (previewPath) {
        if (previewPath.startsWith("private/") && bucket === "certificate-assets") {
          if (supabaseAdmin) {
            const signed = await supabaseAdmin.storage
              .from(bucket)
              .createSignedUrl(previewPath, 900);
            previewImageUrl = signed.data?.signedUrl ?? null;
          }
        } else {
          previewImageUrl = resolvePublicAssetUrl(
            env.supabaseUrl,
            bucket,
            previewPath,
          );
        }
      }

      const relatedRoleIds: RoleSlug[] = Array.isArray(row.role_certificates)
        ? row.role_certificates
            .map((rc) => {
              const r = Array.isArray(rc.roles) ? rc.roles[0] : rc.roles;
              return r?.is_published !== false ? (r?.slug as RoleSlug | undefined) : undefined;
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
