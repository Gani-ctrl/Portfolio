import type {
  AdminMessageDto,
  AdminMessageStatus,
  ContactAttachmentDto,
  NotificationChannelStatus,
  SubmissionLifecycleStatus,
} from "@portfolio/shared-types";
import { messageStatusUpdateSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import { requireSupabaseAdminClient } from "../../database/supabaseAdmin.js";
import { HttpError } from "../../middleware/errorHandler.js";
import { recordAdminActivity } from "../../services/activityLog.service.js";
import { getDevCmsStore, persistDevCmsStore } from "../../services/devCmsStore.js";

export interface MessageInboxQuery {
  q?: string;
  status?: "all" | AdminMessageStatus;
  sort?: "newest" | "oldest";
}

function normalizeAttachments(raw: unknown): ContactAttachmentDto[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
    .map((entry, idx) => ({
      id: typeof entry.id === "string" ? entry.id : `att-${idx}`,
      fileName: typeof entry.fileName === "string" ? entry.fileName : "attachment",
      mimeType: typeof entry.mimeType === "string" ? entry.mimeType : "application/octet-stream",
      sizeBytes: typeof entry.sizeBytes === "number" ? entry.sizeBytes : 0,
      storageBucket: entry.storageBucket === "admin-uploads" ? "admin-uploads" : null,
      storagePath: typeof entry.storagePath === "string" ? entry.storagePath : null,
    }));
}

export async function listAdminMessages(
  env: BackendEnv,
  query: MessageInboxQuery = {},
): Promise<{
  messages: AdminMessageDto[];
  counts: { all: number; unread: number; read: number; archived: number };
  source: "supabase" | "memory-dev";
}> {
  const search = (query.q ?? "").trim().toLowerCase();
  const filterStatus = query.status ?? "all";
  const sortOrder = query.sort === "oldest" ? "oldest" : "newest";

  const supabase = requireSupabaseAdminClient(env, "list inbox messages");
  let allMessages: AdminMessageDto[];
  let source: "supabase" | "memory-dev" = "memory-dev";

  if (!supabase) {
    allMessages = [...getDevCmsStore(env).messages];
  } else {
    const { data, error } = await supabase
      .from("contact_messages")
      .select(
        "id,sender_name,sender_email,subject,message,status,submission_status,email_status,email_provider_id,email_error,attachments,created_at,read_at,archived_at",
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (error || !data) {
      throw new HttpError(502, "Failed to load contact inbox from Supabase.");
    }

    source = "supabase";
    allMessages = data.map((row) => ({
      id: row.id,
      senderName: row.sender_name,
      senderEmail: row.sender_email,
      subject: row.subject,
      message: row.message,
      status: (row.status as AdminMessageStatus) ?? "new",
      submissionStatus:
        (row.submission_status as SubmissionLifecycleStatus) ?? "received",
      emailStatus: (row.email_status as NotificationChannelStatus) ?? "pending",
      emailProviderId: row.email_provider_id ?? null,
      emailError: row.email_error ?? null,
      attachments: normalizeAttachments(row.attachments),
      createdAt: row.created_at,
      readAt: row.read_at ?? null,
      archivedAt: row.archived_at ?? null,
    }));
  }

  const counts = {
    all: allMessages.filter((m) => m.status !== "archived").length,
    unread: allMessages.filter((m) => m.status === "new").length,
    read: allMessages.filter((m) => m.status === "read" || m.status === "replied").length,
    archived: allMessages.filter((m) => m.status === "archived").length,
  };

  let filtered = allMessages.filter((msg) => {
    if (filterStatus === "all") {
      return msg.status !== "archived";
    }
    return msg.status === filterStatus;
  });

  if (search) {
    filtered = filtered.filter(
      (msg) =>
        msg.senderName.toLowerCase().includes(search) ||
        msg.senderEmail.toLowerCase().includes(search) ||
        msg.subject.toLowerCase().includes(search) ||
        msg.message.toLowerCase().includes(search),
    );
  }

  filtered.sort((a, b) => {
    const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    return sortOrder === "oldest" ? diff : -diff;
  });

  return { messages: filtered, counts, source };
}

export async function updateAdminMessageStatus(
  env: BackendEnv,
  messageId: string,
  payload: unknown,
  actorUsername: string,
): Promise<AdminMessageDto> {
  const parsed = messageStatusUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid message status value.");
  }
  const nextStatus = parsed.data.status;
  const nowIso = new Date().toISOString();

  const supabase = requireSupabaseAdminClient(env, "update message status");
  if (!supabase) {
    const store = getDevCmsStore(env);
    const msg = store.messages.find((m) => m.id === messageId);
    if (!msg) {
      throw new HttpError(404, "Message not found.");
    }
    msg.status = nextStatus;
    if (nextStatus === "read") msg.readAt = nowIso;
    if (nextStatus === "new") msg.readAt = null;
    if (nextStatus === "archived") msg.archivedAt = nowIso;
    if (nextStatus !== "archived") msg.archivedAt = null;

    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: `mark_message_${nextStatus}`,
      entityType: "message",
      entityId: messageId,
      summary: `Marked message from "${msg.senderName}" as ${nextStatus}.`,
    });
    return msg;
  }

  const updateFields: Record<string, unknown> = {
    status: nextStatus,
  };
  if (nextStatus === "read") {
    updateFields.read_at = nowIso;
    updateFields.archived_at = null;
  } else if (nextStatus === "new") {
    updateFields.read_at = null;
    updateFields.archived_at = null;
  } else if (nextStatus === "archived") {
    updateFields.archived_at = nowIso;
  }

  const { data, error } = await supabase
    .from("contact_messages")
    .update(updateFields)
    .eq("id", messageId)
    .select(
      "id,sender_name,sender_email,subject,message,status,submission_status,email_status,email_provider_id,email_error,attachments,created_at,read_at,archived_at",
    )
    .maybeSingle();

  if (error || !data) {
    throw new HttpError(404, "Message not found or could not be updated.");
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: `mark_message_${nextStatus}`,
    entityType: "message",
    entityId: messageId,
    summary: `Marked message from "${data.sender_name}" as ${nextStatus}.`,
  });

  return {
    id: data.id,
    senderName: data.sender_name,
    senderEmail: data.sender_email,
    subject: data.subject,
    message: data.message,
    status: data.status as AdminMessageStatus,
    submissionStatus: data.submission_status as SubmissionLifecycleStatus,
    emailStatus: data.email_status as NotificationChannelStatus,
    emailProviderId: data.email_provider_id ?? null,
    emailError: data.email_error ?? null,
    attachments: normalizeAttachments(data.attachments),
    createdAt: data.created_at,
    readAt: data.read_at ?? null,
    archivedAt: data.archived_at ?? null,
  };
}

export async function deleteAdminMessage(
  env: BackendEnv,
  messageId: string,
  actorUsername: string,
): Promise<void> {
  const supabase = requireSupabaseAdminClient(env, "delete message");
  if (!supabase) {
    const store = getDevCmsStore(env);
    const idx = store.messages.findIndex((m) => m.id === messageId);
    if (idx < 0) {
      throw new HttpError(404, "Message not found.");
    }
    const [removed] = store.messages.splice(idx, 1);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: "delete_message",
      entityType: "message",
      entityId: messageId,
      summary: `Deleted contact message from "${removed.senderName}".`,
    });
    return;
  }

  const { data, error } = await supabase
    .from("contact_messages")
    .delete()
    .eq("id", messageId)
    .select("sender_name")
    .maybeSingle();

  if (error || !data) {
    throw new HttpError(404, "Message not found or could not be deleted.");
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: "delete_message",
    entityType: "message",
    entityId: messageId,
    summary: `Deleted contact message from "${data.sender_name}".`,
  });
}
