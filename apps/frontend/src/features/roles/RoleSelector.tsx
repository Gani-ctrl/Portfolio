import { Code2, Cpu, Laptop, Palette } from "lucide-react";
import { motion } from "motion/react";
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
  return (
    <div
      role="tablist"
      aria-label="Target Professional Roles"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
    >
      {roles.map((role) => {
        const isActive = role.id === selectedRoleId;
        const Icon = ROLE_ICONS[role.icon];

        return (
          <button
            key={role.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onSelectRole(role.id)}
            className={`surface-card relative flex items-center gap-3.5 rounded-2xl px-5 py-4 text-left transition-all duration-200 ${
              isActive
                ? "surface-card-gold border-[var(--border-strong)] shadow-[var(--shadow-elevated)]"
                : "hover:-translate-y-0.5 hover:border-[var(--border-medium)]"
            }`}
          >
            {/* Direct icon on parent card surface — no square wrapper box */}
            <Icon
              className={`h-5 w-5 shrink-0 transition-colors duration-200 ${
                isActive ? "text-[var(--accent-gold)]" : "text-[var(--accent-blue)]"
              }`}
              aria-hidden="true"
            />

            <span
              className={`text-sm font-semibold tracking-tight transition-colors ${
                isActive ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"
              }`}
            >
              {role.shortTitle}
            </span>

            {isActive && (
              <motion.span
                layoutId="role-active-bar"
                transition={{ type: "spring", stiffness: 360, damping: 30 }}
                className="absolute inset-x-6 bottom-0 h-[2.5px] rounded-full bg-[var(--accent-gold)]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
