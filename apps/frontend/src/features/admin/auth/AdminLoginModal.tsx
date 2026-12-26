import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, User, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { AdminSessionResponse } from "@portfolio/shared-types";
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_DIALOG_VARIANTS,
} from "@/components/animations/MotionPresets";
import { GdMonogram } from "@/components/common/GdMonogram";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { loginAdminAccount } from "@/services/adminApi";

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (session: AdminSessionResponse) => void;
}

export function AdminLoginModal({
  open,
  onClose,
  onAuthenticated,
}: AdminLoginModalProps) {
  useEscapeKey(open, onClose);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const session = await loginAdminAccount({
        username: username.trim(),
        password,
        rememberMe,
      });
      setPassword("");
      onAuthenticated(session);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Authentication failed.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-login-heading"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            variants={MODAL_DIALOG_VARIANTS}
            onClick={(e) => e.stopPropagation()}
            className="surface-card-gold relative w-full max-w-md overflow-hidden rounded-3xl p-7 shadow-[var(--shadow-elevated)] sm:p-8"
          >
            {/* Restrained Ambient Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full opacity-40 blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, var(--glow-gold) 0%, transparent 72%)",
              }}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin login"
              className="absolute top-5 right-5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--accent-gold)]">
                <Lock className="h-5 w-5" />
              </div>

              <div className="mt-4 flex items-center gap-2">
                <GdMonogram className="h-5 w-5" />
                <h2
                  id="admin-login-heading"
                  className="text-xl font-bold tracking-tight text-[var(--text-primary)]"
                >
                  Admin Access
                </h2>
              </div>

              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Secure access to your portfolio workspace.
              </p>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="relative mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-username"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="admin-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    disabled={submitting}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] py-2.5 pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    disabled={submitting}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] py-2.5 pr-11 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)] select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[var(--border-medium)] accent-[var(--accent-gold)]"
                />
                <span>Remember session on this device (7 days)</span>
              </label>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#E56B6F]/40 bg-[#E56B6F]/10 p-3 text-xs text-[#E56B6F]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{ background: "var(--gradient-accent-btn)" }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Login</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
