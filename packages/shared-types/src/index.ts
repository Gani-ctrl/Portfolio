export type ThemeMode = "dark" | "light";

export type BuiltinRoleSlug =
  | "ui-ux-developer"
  | "full-stack-developer"
  | "software-developer"
  | "ai-engineer";

export type RoleSlug = BuiltinRoleSlug | (string & {});

export type BuiltinProjectSlug =
  | "unverse"
  | "edgefnf"
  | "smartinsight"
  | "taskflow"
  | "memory-hunt"
  | "mern-job-portal";

export type ProjectSlug = BuiltinProjectSlug | (string & {});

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

export type CertificateLogoKey =
  | "aws"
  | "servicenow"
  | "salesforce"
  | "google"
  | "microsoft"
  | "meta"
  | "custom"
  | "generic"
  | (string & {});

export type StorageBucketId =
  | "profile-assets"
  | "project-assets"
  | "certificate-assets"
  | "resume-assets"
  | "portfolio-assets"
  | "admin-uploads";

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

export interface PublicVisibilitySettings {
  roles: boolean;
  techStack: boolean;
  projects: boolean;
  certificates: boolean;
  contact: boolean;
  resume: boolean;
}

export interface ProfileSettingsDto {
  fullName: string;
  headlineTitles: string[];
  shortIntro: string;
  heroDescription: string;
  portraitUrl: string | null;
  degree: string;
  college: string;
  universityStatus: string;
  cgpa: string;
  locationLabel: string;
  interests: string[];
  updatedAt?: string | null;
}

export interface ProjectMediaItem {
  id: string;
  url: string;
  caption?: string | null;
  mediaType: "thumbnail" | "screenshot" | "diagram" | "document" | "case_study" | "presentation";
  sortOrder: number;
}

export interface ProjectDto {
  id: ProjectSlug;
  title: string;
  shortTitle: string;
  subtitle?: string;
  category: string;
  shortDescription: string;
  description: string;
  featured: boolean;
  isPublished?: boolean;
  displayOrder?: number;
  technologies: string[];
  skills?: string[];
  verifiedHighlights: string[];
  documentationSummary: string;
  screenshots: string[];
  media?: ProjectMediaItem[];
  githubUrl: string | null;
  liveUrl: string | null;
  documentationUrl: string | null;
  caseStudyUrl?: string | null;
  relatedRoleIds?: RoleSlug[];
  visualTheme:
    | "unverse"
    | "edgefnf"
    | "smartinsight"
    | "taskflow"
    | "memory-hunt"
    | "job-portal"
    | "custom";
}

export interface RoleToolItem {
  name: string;
  iconKey: string;
  logoUrl?: string | null;
}

export interface RoleToolCategory {
  category: string;
  items: RoleToolItem[];
}

export interface RoleExternalLink {
  id: string;
  type: "figma" | "github" | "pdf" | "external-link";
  title: string;
  description?: string;
  url: string;
  meta?: string;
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
  tagline?: string;
  icon: "palette" | "code" | "laptop" | "cpu";
  imageUrl?: string | null;
  overview: string;
  isPublished?: boolean;
  displayOrder?: number;
  skills: string[];
  tools: string[];
  toolCategories: RoleToolCategory[];
  externalLinks?: RoleExternalLink[];
  assignedProjectIds?: ProjectSlug[];
  assignedCertificateIds?: string[];
  assignedTechnologyIds?: string[];
}

export interface TechItemDto {
  id: string;
  categoryId?: TechCategorySlug;
  name: string;
  iconKey: string;
  logoUrl?: string | null;
  brandColor?: string | null;
  docsUrl?: string | null;
  displayOrder?: number;
  isPublished?: boolean;
  relatedRoleIds?: RoleSlug[];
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
  logoKey: CertificateLogoKey;
  issueDate: string | null;
  credentialId: string | null;
  verifyUrl: string | null;
  documentUrl: string | null;
  pdfPath?: string | null;
  hasPrivatePdf?: boolean;
  previewImageUrl?: string | null;
  focusTag: string;
  isPublished?: boolean;
  displayOrder?: number;
  relatedRoleIds?: RoleSlug[];
}

export interface SocialLinkDto {
  id: "instagram" | "linkedin" | "github" | "discord" | "x" | "behance";
  label: string;
  subtitle?: string;
  handle?: string | null;
  url: string | null;
  placeholderHint: string;
  isPublished?: boolean;
}

export interface ContactAttachmentDto {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageBucket: "admin-uploads" | null;
  storagePath: string | null;
}

export interface SiteSettingsDto {
  siteTitle: string;
  ownerName: string;
  tagline?: string;
  email: string;
  resumeUrl: string;
  resumeFileName?: string | null;
  resumeUploadedAt?: string | null;
  portraitUrl: string | null;
  defaultTheme: ThemeMode;
  seoTitle?: string;
  seoDescription?: string;
  ogImageUrl?: string | null;
  publicSections?: PublicVisibilitySettings;
}

export type NotificationChannelStatus =
  | "pending"
  | "sent"
  | "failed"
  | "unconfigured";

export type SubmissionLifecycleStatus =
  | "received"
  | "completed"
  | "failed";

export interface BackendHealthResponse {
  ok: boolean;
  service: string;
  supabaseConfigured: boolean;
  supabaseAnonConfigured?: boolean;
  databaseConnected?: boolean;
  databaseMode?: "service_role" | "anon" | "unconfigured";
  databaseError?: string | null;
  emailConfigured: boolean;
  adminProvisioned?: boolean;
  timestamp: string;
}

export interface ContactChannelResult {
  status: Exclude<NotificationChannelStatus, "pending">;
  provider: "resend";
  messageId?: string | null;
  error?: string | null;
}

export interface ContactSubmissionRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
  /** Client-generated key reused on retries to avoid duplicate email deliveries */
  idempotencyKey?: string;
  /** Honeypot field: must remain empty on genuine human submissions */
  website?: string;
}

export interface ContactSubmissionResponse {
  ok: boolean;
  id?: string;
  idempotentReplay?: boolean;
  persisted: "supabase" | "memory-dev";
  submissionStatus: SubmissionLifecycleStatus;
  message: string;
  emailDelivery: ContactChannelResult;
  attachments?: ContactAttachmentDto[];
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
  id?: string;
  persisted?: "supabase" | "memory-dev";
  submissionStatus?: SubmissionLifecycleStatus;
  emailDelivery?: ContactChannelResult;
  fieldErrors?: Record<string, string>;
}

// ============================================================================
// Private Admin CMS DTOs
// ============================================================================

export type AdminMessageStatus = "new" | "read" | "replied" | "archived";

export interface AdminUserDto {
  id: string;
  username: string;
  displayName: string;
  role: "super_admin" | "admin";
  lastLoginAt: string | null;
}

export interface AdminSessionResponse {
  authenticated: boolean;
  user: AdminUserDto | null;
  csrfToken: string | null;
  expiresAt: string | null;
}

export interface AdminActivityLogDto {
  id: string;
  actorUsername: string;
  action: string;
  entityType:
    | "auth"
    | "role"
    | "project"
    | "certificate"
    | "technology"
    | "profile"
    | "resume"
    | "message"
    | "settings"
    | "storage";
  entityId: string | null;
  summary: string;
  createdAt: string;
}

export interface AdminMessageDto {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: AdminMessageStatus;
  submissionStatus: SubmissionLifecycleStatus;
  emailStatus: NotificationChannelStatus;
  emailProviderId: string | null;
  emailError: string | null;
  attachments?: ContactAttachmentDto[];
  createdAt: string;
  readAt: string | null;
  archivedAt: string | null;
}

export interface AdminPersistenceStatusDto {
  mode: "supabase" | "dev-fallback" | "disconnected";
  connected: boolean;
  storageConnected: boolean;
  fallbackActive: boolean;
  projectHost: string | null;
  checkedAt: string;
  message: string;
}

export interface AdminOverviewDto {
  counts: {
    roles: number;
    projects: number;
    certificates: number;
    technologies: number;
    unreadMessages: number;
    totalMessages: number;
  };
  persistenceStatus?: AdminPersistenceStatusDto;
  recentMessages: AdminMessageDto[];
  recentActivity: AdminActivityLogDto[];
}

export interface AdminStorageUploadResult {
  ok: true;
  bucket: StorageBucketId;
  objectPath: string;
  publicUrl: string | null;
  isPrivate: boolean;
  mimeType: string;
  sizeBytes: number;
}

export interface AdminResumeDto {
  resumeUrl: string;
  fileName: string;
  uploadedAt: string | null;
  source: "supabase" | "local" | "fallback";
}
