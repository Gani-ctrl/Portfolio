import { useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type {
  ApiErrorResponse,
  ContactSubmissionResponse,
} from "@portfolio/shared-types";
import { validateContactSubmission } from "@portfolio/validation";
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

export function ContactForm({ email: directEmail }: ContactFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");

  // Retained across retries of the same message to prevent duplicate email/WhatsApp delivery
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const [lastPayload, setLastPayload] = useState<{
    name: string;
    email: string;
    subject: string;
    message: string;
    idempotencyKey: string;
    website: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] =
    useState<ContactSubmissionResponse | null>(null);

  const sendPayload = async (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
    idempotencyKey: string;
    website: string;
  }) => {
    setSubmitting(true);
    setServerError(null);
    setLastPayload(payload);

    try {
      const response = await submitPortfolioContact(payload);
      setSubmissionResult(response);
      // Clear form and issue fresh idempotency key for any brand new future message
      if (
        response.channels.email.status === "sent" &&
        response.channels.whatsapp.status === "sent"
      ) {
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
        setWebsite("");
        idempotencyKeyRef.current = createIdempotencyKey();
      } else if (response.channels.email.status === "sent") {
        // Primary confirmed: allow form fields reset OR safe channel retry from lastPayload
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
        setWebsite("");
        idempotencyKeyRef.current = createIdempotencyKey();
      }
    } catch (err) {
      const apiErr = err as Partial<ApiErrorResponse>;
      if (apiErr.fieldErrors) {
        setFieldErrors(apiErr.fieldErrors);
      }
      setServerError(
        apiErr.error ??
          `Unable to deliver your message right now. Please retry or email ${directEmail} directly.`,
      );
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
      setServerError(check.error ?? "Please verify the highlighted fields.");
      return;
    }

    setFieldErrors({});
    await sendPayload({
      ...check.data,
      idempotencyKey: idempotencyKeyRef.current,
      website: check.data.website ?? "",
    });
  };

  const handleRetrySameMessage = async () => {
    if (!lastPayload || submitting) return;
    await sendPayload(lastPayload);
  };

  const hasPartialFailure =
    submissionResult &&
    (submissionResult.channels.email.status === "failed" ||
      submissionResult.channels.whatsapp.status === "failed");

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="surface-card relative overflow-hidden rounded-3xl p-6 sm:p-8"
    >
      {/* Subtle Top Luxury Edge Highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-gold)]/55 to-transparent"
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono-code text-[11px] font-medium tracking-[0.2em] text-[var(--accent-gold)] uppercase">
            Direct Inquiry
          </span>
          <h3 className="mt-1.5 text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Send a Message
          </h3>
        </div>

        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
          Dual Instant Delivery
        </span>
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1.5 block text-xs font-medium tracking-wide text-[var(--text-secondary)]"
          >
            Full Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/90 px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:border-[var(--accent-gold)] focus:bg-[var(--surface-1)] focus:ring-2 focus:ring-[var(--accent-gold)]/15 focus:outline-none"
          />
          {fieldErrors.name && (
            <p className="mt-1 text-xs text-[#E56B6F]">{fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="mb-1.5 block text-xs font-medium tracking-wide text-[var(--text-secondary)]"
          >
            Email Address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            placeholder="you@domain.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/90 px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:border-[var(--accent-gold)] focus:bg-[var(--surface-1)] focus:ring-2 focus:ring-[var(--accent-gold)]/15 focus:outline-none"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-[#E56B6F]">{fieldErrors.email}</p>
          )}
        </div>
      </div>

      <div className="mt-4">
        <label
          htmlFor="contact-subject"
          className="mb-1.5 block text-xs font-medium tracking-wide text-[var(--text-secondary)]"
        >
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          required
          placeholder="Role inquiry, product design, or collaboration"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/90 px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:border-[var(--accent-gold)] focus:bg-[var(--surface-1)] focus:ring-2 focus:ring-[var(--accent-gold)]/15 focus:outline-none"
        />
        {fieldErrors.subject && (
          <p className="mt-1 text-xs text-[#E56B6F]">{fieldErrors.subject}</p>
        )}
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="contact-message"
            className="block text-xs font-medium tracking-wide text-[var(--text-secondary)]"
          >
            Message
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

        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Share details about the opportunity, project scope, or timeline..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/90 px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:border-[var(--accent-gold)] focus:bg-[var(--surface-1)] focus:ring-2 focus:ring-[var(--accent-gold)]/15 focus:outline-none"
        />
        {fieldErrors.message && (
          <p className="mt-1 text-xs text-[#E56B6F]">{fieldErrors.message}</p>
        )}
      </div>

      <AnimatePresence mode="wait">
        {serverError && (
          <motion.div
            key="error-banner"
            role="alert"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-4 rounded-xl border border-[#E56B6F]/40 bg-[#E56B6F]/10 p-3.5 text-xs text-[var(--text-primary)]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E56B6F]" />
              <div className="flex-1 space-y-2">
                <p>{serverError}</p>
                {lastPayload && (
                  <button
                    type="button"
                    onClick={() => void handleRetrySameMessage()}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-medium)] bg-[var(--surface-1)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-gold)]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Safe Retry</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {submissionResult?.ok && (
          <motion.div
            key="success-banner"
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-4 rounded-xl border border-[var(--accent-emerald)]/45 bg-[var(--accent-emerald)]/10 p-4 text-xs text-[var(--text-primary)]"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-emerald)]" />
              <div className="flex-1 space-y-2">
                <p className="font-semibold">{submissionResult.message}</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span>
                    Email notification:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {submissionResult.channels.email.status}
                    </strong>
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>
                    Private mobile notification:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {submissionResult.channels.whatsapp.status}
                    </strong>
                  </span>
                </div>
                {hasPartialFailure && lastPayload && (
                  <button
                    type="button"
                    onClick={() => void handleRetrySameMessage()}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-medium)] bg-[var(--surface-1)] px-3 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-gold)]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry Pending Notification</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="submit"
          disabled={submitting}
          style={{ background: "var(--gradient-accent-btn)" }}
          className="group inline-flex items-center gap-2.5 rounded-full px-7 py-3 text-sm font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <span>Send Message</span>
              <Send className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </>
          )}
        </button>

        <a
          href={`mailto:${directEmail}`}
          className="text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-gold)]"
        >
          Or email {directEmail} directly
        </a>
      </div>
    </form>
  );
}
