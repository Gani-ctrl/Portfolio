import type {
  CertificateDto,
  HeroContent,
  NavItem,
  ProjectDto,
  RoleDto,
  RoleResourceDto,
  RoleSlug,
  SocialLinkDto,
  TechCategoryDto,
} from "@portfolio/shared-types";

export const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", href: "#home" },
  { id: "roles", label: "Roles", href: "#roles" },
  { id: "tech-stack", label: "Tech Stack", href: "#tech-stack" },
  { id: "projects", label: "Projects", href: "#projects" },
  { id: "certificates", label: "Certificates", href: "#certificates" },
  { id: "contact", label: "Contact", href: "#contact" },
];

export const SECTION_IDS = NAV_ITEMS.map((item) => item.id);

export const FALLBACK_HERO_CONTENT: HeroContent = {
  greeting: "HELLO, I'M",
  fullName: "Dasari Tirumala Ganesh",
  titles: ["Developer", "Designer", "Technology Enthusiast"],
  summary:
    "Computer Science and Engineering graduate focused on full-stack web development, intuitive UI/UX design, and applied AI systems that solve real-world problems.",
  exploreRolesLabel: "Explore My Roles",
  viewProjectsLabel: "View My Projects",
  resumeLabel: "Resume",
  resumePdfUrl: "/assets/Dasari_Tirumala_Ganesh_Resume.pdf",
  portraitUrl: "/images/ganesh-portrait.webp",
  portraitAlt: "Dasari Tirumala Ganesh",
};

export const FALLBACK_SOCIAL_LINKS: SocialLinkDto[] = [
  {
    id: "instagram",
    label: "Instagram",
    subtitle: "@_ganesh_0418",
    handle: "@_ganesh_0418",
    url: "https://www.instagram.com/__ganesh_0418/",
    placeholderHint: "Instagram profile",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    subtitle: "Professional Profile",
    handle: "tirumala-ganesh-dasari",
    url: "https://www.linkedin.com/in/tirumala-ganesh-dasari-648512297/",
    placeholderHint: "LinkedIn profile",
  },
  {
    id: "github",
    label: "GitHub",
    subtitle: "Developer Profile",
    handle: "Gani-ctrl",
    url: "https://github.com/Gani-ctrl",
    placeholderHint: "GitHub profile",
  },
  {
    id: "discord",
    label: "Discord",
    subtitle: "Discord",
    handle: "Discord",
    url: (import.meta.env.VITE_DISCORD_URL as string | undefined)?.trim() || null,
    placeholderHint: "Configure verified Discord URL",
  },
  {
    id: "x",
    label: "X",
    subtitle: "X",
    handle: "X",
    url: (import.meta.env.VITE_X_URL as string | undefined)?.trim() || null,
    placeholderHint: "Configure verified X URL",
  },
];

export const FALLBACK_PROJECTS: ProjectDto[] = [
  {
    id: "unverse",
    title: "UNVERSE — A Secret World",
    shortTitle: "UNVERSE",
    category: "Full Stack Development / Product Design",
    shortDescription: "A relationship and memories platform.",
    description:
      "A multi-relationship platform enabling people to connect, communicate, share memories, play interactive games, and build meaningful bonds.",
    featured: true,
    technologies: ["React Native", "NestJS", "PostgreSQL", "Prisma", "Cloudflare R2", "Figma"],
    verifiedHighlights: [
      "Multi-relationship spaces designed around intentional private communication.",
      "Backed by NestJS modular APIs, Prisma ORM, and PostgreSQL.",
      "Cloudflare R2 object storage integration for shared media and memories.",
    ],
    documentationSummary:
      "Product design system and full-stack architecture documentation can be linked cleanly via Supabase project_media.",
    screenshots: [],
    githubUrl: null,
    liveUrl: null,
    documentationUrl: null,
    visualTheme: "unverse",
  },
  {
    id: "edgefnf",
    title: "EdgeFNF",
    shortTitle: "EdgeFNF",
    category: "AI / Machine Learning / Research",
    shortDescription: "Real-time fake news detection using TinyBERT, FL and XAI.",
    description:
      "Edge-based real-time fake news detection leveraging TinyBERT, Federated Learning, and Explainable AI for privacy-preserving low-latency inference.",
    featured: true,
    technologies: ["Python", "PyTorch", "Hugging Face", "Transformers", "TinyBERT", "FastAPI"],
    verifiedHighlights: [
      "Distilled TinyBERT model architecture tuned for edge execution.",
      "Federated Learning workflow for decentralized model updates.",
      "Explainable AI attribution exposed via FastAPI inference endpoints.",
    ],
    documentationSummary:
      "Research notes and FastAPI model endpoint specifications ready to attach when published.",
    screenshots: ["/images/projects/edgefnf.png"],
    githubUrl: null,
    liveUrl: null,
    documentationUrl: null,
    visualTheme: "edgefnf",
  },
  {
    id: "smartinsight",
    title: "SmartInsight",
    shortTitle: "SmartInsight",
    category: "Full Stack / Data Analytics",
    shortDescription: "Data analytics dashboard with business insights.",
    description:
      "A data analytics platform focused on presenting structured business insights through responsive dashboards and interactive visualizations.",
    featured: true,
    technologies: ["React", "TypeScript", "Node.js", "Python", "REST APIs"],
    verifiedHighlights: [
      "Interactive KPI overview panels and chart visualizations.",
      "Clean frontend-to-backend analytics endpoint integration.",
      "Responsive layout tailored for clarity across desktop and tablet screens.",
    ],
    documentationSummary:
      "Dashboard screens and API payload specifications ready to link when published.",
    screenshots: [],
    githubUrl: null,
    liveUrl: null,
    documentationUrl: null,
    visualTheme: "smartinsight",
  },
  {
    id: "taskflow",
    title: "TaskFlow",
    shortTitle: "TaskFlow",
    category: "Software Development / Full Stack",
    shortDescription: "Task management application with modern UI.",
    description:
      "A task management application demonstrating modular frontend development, workflow organization, and RESTful backend persistence.",
    featured: true,
    technologies: ["React", "TypeScript", "Node.js", "Express.js", "MongoDB"],
    verifiedHighlights: [
      "Clean multi-column task workflow state management.",
      "Modular TypeScript component hierarchy and predictable API handlers.",
      "Express.js and MongoDB persistence layer.",
    ],
    documentationSummary:
      "Architecture notes and repository link ready to attach via project settings.",
    screenshots: [],
    githubUrl: null,
    liveUrl: null,
    documentationUrl: null,
    visualTheme: "taskflow",
  },
  {
    id: "memory-hunt",
    title: "Memory Hunt",
    shortTitle: "Memory Hunt",
    category: "UI/UX Design / Game Interface",
    shortDescription: "Interactive multiplayer-inspired memory game UI.",
    description:
      "An interactive memory game focused on card-state clarity, playful micro-interactions, and responsive visual balance.",
    featured: false,
    technologies: ["Figma", "React", "TypeScript", "Tailwind CSS", "Motion"],
    verifiedHighlights: [
      "Designed crisp interactive card states and feedback rhythm.",
      "Built responsive board geometry for mobile and desktop viewports.",
    ],
    documentationSummary: "Figma prototype and interaction flow notes.",
    screenshots: [],
    githubUrl: null,
    liveUrl: null,
    documentationUrl: null,
    visualTheme: "memory-hunt",
  },
  {
    id: "mern-job-portal",
    title: "MERN Job Portal",
    shortTitle: "MERN Job Portal",
    category: "Full Stack Development",
    shortDescription: "Full-stack job listing and application workflows.",
    description:
      "A full-stack job discovery and application management web application built with MongoDB, Express.js, React, and Node.js.",
    featured: false,
    technologies: ["React", "Node.js", "Express.js", "MongoDB", "REST APIs"],
    verifiedHighlights: [
      "Separate flows for candidates and job listings.",
      "Structured REST API routes with validation and MongoDB schemas.",
    ],
    documentationSummary: "MERN REST API documentation and repository summary.",
    screenshots: [],
    githubUrl: null,
    liveUrl: null,
    documentationUrl: null,
    visualTheme: "job-portal",
  },
];

export const FALLBACK_CERTIFICATES: CertificateDto[] = [
  {
    id: "aws-clf-c01",
    name: "AWS Certified Cloud Practitioner (CLF-C01)",
    issuer: "Amazon Web Services",
    logoKey: "aws",
    issueDate: "2025-02-14",
    credentialId: "e7bfe3140fc24518a41e82ede1e4863d",
    verifyUrl: "https://aws.amazon.com/verification",
    documentUrl: null,
    previewImageUrl: "/images/certificates/aws-clf-c01.jpg",
    focusTag: "Cloud Fundamentals & Architecture",
  },
  {
    id: "servicenow-csa",
    name: "ServiceNow Certified Administrator",
    issuer: "ServiceNow",
    logoKey: "servicenow",
    issueDate: "2026-02-06",
    credentialId: "27333675",
    verifyUrl: null,
    documentUrl: null,
    previewImageUrl: "/images/certificates/servicenow-csa.jpg",
    focusTag: "Platform Administration & Workflows",
  },
  {
    id: "salesforce-agentblazer",
    name: "Salesforce Developer — Agentblazer Champion",
    issuer: "Salesforce Trailhead",
    logoKey: "salesforce",
    issueDate: null,
    credentialId: null,
    verifyUrl: null,
    documentUrl: null,
    previewImageUrl: null,
    focusTag: "CRM Development & AI Agent Workflows",
  },
];

export const FALLBACK_TECH_CATEGORIES: TechCategoryDto[] = [
  {
    id: "frontend",
    label: "Frontend Technologies",
    description:
      "Modern UI frameworks, type-safe languages, and utility-first styling systems.",
    accent: "gold",
    desktopTileCols: 4,
    icon: "monitor",
    items: [
      { id: "react", name: "React", iconKey: "react" },
      { id: "nextjs", name: "Next.js", iconKey: "nextjs" },
      { id: "typescript", name: "TypeScript", iconKey: "typescript" },
      { id: "javascript", name: "JavaScript", iconKey: "javascript" },
      { id: "tailwind", name: "Tailwind CSS", iconKey: "tailwindcss" },
      { id: "shadcn", name: "Shadcn UI", iconKey: "shadcn" },
      { id: "html5", name: "HTML5", iconKey: "html5" },
      { id: "css3", name: "CSS3", iconKey: "css3" },
    ],
  },
  {
    id: "backend",
    label: "Backend Technologies",
    description:
      "Scalable API servers, runtime environments, and backend application frameworks.",
    accent: "cyan",
    desktopTileCols: 4,
    icon: "layers",
    items: [
      { id: "nodejs", name: "Node.js", iconKey: "nodejs" },
      { id: "expressjs", name: "Express.js", iconKey: "expressjs" },
      { id: "nestjs", name: "NestJS", iconKey: "nestjs" },
      { id: "python", name: "Python", iconKey: "python" },
      { id: "fastapi", name: "FastAPI", iconKey: "fastapi" },
      { id: "rest-apis", name: "REST APIs", iconKey: "rest-apis" },
    ],
  },
  {
    id: "database",
    label: "Database Technologies",
    description:
      "Relational databases, document stores, ORMs, and low-latency caching layers.",
    accent: "blue",
    desktopTileCols: 4,
    icon: "database",
    items: [
      { id: "postgresql", name: "PostgreSQL", iconKey: "postgresql" },
      { id: "mongodb", name: "MongoDB", iconKey: "mongodb" },
      { id: "prisma", name: "Prisma", iconKey: "prisma" },
      { id: "redis", name: "Redis", iconKey: "redis" },
    ],
  },
  {
    id: "ai-ml",
    label: "AI & Machine Learning",
    description:
      "Deep learning frameworks, NLP transformers, and compact edge inference models.",
    accent: "cyan",
    desktopTileCols: 4,
    icon: "brain",
    items: [
      { id: "pytorch", name: "PyTorch", iconKey: "pytorch" },
      { id: "huggingface", name: "Hugging Face", iconKey: "huggingface" },
      { id: "transformers", name: "Transformers", iconKey: "transformers" },
      { id: "tinybert", name: "TinyBERT", iconKey: "tinybert" },
    ],
  },
  {
    id: "cloud-tools",
    label: "Cloud & DevTools",
    description:
      "Cloud hosting, object storage, serverless databases, version control, and API testing.",
    accent: "blue",
    desktopTileCols: 4,
    icon: "cloud",
    items: [
      { id: "aws", name: "AWS", iconKey: "aws" },
      { id: "cloudflare-r2", name: "Cloudflare R2", iconKey: "cloudflare-r2" },
      { id: "neon", name: "Neon", iconKey: "neon" },
      { id: "upstash", name: "Upstash", iconKey: "upstash" },
      { id: "git", name: "Git", iconKey: "git" },
      { id: "github", name: "GitHub", iconKey: "github" },
      { id: "postman", name: "Postman", iconKey: "postman" },
    ],
  },
  {
    id: "design",
    label: "Design & Creative Tools",
    description:
      "Interface design, vector prototyping, interactive motion libraries, and web animations.",
    accent: "gold",
    desktopTileCols: 5,
    icon: "pen",
    items: [
      { id: "figma", name: "Figma", iconKey: "figma" },
      { id: "gsap", name: "GSAP", iconKey: "gsap" },
      { id: "motion", name: "Motion", iconKey: "motion" },
      { id: "rive", name: "Rive", iconKey: "rive" },
      { id: "lottie", name: "Lottie", iconKey: "lottie" },
    ],
  },
];

export const FALLBACK_ROLES: RoleDto[] = [
  {
    id: "ui-ux-developer",
    title: "UI/UX Developer",
    shortTitle: "UI/UX Developer",
    icon: "palette",
    overview:
      "Designing user-centered, accessible, and visually refined digital experiences backed by reusable design systems and clean frontend engineering.",
    skills: [
      "Figma",
      "UI Design",
      "UX Research",
      "Wireframing",
      "Prototyping",
      "Design Systems",
      "Responsive Design",
      "Component Design",
      "User-Centered Design",
    ],
    tools: ["Figma", "React", "Tailwind CSS", "Motion", "GSAP", "Rive", "Lottie"],
    toolCategories: [
      {
        category: "Design & Motion",
        items: [
          { name: "Figma", iconKey: "figma" },
          { name: "Motion", iconKey: "motion" },
          { name: "GSAP", iconKey: "gsap" },
          { name: "Rive", iconKey: "rive" },
          { name: "Lottie", iconKey: "lottie" },
        ],
      },
      {
        category: "Frontend UI",
        items: [
          { name: "React", iconKey: "react" },
          { name: "Tailwind CSS", iconKey: "tailwindcss" },
        ],
      },
    ],
  },
  {
    id: "full-stack-developer",
    title: "Full Stack Developer",
    shortTitle: "Full Stack Developer",
    icon: "code",
    overview:
      "Building complete web applications combining responsive TypeScript frontends, structured Node.js/NestJS APIs, authentication, and relational or document databases.",
    skills: [
      "React",
      "Next.js",
      "Node.js",
      "NestJS",
      "Express.js",
      "TypeScript",
      "MongoDB",
      "PostgreSQL",
      "Prisma",
      "REST APIs",
      "Authentication",
      "Cloud Integration",
    ],
    tools: ["React", "Next.js", "TypeScript", "Node.js", "NestJS", "PostgreSQL", "MongoDB", "Prisma"],
    toolCategories: [
      {
        category: "Frontend & Backend",
        items: [
          { name: "React", iconKey: "react" },
          { name: "Next.js", iconKey: "nextjs" },
          { name: "TypeScript", iconKey: "typescript" },
          { name: "Node.js", iconKey: "nodejs" },
          { name: "NestJS", iconKey: "nestjs" },
        ],
      },
      {
        category: "Data Layer",
        items: [
          { name: "PostgreSQL", iconKey: "postgresql" },
          { name: "MongoDB", iconKey: "mongodb" },
          { name: "Prisma", iconKey: "prisma" },
        ],
      },
    ],
  },
  {
    id: "software-developer",
    title: "Software Developer",
    shortTitle: "Software Developer",
    icon: "laptop",
    overview:
      "Engineering modular software applications with solid OOP principles, database management, clean API boundaries, and disciplined version control.",
    skills: [
      "JavaScript",
      "TypeScript",
      "Python",
      "OOP",
      "Database Management",
      "API Development",
      "Software Architecture",
      "Git & GitHub",
    ],
    tools: ["JavaScript", "TypeScript", "Python", "Node.js", "PostgreSQL", "MongoDB", "GitHub", "Postman"],
    toolCategories: [
      {
        category: "Core Languages & Tools",
        items: [
          { name: "JavaScript", iconKey: "javascript" },
          { name: "TypeScript", iconKey: "typescript" },
          { name: "Python", iconKey: "python" },
          { name: "Node.js", iconKey: "nodejs" },
          { name: "PostgreSQL", iconKey: "postgresql" },
          { name: "MongoDB", iconKey: "mongodb" },
          { name: "GitHub", iconKey: "github" },
          { name: "Postman", iconKey: "postman" },
        ],
      },
    ],
  },
  {
    id: "ai-engineer",
    title: "AI Engineer",
    shortTitle: "AI Engineer",
    icon: "cpu",
    overview:
      "Researching and building practical machine learning and NLP workflows using PyTorch, Hugging Face Transformers, TinyBERT, Federated Learning, and Explainable AI.",
    skills: [
      "Python",
      "PyTorch",
      "Hugging Face Transformers",
      "BERT",
      "TinyBERT",
      "Federated Learning",
      "Explainable AI",
      "Machine Learning",
      "NLP",
      "FastAPI",
    ],
    tools: ["Python", "PyTorch", "Hugging Face", "Transformers", "TinyBERT", "FastAPI"],
    toolCategories: [
      {
        category: "ML & Inference",
        items: [
          { name: "Python", iconKey: "python" },
          { name: "PyTorch", iconKey: "pytorch" },
          { name: "Hugging Face", iconKey: "huggingface" },
          { name: "Transformers", iconKey: "transformers" },
          { name: "TinyBERT", iconKey: "tinybert" },
          { name: "FastAPI", iconKey: "fastapi" },
        ],
      },
    ],
  },
];

export const FALLBACK_ROLE_RESOURCES: RoleResourceDto[] = [
  {
    id: "res-uiux-unverse",
    roleIds: ["ui-ux-developer"],
    type: "project",
    title: "UNVERSE — A Secret World",
    description: "Product design system, multi-relationship flows, and shared memory spaces.",
    projectId: "unverse",
    technologies: ["Figma", "React Native"],
  },
  {
    id: "res-uiux-memory-hunt",
    roleIds: ["ui-ux-developer"],
    type: "project",
    title: "Memory Hunt",
    description: "Playful card matching interface focused on visual hierarchy and motion polish.",
    projectId: "memory-hunt",
    technologies: ["Figma", "React", "Motion"],
  },
  {
    id: "res-fs-unverse",
    roleIds: ["full-stack-developer"],
    type: "project",
    title: "UNVERSE — A Secret World",
    description: "NestJS, Prisma, PostgreSQL, and Cloudflare R2 backend backing a mobile UI.",
    projectId: "unverse",
    technologies: ["React Native", "NestJS", "PostgreSQL", "Prisma"],
  },
  {
    id: "res-fs-mern-portal",
    roleIds: ["full-stack-developer"],
    type: "project",
    title: "MERN Job Portal",
    description: "Full-stack job discovery application built with MongoDB, Express, React, and Node.",
    projectId: "mern-job-portal",
    technologies: ["React", "Node.js", "Express.js", "MongoDB"],
  },
  {
    id: "res-fs-taskflow",
    roleIds: ["full-stack-developer"],
    type: "project",
    title: "TaskFlow",
    description: "Task management web app with structured state and REST API persistence.",
    projectId: "taskflow",
    technologies: ["React", "TypeScript", "Express.js", "MongoDB"],
  },
  {
    id: "res-fs-smartinsight",
    roleIds: ["full-stack-developer"],
    type: "project",
    title: "SmartInsight",
    description: "Data analytics dashboard transforming business datasets into visual insights.",
    projectId: "smartinsight",
    technologies: ["React", "TypeScript", "Node.js", "Python"],
  },
  {
    id: "res-fs-aws-cert",
    roleIds: ["full-stack-developer"],
    type: "certificate",
    title: "AWS Certified Cloud Practitioner (CLF-C01)",
    description: "Verified cloud foundation credential supporting production deployments.",
    certificateId: "aws-clf-c01",
    meta: "Amazon Web Services",
  },
  {
    id: "res-swe-taskflow",
    roleIds: ["software-developer"],
    type: "project",
    title: "TaskFlow",
    description: "Modular software architecture and REST workflow implementation.",
    projectId: "taskflow",
    technologies: ["TypeScript", "Node.js", "Express.js", "MongoDB"],
  },
  {
    id: "res-swe-mern-portal",
    roleIds: ["software-developer"],
    type: "project",
    title: "MERN Job Portal",
    description: "Backend routing, database schemas, and client integration.",
    projectId: "mern-job-portal",
    technologies: ["React", "Node.js", "Express.js", "MongoDB"],
  },
  {
    id: "res-swe-smartinsight",
    roleIds: ["software-developer"],
    type: "project",
    title: "SmartInsight",
    description: "Full-stack analytical application and structured API endpoints.",
    projectId: "smartinsight",
    technologies: ["React", "TypeScript", "Python", "REST APIs"],
  },
  {
    id: "res-swe-unverse",
    roleIds: ["software-developer"],
    type: "project",
    title: "UNVERSE — A Secret World",
    description: "Typed NestJS service modules with Prisma and PostgreSQL.",
    projectId: "unverse",
    technologies: ["NestJS", "PostgreSQL", "Prisma"],
  },
  {
    id: "res-swe-servicenow",
    roleIds: ["software-developer"],
    type: "certificate",
    title: "ServiceNow Certified Administrator",
    description: "Enterprise workflow administration and platform configuration credential.",
    certificateId: "servicenow-csa",
    meta: "ServiceNow",
  },
  {
    id: "res-swe-salesforce",
    roleIds: ["software-developer"],
    type: "certificate",
    title: "Salesforce Developer — Agentblazer Champion",
    description: "Developer workflow automation and Trailhead credential.",
    certificateId: "salesforce-agentblazer",
    meta: "Salesforce Trailhead",
  },
  {
    id: "res-ai-edgefnf",
    roleIds: ["ai-engineer"],
    type: "project",
    title: "EdgeFNF",
    description: "Edge-based real-time fake news detection using TinyBERT, FL, and XAI.",
    projectId: "edgefnf",
    technologies: ["Python", "PyTorch", "TinyBERT", "FastAPI"],
  },
  {
    id: "res-ai-smartinsight",
    roleIds: ["ai-engineer"],
    type: "project",
    title: "SmartInsight",
    description: "Data analytics pipeline and visual insight exploration.",
    projectId: "smartinsight",
    technologies: ["Python", "React", "TypeScript"],
  },
  {
    id: "res-ai-salesforce",
    roleIds: ["ai-engineer"],
    type: "certificate",
    title: "Salesforce Developer — Agentblazer Champion",
    description: "AI agent configuration and workflow automation credential.",
    certificateId: "salesforce-agentblazer",
    meta: "Salesforce Trailhead",
  },
];

export function filterActiveRoleResources(
  roleId: RoleSlug,
  resources: RoleResourceDto[],
  projects: ProjectDto[],
  certificates: CertificateDto[],
): RoleResourceDto[] {
  return resources.filter((item) => {
    if (!item.roleIds.includes(roleId)) return false;
    if (item.type === "project") {
      return Boolean(item.projectId && projects.some((p) => p.id === item.projectId));
    }
    if (item.type === "certificate") {
      return Boolean(
        item.certificateId && certificates.some((c) => c.id === item.certificateId),
      );
    }
    return Boolean(item.url);
  });
}

export const PORTFOLIO_EMAIL = "tirumalaganeshd@gmail.com";
export const PORTFOLIO_COPYRIGHT = "© 2026 Dasari Tirumala Ganesh. All rights reserved.";
