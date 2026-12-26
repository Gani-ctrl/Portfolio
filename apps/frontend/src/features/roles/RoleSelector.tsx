import { useId } from "react";
import { Code2, Cpu, Laptop, Palette } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { RoleDto, RoleSlug } from "@portfolio/shared-types";

interface RoleSelectorProps {
  roles: RoleDto[];
  selectedRoleId: RoleSlug;
  onSelectRole: (roleId: RoleSlug) => void;
}

const ROLE_ICONS = {
  palette: Palette,
  code: Code2,
  laptop: Laptop,
  cpu: Cpu,
};

export function RoleSelector({
  roles,
  selectedRoleId,
  onSelectRole,
}: RoleSelectorProps) {
  const layoutGroupId = useId();
  const prefersReducedMotion = useReducedMotion();
  const activeTransition = prefersReducedMotion
    ? { duration: 0.16 }
    : { type: "spring" as const, bounce: 0.18, duration: 0.42 };

  return (
    <div
      role="tablist"
      aria-label="Target Professional Roles"
      className="surface-card grid grid-cols-1 auto-rows-fr gap-2 rounded-2xl p-2 sm:grid-cols-2 lg:grid-cols-4"
    >
      {roles.map((role) => {
        const isActive = role.id === selectedRoleId;
        const Icon = ROLE_ICONS[role.icon] ?? Code2;

        return (
          <button
            key={role.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onSelectRole(role.id)}
            className="group relative flex h-full w-full min-h-[52px] items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-center transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)]"
          >
            {isActive && (
              <motion.span
                layoutId={`role-segmented-active-${layoutGroupId}`}
                transition={activeTransition}
                aria-hidden="true"
                style={{ background: "var(--gradient-card-gold)" }}
                className="pointer-events-none absolute inset-0 rounded-xl border border-[var(--border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),var(--shadow-card)]"
              />
            )}

            {/* Foreground content remains sharp above gliding active selection surface */}
            <Icon
              className={`relative z-10 h-5 w-5 shrink-0 transition-all duration-200 ${
                isActive
                  ? "scale-[1.06] text-[var(--accent-gold)] opacity-100"
                  : "text-[var(--accent-blue)] opacity-80 group-hover:scale-[1.04] group-hover:opacity-100"
              }`}
              aria-hidden="true"
            />

            <span
              className={`relative z-10 text-sm leading-tight font-semibold tracking-tight transition-colors duration-200 ${
                isActive
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
              }`}
            >
              {role.shortTitle}
            </span>
          </button>
        );
      })}
    </div>
  );
}
