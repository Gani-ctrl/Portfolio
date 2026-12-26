import { useId, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Mail,
  MailCheck,
  Pencil,
  RefreshCw,
  Send,
  Tag,
  UploadCloud,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type {
  ApiErrorResponse,
  ContactSubmissionResponse,
} from "@portfolio/shared-types";
import { validateContactSubmission } from "@portfolio/validation";
import {
  CONTACT_ATTACHMENT_LIMITS,
  validateContactAttachmentMetadata,
} from "@/utils/contactAttachments";
import { submitPortfolioContact } from "@/services/api";

interface ContactFormProps {
  email: string;
}

const MAX_MESSAGE_LENGTH = 3000;

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `msg_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  return `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function ContactForm({ email: directEmail }: ContactFormProps) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [website, setWebsite] = useState("");

  // Preserved across retries so duplicate emails are never dispatched
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const [lastSubmission, setLastSubmission] = useState<{
    payload: {
      name: string;
      email: string;
      subject: string;
      message: string;
      idempotencyKey: string;
      website: string;
    };
    files: File[];
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorResponse, setErrorResponse] = useState<ApiErrorResponse | null>(
    null,
  );
  const [submissionResult, setSubmissionResult] =
    useState<ContactSubmissionResponse | null>(null);

  const mergeSelectedFiles = (incomingList: FileList | File[]) => {
    const incoming = Array.from(incomingList);
    if (incoming.length === 0) return;

    const merged = [...attachments];
    for (const file of incoming) {
      const duplicate = merged.some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified,
      );
      if (!duplicate) {
        merged.push(file);
      }
    }

    const validation = validateContactAttachmentMetadata(merged);
    if (!validation.ok) {
      setAttachmentError(validation.error);
      return;
    }

    setAttachmentError(null);
    setAttachments(merged);
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      mergeSelectedFiles(event.target.files);
    }
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    if (submitting) return;
    if (event.dataTransfer.files) {
      mergeSelectedFiles(event.dataTransfer.files);
    }
  };

  const removeAttachmentAt = (index: number) => {
    const next = attachments.filter((_, idx) => idx !== index);
    setAttachments(next);
    if (next.length === 0) {
      setAttachmentError(null);
      return;
    }
    const check = validateContactAttachmentMetadata(next);
    setAttachmentError(check.ok ? null : check.error);
  };

  const sendPayload = async (
    payload: {
      name: string;
      email: string;
      subject: string;
      message: string;
      idempotencyKey: string;
      website: string;
    },
    files: File[],
  ) => {
    setSubmitting(true);
    setErrorResponse(null);
    setLastSubmission({ payload, files });

    try {
      const response = await submitPortfolioContact(payload, files);
      setSubmissionResult(response);
      if (
        response.submissionStatus === "completed" &&
        response.emailDelivery.status === "sent"
      ) {
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
        setAttachments([]);
        setAttachmentError(null);
        setWebsite("");
        idempotencyKeyRef.current = createIdempotencyKey();
      }
    } catch (err) {
      const apiErr = err as Partial<ApiErrorResponse>;
      if (apiErr.fieldErrors) {
        setFieldErrors(apiErr.fieldErrors);
      }
      setErrorResponse({
        ok: false,
        error:
          apiErr.error ??
          `Unable to reach the email delivery backend. Start the backend server or email ${directEmail} directly.`,
        id: apiErr.id,
        persisted: apiErr.persisted,
        submissionStatus: apiErr.submissionStatus,
        emailDelivery: apiErr.emailDelivery,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmissionResult(null);

    const payload = {
      name,
      email,
      subject,
      message,
      idempotencyKey: idempotencyKeyRef.current,
      website,
    };

    const check = validateContactSubmission(payload);
    if (!check.success || !check.data) {
      setFieldErrors(check.fieldErrors ?? {});
      setErrorResponse({
        ok: false,
        error: check.error ?? "Please verify the highlighted fields.",
      });
      return;
    }

    if (attachments.length > 0) {
      const fileCheck = validateContactAttachmentMetadata(attachments);
      if (!fileCheck.ok) {
        setAttachmentError(fileCheck.error);
        setErrorResponse({
          ok: false,
          error: fileCheck.error,
        });
        return;
      }
    }

    setFieldErrors({});
    setAttachmentError(null);
    await sendPayload(
      {
        ...check.data,
        idempotencyKey: idempotencyKeyRef.current,
        website: check.data.website ?? "",
      },
      attachments,
    );
  };

  const handleRetrySameMessage = async () => {
    if (!lastSubmission || submitting) return;
    await sendPayload(lastSubmission.payload, lastSubmission.files);
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="surface-card relative rounded-3xl border-[var(--border-strong)] p-6 shadow-[var(--shadow-elevated)] sm:p-8"
    >
      {/* Panel Header */}
      <div className="mb-6 flex items-center gap-4">
        <span
          aria-hidden="true"
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)]/80 text-[var(--accent-gold)]"
        >
          <Mail className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Send Your Message
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
            Tell me about your idea, project, or opportunity.
          </p>
        </div>
      </div>

      {/* Honeypot anti-spam trap hidden offscreen */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Leave empty</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {/* Row 1: Full Name + Email Address */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1.5 block text-xs font-medium tracking-wide text-[var(--text-primary)]"
          >
            Full Name
          </label>
          <div className="relative">
            <User
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              id="contact-name"
              name="name"
              type="text"
              required
              disabled={submitting}
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/90 py-3 pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:border-[var(--accent-gold)] focus:bg-[var(--surface-1)] focus:ring-2 focus:ring-[var(--accent-gold)]/15 focus:outline-none disabled:opacity-60"
            />
          </div>
          {fieldErrors.name && (
            <p className="mt-1 text-xs text-[#E56B6F]">{fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="mb-1.5 block text-xs font-medium tracking-wide text-[var(--text-primary)]"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              disabled={submitting}
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/90 py-3 pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:border-[var(--accent-gold)] focus:bg-[var(--surface-1)] focus:ring-2 focus:ring-[var(--accent-gold)]/15 focus:outline-none disabled:opacity-60"
            />
          </div>
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-[#E56B6F]">{fieldErrors.email}</p>
          )}
        </div>
      </div>

      {/* Row 2: Subject */}
      <div className="mt-4">
        <label
          htmlFor="contact-subject"
          className="mb-1.5 block text-xs font-medium tracking-wide text-[var(--text-primary)]"
        >
          Subject
        </label>
        <div className="relative">
          <Tag
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            id="contact-subject"
            name="subject"
            type="text"
            required
            disabled={submitting}
            placeholder="e.g., Project Collaboration, Internship, Job Opportunity"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/90 py-3 pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:border-[var(--accent-gold)] focus:bg-[var(--surface-1)] focus:ring-2 focus:ring-[var(--accent-gold)]/15 focus:outline-none disabled:opacity-60"
          />
        </div>
        {fieldErrors.subject && (
          <p className="mt-1 text-xs text-[#E56B6F]">{fieldErrors.subject}</p>
        )}
      </div>

      {/* Row 3: Description */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="contact-message"
            className="block text-xs font-medium tracking-wide text-[var(--text-primary)]"
          >
            Description
          </label>
          <span
            className={`font-mono-code text-[11px] ${
              message.length > MAX_MESSAGE_LENGTH
                ? "text-[#E56B6F]"
                : "text-[var(--text-muted)]"
            }`}
          >
            {message.length} / {MAX_MESSAGE_LENGTH}
          </span>
        </div>

        <div className="relative">
          <Pencil
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[var(--text-muted)]"
          />
          <textarea
            id="contact-message"
            name="message"
            rows={4}
            required
            disabled={submitting}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="Share the details, requirements, or your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/90 py-3 pr-4 pl-10 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:border-[var(--accent-gold)] focus:bg-[var(--surface-1)] focus:ring-2 focus:ring-[var(--accent-gold)]/15 focus:outline-none disabled:opacity-60"
          />
        </div>
        {fieldErrors.message && (
          <p className="mt-1 text-xs text-[#E56B6F]">{fieldErrors.message}</p>
        )}
      </div>

      {/* Row 4: Add Files (Optional) Drag-and-Drop & Browse */}
      <div className="mt-4">
        <label
          htmlFor={fileInputId}
          className="mb-1.5 block text-xs font-medium tracking-wide text-[var(--text-primary)]"
        >
          Add Files (Optional)
        </label>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!submitting) setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={handleDrop}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3 transition-colors duration-200 ${
            dragActive
              ? "border-[var(--accent-gold)] bg-[var(--surface-2)]"
              : "border-[var(--border-medium)] bg-[var(--bg-deep-navy)]/45 hover:border-[var(--border-strong)]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <UploadCloud
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-[var(--text-secondary)]"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Choose files or drag &amp; drop here
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                PDF, DOC, DOCX, IMG (Max 10 MB, up to{" "}
                {CONTACT_ATTACHMENT_LIMITS.maxFiles} files)
              </p>
            </div>
          </div>

          <input
            id={fileInputId}
            ref={fileInputRef}
            type="file"
            multiple
            disabled={submitting}
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp"
            onChange={handleFileInputChange}
            className="sr-only"
          />

          <button
            type="button"
            disabled={submitting}
            onClick={() => fileInputRef.current?.click()}
            className="shrink-0 rounded-full border border-[var(--border-strong)] bg-[var(--surface-1)]/75 px-4 py-1.5 text-xs font-semibold text-[var(--accent-gold)] transition-colors hover:bg-[var(--accent-gold)] hover:text-[var(--text-on-accent)] disabled:opacity-60"
          >
            Browse
          </button>
        </div>

        {attachmentError && (
          <p role="alert" className="mt-1.5 text-xs text-[#E56B6F]">
            {attachmentError}
          </p>
        )}

        {attachments.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {attachments.map((file, idx) => (
              <div
                key={`${file.name}-${file.size}-${idx}`}
                className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
                <span className="max-w-[180px] truncate font-medium">
                  {file.name}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  ({formatBytes(file.size)})
                </span>
                <button
                  type="button"
                  onClick={() => removeAttachmentAt(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:text-[#E56B6F]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feedback Alerts (shown only upon actual backend response) */}
      <AnimatePresence mode="wait">
        {errorResponse && (
          <motion.div
            key="error-banner"
            role="alert"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-4 space-y-2.5 rounded-2xl border border-[#E56B6F]/40 bg-[#E56B6F]/10 p-4 text-xs text-[var(--text-primary)]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E56B6F]" />
              <div className="flex-1 space-y-1">
                <p className="font-semibold">
                  {errorResponse.persisted
                    ? "Message Received — Email Delivery Failed"
                    : "Message Delivery Failed"}
                </p>
                <p className="text-[var(--text-secondary)]">
                  {errorResponse.error}
                </p>
              </div>
            </div>

            {lastSubmission && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleRetrySameMessage()}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-medium)] bg-[var(--surface-1)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-gold)]"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Safe Retry</span>
                </button>
                <a
                  href={`mailto:${directEmail}`}
                  className="text-[11px] font-medium text-[var(--accent-gold)] hover:underline"
                >
                  Email {directEmail} directly
                </a>
              </div>
            )}
          </motion.div>
        )}

        {submissionResult?.ok &&
          submissionResult.emailDelivery.status === "sent" && (
            <motion.div
              key="success-banner"
              role="status"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="mt-4 space-y-2 rounded-2xl border border-[var(--accent-emerald)]/45 bg-[var(--accent-emerald)]/10 p-4 text-xs text-[var(--text-primary)]"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-emerald)]" />
                <div className="flex-1 space-y-1">
                  <p className="font-semibold">Message Received — Email Sent</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-emerald)]">
                      <MailCheck className="h-3.5 w-3.5" />
                      <span>Email Sent</span>
                    </span>
                    <span aria-hidden="true">•</span>
                    <span>
                      Stored via{" "}
                      <strong className="text-[var(--text-primary)]">
                        {submissionResult.persisted}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Send Message Centered CTA */}
      <div className="mt-6 flex justify-center">
        <button
          type="submit"
          disabled={submitting}
          style={{
            background: "var(--gradient-accent-btn)",
          }}
          className="group inline-flex min-w-[200px] items-center justify-center gap-2.5 rounded-full px-8 py-3 text-sm font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-accent-btn)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-accent-btn-hover)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              <span>Send Message</span>
            </>
          )}
        </button>
      </div>

      {/* Subtle Divider & Direct Mailto Fallback */}
      <div className="mt-6 border-t border-[var(--border-subtle)] pt-5 text-center text-xs text-[var(--text-secondary)]">
        <span>Or reach me directly at </span>
        <a
          href={`mailto:${directEmail}`}
          className="font-semibold text-[var(--accent-gold)] transition-colors hover:underline"
        >
          {directEmail}
        </a>
      </div>
    </form>
  );
}
