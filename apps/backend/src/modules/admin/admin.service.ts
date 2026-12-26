import type {
  AdminMessageDto,
  AdminOverviewDto,
  AdminPersistenceStatusDto,
  NotificationChannelStatus,
  SubmissionLifecycleStatus,
} from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import {
  canUseDevLocalFallback,
  getSupabaseAdminClient,
} from "../../database/supabaseAdmin.js";
import { listRecentAdminActivity } from "../../services/activityLog.service.js";
import { getDevCmsStore } from "../../services/devCmsStore.js";

function extractSupabaseHost(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).host;
  } catch {
    return null;
  }
}

export async function getAdminOverview(env: BackendEnv): Promise<AdminOverviewDto> {
  const supabase = getSupabaseAdminClient(env);
  const projectHost = extractSupabaseHost(env.supabaseUrl);
  const checkedAt = new Date().toISOString();

  if (!supabase) {
    if (canUseDevLocalFallback(env)) {
      const store = getDevCmsStore(env);
      const totalTechnologies = store.techCategories.reduce(
        (acc, cat) => acc + cat.items.length,
        0,
      );
      const unreadMessages = store.messages.filter((m) => m.status === "new").length;
      const recentActivity = await listRecentAdminActivity(env, 12);

      const persistenceStatus: AdminPersistenceStatusDto = {
        mode: "dev-fallback",
        connected: true,
        storageConnected: true,
        fallbackActive: true,
        projectHost,
        checkedAt,
        message:
          "Local dev fallback is explicitly enabled (ALLOW_DEV_LOCAL_FALLBACK=true). Changes are written locally and not synced to Supabase.",
      };

      return {
        counts: {
          roles: store.roles.length,
          projects: store.projects.length,
          certificates: store.certificates.length,
          technologies: totalTechnologies,
          unreadMessages,
          totalMessages: store.messages.length,
        },
        persistenceStatus,
        recentMessages: store.messages.slice(0, 5),
        recentActivity,
      };
    }

    const persistenceStatus: AdminPersistenceStatusDto = {
      mode: "disconnected",
      connected: false,
      storageConnected: false,
      fallbackActive: false,
      projectHost,
      checkedAt,
      message:
        "Supabase service-role credentials are missing or invalid. All CMS saves and file uploads are blocked (HTTP 503) to prevent unpersisted local-only edits.",
    };

    return {
      counts: {
        roles: 0,
        projects: 0,
        certificates: 0,
        technologies: 0,
        unreadMessages: 0,
        totalMessages: 0,
      },
      persistenceStatus,
      recentMessages: [],
      recentActivity: [],
    };
  }

  const [
    rolesRes,
    projectsRes,
    certsRes,
    techRes,
    unreadRes,
    totalMsgRes,
    recentMsgRes,
    recentActivity,
    bucketsRes,
  ] = await Promise.all([
    supabase.from("roles").select("id", { count: "exact", head: true }),
    supabase.from("projects").select("id", { count: "exact", head: true }),
    supabase.from("certificates").select("id", { count: "exact", head: true }),
    supabase.from("technologies").select("id", { count: "exact", head: true }),
    supabase
      .from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    supabase.from("contact_messages").select("id", { count: "exact", head: true }),
    supabase
      .from("contact_messages")
      .select(
        "id,sender_name,sender_email,subject,message,status,submission_status,email_status,email_provider_id,email_error,created_at,read_at,archived_at",
      )
      .order("created_at", { ascending: false })
      .limit(5),
    listRecentAdminActivity(env, 12),
    supabase.storage.listBuckets(),
  ]);

  const dbError =
    rolesRes.error ??
    projectsRes.error ??
    certsRes.error ??
    techRes.error ??
    unreadRes.error ??
    totalMsgRes.error ??
    recentMsgRes.error;
  const dbConnected = !dbError;
  const storageConnected = !bucketsRes.error;

  const persistenceStatus: AdminPersistenceStatusDto = {
    mode: dbConnected && storageConnected ? "supabase" : "disconnected",
    connected: dbConnected,
    storageConnected,
    fallbackActive: false,
    projectHost,
    checkedAt,
    message:
      dbConnected && storageConnected
        ? `Connected to live Supabase PostgreSQL & Storage (${projectHost ?? "configured project"}).`
        : !dbConnected
          ? `Supabase database query failed: ${dbError?.message ?? "unknown error"}`
          : `Supabase Storage unavailable: ${bucketsRes.error?.message ?? "unknown error"}`,
  };

  const recentMessages: AdminMessageDto[] = (recentMsgRes.data ?? []).map((row) => ({
    id: row.id,
    senderName: row.sender_name,
    senderEmail: row.sender_email,
    subject: row.subject,
    message: row.message,
    status: (row.status as AdminMessageDto["status"]) ?? "new",
    submissionStatus:
      (row.submission_status as SubmissionLifecycleStatus) ?? "received",
    emailStatus: (row.email_status as NotificationChannelStatus) ?? "pending",
    emailProviderId: row.email_provider_id ?? null,
    emailError: row.email_error ?? null,
    createdAt: row.created_at,
    readAt: row.read_at ?? null,
    archivedAt: row.archived_at ?? null,
  }));

  return {
    counts: {
      roles: rolesRes.count ?? 0,
      projects: projectsRes.count ?? 0,
      certificates: certsRes.count ?? 0,
      technologies: techRes.count ?? 0,
      unreadMessages: unreadRes.count ?? 0,
      totalMessages: totalMsgRes.count ?? 0,
    },
    persistenceStatus,
    recentMessages,
    recentActivity,
  };
}
