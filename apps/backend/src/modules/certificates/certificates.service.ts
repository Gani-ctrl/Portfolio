import type { CertificateDto } from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseAdminClient } from "../../database/supabaseAdmin.js";
import { FALLBACK_CERTIFICATES } from "../../data/fallbackCatalog.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";

export async function listCertificates(env: BackendEnv): Promise<{
  certificates: CertificateDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    return { certificates: FALLBACK_CERTIFICATES, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("certificates")
    .select(
      "slug,title,issuer,issuer_key,credential_id,issue_date,summary,verify_url,preview_storage_bucket,preview_storage_path,display_order",
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) {
    return { certificates: FALLBACK_CERTIFICATES, source: "fallback" };
  }

  const certificates: CertificateDto[] = data.map((row) => {
    const fallbackMatch = FALLBACK_CERTIFICATES.find((c) => c.id === row.slug);
    const logoKey: CertificateDto["logoKey"] =
      row.issuer_key === "aws" ||
      row.issuer_key === "servicenow" ||
      row.issuer_key === "salesforce"
        ? row.issuer_key
        : (fallbackMatch?.logoKey ?? "aws");

    return {
      id: row.slug,
      name: row.title,
      issuer: row.issuer,
      logoKey,
      issueDate: row.issue_date ?? null,
      credentialId: row.credential_id ?? null,
      verifyUrl: row.verify_url ?? null,
      documentUrl: null,
      previewImageUrl: resolvePublicAssetUrl(
        env.supabaseUrl,
        row.preview_storage_bucket || "certificate-assets",
        row.preview_storage_path,
      ),
      focusTag: fallbackMatch?.focusTag ?? row.summary,
    };
  });

  return { certificates, source: "supabase" };
}
