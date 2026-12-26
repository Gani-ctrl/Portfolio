import type { AdminActivityLogDto } from "@portfolio/shared-types";
import type { BackendEnv } from "../config/env.js";
import {
  canUseDevLocalFallback,
  getSupabaseAdminClient,
} from "../database/supabaseAdmin.js";
import { addDevActivityLog, listDevActivityLogs } from "./devCmsStore.js";

export interface RecordActivityParams {
  adminUserId?: string | null;
  actorUsername: string;
  action: string;
  entityType: AdminActivityLogDto["entityType"];
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

export async function recordAdminActivity(
  env: BackendEnv,
  params: RecordActivityParams,
): Promise<void> {
  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    if (canUseDevLocalFallback(env)) {
      addDevActivityLog(env, {
        actorUsername: params.actorUsername,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        summary: params.summary,
      });
    }
    return;
  }

  try {
    await supabase.from("admin_activity_logs").insert({
      admin_user_id: params.adminUserId ?? null,
      actor_username: params.actorUsername,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      summary: params.summary,
      metadata: params.metadata ?? {},
    });
  } catch (err) {
    if (env.nodeEnv !== "test") {
      console.warn(
        `[cms/activity] failed to record log: ${err instanceof Error ? err.message : "unknown"}`,
      );
    }
  }
}

export async function listRecentAdminActivity(
  env: BackendEnv,
  limit = 20,
): Promise<AdminActivityLogDto[]> {
  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    return canUseDevLocalFallback(env) ? listDevActivityLogs(env, limit) : [];
  }

  const { data, error } = await supabase
    .from("admin_activity_logs")
    .select("id,actor_username,action,entity_type,entity_id,summary,created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    actorUsername: row.actor_username,
    action: row.action,
    entityType: row.entity_type as AdminActivityLogDto["entityType"],
    entityId: row.entity_id ?? null,
    summary: row.summary,
    createdAt: row.created_at,
  }));
}
