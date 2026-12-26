import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  CheckCheck,
  Loader2,
  Mail,
  MailOpen,
  Reply,
  Search,
  Trash2,
} from "lucide-react";
import type { AdminMessageDto, AdminMessageStatus } from "@portfolio/shared-types";
import {
  fetchAdminMessages,
  removeAdminMessage,
  updateAdminMessageStatus,
} from "@/services/adminApi";
import { AdminConfirmModal } from "../components/AdminConfirmModal";
import { ContactAttachmentsList } from "./ContactAttachmentsList";

interface AdminMessagesPageProps {
  onCountChange?: () => void;
}

export function AdminMessagesPage({ onCountChange }: AdminMessagesPageProps) {
  const [messages, setMessages] = useState<AdminMessageDto[]>([]);
  const [counts, setCounts] = useState({
    all: 0,
    unread: 0,
    read: 0,
    archived: 0,
  });
  const [filterStatus, setFilterStatus] = useState<"all" | AdminMessageStatus>("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminMessageDto | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminMessages({
        q: search.trim() || undefined,
        status: filterStatus,
        sort: sortOrder,
      });
      setMessages(res.messages);
      setCounts(res.counts);
      if (selectedId && !res.messages.some((m) => m.id === selectedId)) {
        setSelectedId(res.messages[0]?.id ?? null);
      } else if (!selectedId && res.messages.length > 0) {
        setSelectedId(res.messages[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inbox.");
    } finally {
      setLoading(false);
    }
  }, [filterStatus, search, selectedId, sortOrder]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [load]);

  const selectedMessage = messages.find((m) => m.id === selectedId) ?? null;

  const handleStatusChange = async (
    msg: AdminMessageDto,
    nextStatus: AdminMessageStatus,
  ) => {
    setBusyId(msg.id);
    try {
      await updateAdminMessageStatus(msg.id, nextStatus);
      await load();
      onCountChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await removeAdminMessage(deleteTarget.id);
      setDeleteTarget(null);
      await load();
      onCountChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Messages Inbox
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Private visitor contact inquiries with authentic Resend email delivery tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sender, email, subject..."
              className="w-60 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>

          <select
            value={sortOrder}
            onChange={(e) =>
              setSortOrder(e.target.value === "oldest" ? "oldest" : "newest")
            }
            aria-label="Sort messages"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "all", label: `All (${counts.all})` },
            { key: "new", label: `Unread (${counts.unread})` },
            { key: "read", label: `Read (${counts.read})` },
            { key: "archived", label: `Archived (${counts.archived})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterStatus(tab.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filterStatus === tab.key
                ? "bg-[var(--accent-gold)] text-[var(--text-on-accent)]"
                : "border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs text-[#E56B6F]">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* List */}
        <div className="surface-card divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl lg:col-span-6">
          {loading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)]" />
              <span>Loading inbox...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              No messages match the current filter.
            </div>
          ) : (
            messages.map((msg) => {
              const active = msg.id === selectedId;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => setSelectedId(msg.id)}
                  className={`flex w-full items-start justify-between gap-3 p-4 text-left transition-colors ${
                    active
                      ? "bg-[var(--surface-2)]"
                      : "hover:bg-[var(--surface-2)]/40"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {msg.status === "new" && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-gold)]" />
                      )}
                      <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {msg.senderName}
                      </span>
                      <span className="truncate text-[11px] text-[var(--text-muted)]">
                        {msg.senderEmail}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-[var(--text-primary)]">
                      {msg.subject}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                      {msg.message}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(msg.createdAt).toLocaleDateString()}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        msg.emailStatus === "sent"
                          ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                          : msg.emailStatus === "failed"
                            ? "bg-[#E56B6F]/15 text-[#E56B6F]"
                            : "bg-[var(--surface-3)] text-[var(--text-secondary)]"
                      }`}
                    >
                      Email: {msg.emailStatus}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Full Detail Pane */}
        <div className="surface-card rounded-2xl p-6 lg:col-span-6">
          {selectedMessage ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {selectedMessage.subject}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    From{" "}
                    <strong className="text-[var(--text-primary)]">
                      {selectedMessage.senderName}
                    </strong>{" "}
                    ({selectedMessage.senderEmail})
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    Received {new Date(selectedMessage.createdAt).toLocaleString()}
                  </p>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${
                    selectedMessage.emailStatus === "sent"
                      ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                      : "bg-[#E56B6F]/15 text-[#E56B6F]"
                  }`}
                >
                  Resend: {selectedMessage.emailStatus}
                </span>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/60 p-4 text-sm leading-relaxed whitespace-pre-wrap text-[var(--text-primary)]">
                {selectedMessage.message}
              </div>

              <ContactAttachmentsList attachments={selectedMessage.attachments} />

              {selectedMessage.emailError && (
                <div className="rounded-xl border border-[#E56B6F]/30 bg-[#E56B6F]/10 p-3 text-xs text-[#E56B6F]">
                  <strong>Resend Provider Log:</strong> {selectedMessage.emailError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <a
                  href={`mailto:${selectedMessage.senderEmail}?subject=${encodeURIComponent(`Re: ${selectedMessage.subject}`)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-gold)] px-3.5 py-2 text-xs font-semibold text-[var(--text-on-accent)]"
                >
                  <Reply className="h-3.5 w-3.5" />
                  <span>Reply via Email</span>
                </a>

                {selectedMessage.status === "new" ? (
                  <button
                    type="button"
                    disabled={busyId === selectedMessage.id}
                    onClick={() => void handleStatusChange(selectedMessage, "read")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  >
                    <CheckCheck className="h-3.5 w-3.5 text-[var(--accent-emerald)]" />
                    <span>Mark Read</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === selectedMessage.id}
                    onClick={() => void handleStatusChange(selectedMessage, "new")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  >
                    <MailOpen className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                    <span>Mark Unread</span>
                  </button>
                )}

                {selectedMessage.status !== "archived" ? (
                  <button
                    type="button"
                    disabled={busyId === selectedMessage.id}
                    onClick={() =>
                      void handleStatusChange(selectedMessage, "archived")
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Archive</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === selectedMessage.id}
                    onClick={() => void handleStatusChange(selectedMessage, "read")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Restore to Inbox</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyId === selectedMessage.id}
                  onClick={() => setDeleteTarget(selectedMessage)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-[#E56B6F]/30 px-3.5 py-2 text-xs font-semibold text-[#E56B6F] hover:bg-[#E56B6F]/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-xs text-[var(--text-muted)]">
              Select a message to inspect its full content and delivery logs.
            </div>
          )}
        </div>
      </div>

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Contact Message"
        description={
          deleteTarget
            ? `Permanently delete the message "${deleteTarget.subject}" from ${deleteTarget.senderName}?`
            : ""
        }
        busy={Boolean(busyId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
