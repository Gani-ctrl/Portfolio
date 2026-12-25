import { ArrowUpRight, Award, ExternalLink, FileText, Figma, Github } from "lucide-react";
import type { CertificateDto, ProjectDto, RoleResourceDto } from "@portfolio/shared-types";
import { CertLogo } from "@/components/common/CertLogo";
import { ProjectPreview } from "@/components/common/ProjectPreview";

interface RoleResourceCardProps {
  resource: RoleResourceDto;
  project?: ProjectDto;
  certificate?: CertificateDto;
  onOpenProject: (project: ProjectDto) => void;
  onOpenCertificate: (certificate: CertificateDto) => void;
}

export function RoleResourceCard({
  resource,
  project,
  certificate,
  onOpenProject,
  onOpenCertificate,
}: RoleResourceCardProps) {
  if (resource.type === "project" && project) {
    return (
      <article className="surface-card group flex flex-col justify-between overflow-hidden rounded-xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]">
        <div>
          <ProjectPreview project={project} className="h-32 w-full" />
          <h4 className="mt-3.5 text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            {project.title}
          </h4>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            {resource.description ?? project.shortDescription}
          </p>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap gap-1.5">
            {(resource.technologies ?? project.technologies).slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="rounded-md bg-[var(--surface-3)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
              >
                {tech}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpenProject(project)}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-gold)] transition-colors hover:text-[var(--text-primary)]"
          >
            <span>Open</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>
    );
  }

  if (resource.type === "certificate" && certificate) {
    return (
      <article className="surface-card group flex items-center justify-between gap-4 rounded-xl px-4 py-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="shrink-0">
            <CertLogo logoKey={certificate.logoKey} className="h-6 w-16" />
          </div>
          <div className="min-w-0">
            <h4 className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {certificate.name}
            </h4>
            <p className="truncate text-xs text-[var(--text-secondary)]">
              {certificate.issuer}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenCertificate(certificate)}
          aria-label={`View ${certificate.name}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)]"
        >
          <Award className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
          <span>View</span>
        </button>
      </article>
    );
  }

  const ResourceIcon =
    resource.type === "figma"
      ? Figma
      : resource.type === "github"
        ? Github
        : resource.type === "pdf"
          ? FileText
          : ExternalLink;

  return (
    <a
      href={resource.url ?? "#"}
      target="_blank"
      rel="noreferrer"
      className="surface-card flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <ResourceIcon className="h-5 w-5 shrink-0 text-[var(--accent-gold)]" />
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-[var(--text-primary)]">
            {resource.title}
          </h4>
          {resource.description && (
            <p className="truncate text-xs text-[var(--text-secondary)]">
              {resource.description}
            </p>
          )}
        </div>
      </div>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
    </a>
  );
}
