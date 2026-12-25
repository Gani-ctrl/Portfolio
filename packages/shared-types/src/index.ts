export type ThemeMode = "dark" | "light";

export type RoleSlug =
  | "ui-ux-developer"
  | "full-stack-developer"
  | "software-developer"
  | "ai-engineer";

export type ProjectSlug =
  | "unverse"
  | "edgefnf"
  | "smartinsight"
  | "taskflow"
  | "memory-hunt"
  | "mern-job-portal";

export type TechCategorySlug =
  | "frontend"
  | "backend"
  | "database"
  | "ai-ml"
  | "cloud-tools"
  | "design";

export type RoleResourceType =
  | "project"
  | "certificate"
  | "figma"
  | "github"
  | "pdf"
  | "external-link";

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

export interface HeroContent {
  greeting: string;
  fullName: string;
  titles: string[];
  summary: string;
  exploreRolesLabel: string;
  viewProjectsLabel: string;
  resumeLabel: string;
  resumePdfUrl: string;
  portraitUrl: string | null;
  portraitAlt: string;
}

export interface ProjectMediaItem {
  id: string;
  url: string;
  caption?: string | null;
  mediaType: "thumbnail" | "screenshot" | "presentation";
  sortOrder: number;
}

export interface ProjectDto {
  id: ProjectSlug;
  title: string;
  shortTitle: string;
  category: string;
  shortDescription: string;
  description: string;
  featured: boolean;
  technologies: string[];
  verifiedHighlights: string[];
  documentationSummary: string;
  screenshots: string[];
  media?: ProjectMediaItem[];
  githubUrl: string | null;
  liveUrl: string | null;
  documentationUrl: string | null;
  visualTheme: "unverse" | "edgefnf" | "smartinsight" | "taskflow" | "memory-hunt" | "job-portal";
}

export interface RoleToolItem {
  name: string;
  iconKey: string;
}

export interface RoleToolCategory {
  category: string;
  items: RoleToolItem[];
}

export interface RoleResourceDto {
  id: string;
  roleIds: RoleSlug[];
  type: RoleResourceType;
  title: string;
  description?: string;
  thumbnailUrl?: string | null;
  projectId?: ProjectSlug;
  certificateId?: string;
  technologies?: string[];
  url?: string | null;
  meta?: string;
}

export interface RoleDto {
  id: RoleSlug;
  title: string;
  shortTitle: string;
  icon: "palette" | "code" | "laptop" | "cpu";
  overview: string;
  skills: string[];
  tools: string[];
  toolCategories: RoleToolCategory[];
}

export interface TechItemDto {
  id: string;
  name: string;
  iconKey: string;
}

export interface TechCategoryDto {
  id: TechCategorySlug;
  label: string;
  description: string;
  accent: "gold" | "cyan" | "blue";
  desktopTileCols?: 4 | 5;
  icon: "monitor" | "layers" | "database" | "brain" | "cloud" | "pen";
  items: TechItemDto[];
}

export interface CertificateDto {
  id: string;
  name: string;
  issuer: string;
  logoKey: "aws" | "servicenow" | "salesforce";
  issueDate: string | null;
  credentialId: string | null;
  verifyUrl: string | null;
  documentUrl: string | null;
  previewImageUrl?: string | null;
  focusTag: string;
}

export interface SocialLinkDto {
  id: "instagram" | "linkedin" | "github" | "behance";
  label: string;
  subtitle?: string;
  handle?: string | null;
  url: string | null;
  placeholderHint: string;
}

export interface SiteSettingsDto {
  siteTitle: string;
  ownerName: string;
  email: string;
  resumeUrl: string;
  portraitUrl: string | null;
  defaultTheme: ThemeMode;
}

export type NotificationChannelStatus =
  | "pending"
  | "sent"
  | "failed"
  | "unconfigured";

export interface ContactChannelResult {
  status: Exclude<NotificationChannelStatus, "pending">;
  provider: "resend" | "whatsapp_cloud";
  messageId?: string | null;
  error?: string | null;
}

export interface ContactSubmissionRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
  /** Client-generated key reused on retries to avoid duplicate notifications */
  idempotencyKey?: string;
  /** Honeypot field: must remain empty on genuine human submissions */
  website?: string;
}

export interface ContactSubmissionResponse {
  ok: boolean;
  id?: string;
  idempotentReplay?: boolean;
  persisted: "supabase" | "memory-dev";
  message: string;
  channels: {
    email: ContactChannelResult;
    whatsapp: ContactChannelResult;
  };
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
  id?: string;
  persisted?: "supabase" | "memory-dev";
  channels?: ContactSubmissionResponse["channels"];
  fieldErrors?: Record<string, string>;
}
