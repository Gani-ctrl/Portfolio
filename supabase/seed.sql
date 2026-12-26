-- ============================================================================
-- Seed: supabase/seed.sql
-- Purpose: Idempotent seed of verified portfolio data for Dasari Tirumala Ganesh
-- IMPORTANT: Contains only verified portfolio facts, projects, certifications,
--   roles, and technologies. Unset URLs/paths remain NULL until added.
-- ============================================================================

INSERT INTO public.site_settings (
  setting_key, owner_name, brand_monogram, headline, tagline, intro_copy,
  location_label, contact_email, portrait_storage_path, resume_storage_path,
  default_theme, copyright_year
) VALUES (
  'default',
  'Dasari Tirumala Ganesh',
  'GD',
  'Dasari Tirumala Ganesh',
  'Developer | Designer | Technology Enthusiast',
  'Computer Science and Engineering graduate focused on full-stack web development, intuitive UI/UX design, and applied AI systems that solve real-world problems.',
  'Andhra Pradesh, India',
  'tirumalaganeshd@gmail.com',
  NULL,
  '/assets/Dasari_Tirumala_Ganesh_Resume.pdf',
  'dark',
  2026
)
ON CONFLICT (setting_key) DO UPDATE SET
  owner_name = EXCLUDED.owner_name,
  headline = EXCLUDED.headline,
  tagline = EXCLUDED.tagline,
  intro_copy = EXCLUDED.intro_copy,
  contact_email = EXCLUDED.contact_email,
  resume_storage_path = EXCLUDED.resume_storage_path;

INSERT INTO public.social_links (platform, label, handle, url, display_order, is_published)
VALUES
  ('email', 'Email', 'tirumalaganeshd@gmail.com', 'mailto:tirumalaganeshd@gmail.com', 1, true),
  ('instagram', 'Instagram', '@_ganesh_0418', 'https://www.instagram.com/__ganesh_0418_/', 2, true),
  ('linkedin', 'LinkedIn', 'Professional Profile', 'https://www.linkedin.com/in/tirumala-ganesh-dasari-648512297/', 3, true),
  ('github', 'GitHub', 'Developer Profile', 'https://github.com/Gani-ctrl', 4, true)
ON CONFLICT (platform) DO UPDATE SET
  label = EXCLUDED.label,
  handle = EXCLUDED.handle,
  url = EXCLUDED.url,
  display_order = EXCLUDED.display_order;

-- Technology Categories (6)
INSERT INTO public.technology_categories (slug, title, description, icon_key, accent_tone, display_order)
VALUES
  ('frontend', 'Frontend Technologies', 'Modern UI frameworks, type-safe languages, and utility-first styling systems.', 'layout', 'gold', 1),
  ('backend', 'Backend Technologies', 'Scalable API servers, runtime environments, and backend application frameworks.', 'server', 'cyan', 2),
  ('database', 'Database Technologies', 'Relational databases, document stores, ORMs, and low-latency caching layers.', 'database', 'blue', 3),
  ('ai-ml', 'AI & Machine Learning', 'Deep learning frameworks, NLP transformers, and compact edge inference models.', 'brain', 'violet', 4),
  ('cloud-tools', 'Cloud & DevTools', 'Cloud hosting, object storage, serverless databases, version control, and API testing.', 'cloud', 'emerald', 5),
  ('design', 'Design & Creative Tools', 'Interface design, vector prototyping, interactive motion libraries, and web animations.', 'pen-tool', 'gold', 6)
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  icon_key = EXCLUDED.icon_key,
  accent_tone = EXCLUDED.accent_tone,
  display_order = EXCLUDED.display_order;

-- Technologies (34 verified tools)
WITH cats AS (
  SELECT id, slug FROM public.technology_categories
)
INSERT INTO public.technologies (category_id, slug, name, icon_key, brand_color, display_order)
VALUES
  ((SELECT id FROM cats WHERE slug = 'frontend'), 'react', 'React', 'react', '#61DAFB', 1),
  ((SELECT id FROM cats WHERE slug = 'frontend'), 'nextjs', 'Next.js', 'nextjs', '#FFFFFF', 2),
  ((SELECT id FROM cats WHERE slug = 'frontend'), 'typescript', 'TypeScript', 'typescript', '#3178C6', 3),
  ((SELECT id FROM cats WHERE slug = 'frontend'), 'javascript', 'JavaScript', 'javascript', '#F7DF1E', 4),
  ((SELECT id FROM cats WHERE slug = 'frontend'), 'tailwindcss', 'Tailwind CSS', 'tailwindcss', '#38BDF8', 5),
  ((SELECT id FROM cats WHERE slug = 'frontend'), 'shadcn', 'Shadcn UI', 'shadcn', '#E2E8F0', 6),
  ((SELECT id FROM cats WHERE slug = 'frontend'), 'html5', 'HTML5', 'html5', '#E34F26', 7),
  ((SELECT id FROM cats WHERE slug = 'frontend'), 'css3', 'CSS3', 'css3', '#1572B6', 8),

  ((SELECT id FROM cats WHERE slug = 'backend'), 'nodejs', 'Node.js', 'nodejs', '#68A063', 1),
  ((SELECT id FROM cats WHERE slug = 'backend'), 'expressjs', 'Express.js', 'expressjs', '#E2E8F0', 2),
  ((SELECT id FROM cats WHERE slug = 'backend'), 'nestjs', 'NestJS', 'nestjs', '#E0234E', 3),
  ((SELECT id FROM cats WHERE slug = 'backend'), 'python', 'Python', 'python', '#3776AB', 4),
  ((SELECT id FROM cats WHERE slug = 'backend'), 'fastapi', 'FastAPI', 'fastapi', '#009688', 5),
  ((SELECT id FROM cats WHERE slug = 'backend'), 'rest-apis', 'REST APIs', 'rest-apis', '#E9BD72', 6),

  ((SELECT id FROM cats WHERE slug = 'database'), 'postgresql', 'PostgreSQL', 'postgresql', '#4169E1', 1),
  ((SELECT id FROM cats WHERE slug = 'database'), 'mongodb', 'MongoDB', 'mongodb', '#47A248', 2),
  ((SELECT id FROM cats WHERE slug = 'database'), 'prisma', 'Prisma', 'prisma', '#E2E8F0', 3),
  ((SELECT id FROM cats WHERE slug = 'database'), 'redis', 'Redis', 'redis', '#DC382D', 4),

  ((SELECT id FROM cats WHERE slug = 'ai-ml'), 'pytorch', 'PyTorch', 'pytorch', '#EE4C2C', 1),
  ((SELECT id FROM cats WHERE slug = 'ai-ml'), 'huggingface', 'Hugging Face', 'huggingface', '#FFD21E', 2),
  ((SELECT id FROM cats WHERE slug = 'ai-ml'), 'transformers', 'Transformers', 'transformers', '#67D9E8', 3),
  ((SELECT id FROM cats WHERE slug = 'ai-ml'), 'tinybert', 'TinyBERT', 'tinybert', '#9585D8', 4),

  ((SELECT id FROM cats WHERE slug = 'cloud-tools'), 'aws', 'AWS', 'aws', '#FF9900', 1),
  ((SELECT id FROM cats WHERE slug = 'cloud-tools'), 'cloudflare-r2', 'Cloudflare R2', 'cloudflare-r2', '#F38020', 2),
  ((SELECT id FROM cats WHERE slug = 'cloud-tools'), 'neon', 'Neon', 'neon', '#72C6A0', 3),
  ((SELECT id FROM cats WHERE slug = 'cloud-tools'), 'upstash', 'Upstash', 'upstash', '#72C6A0', 4),
  ((SELECT id FROM cats WHERE slug = 'cloud-tools'), 'git', 'Git', 'git', '#F05032', 5),
  ((SELECT id FROM cats WHERE slug = 'cloud-tools'), 'github', 'GitHub', 'github', '#E2E8F0', 6),
  ((SELECT id FROM cats WHERE slug = 'cloud-tools'), 'postman', 'Postman', 'postman', '#FF6C37', 7),

  ((SELECT id FROM cats WHERE slug = 'design'), 'figma', 'Figma', 'figma', '#A259FF', 1),
  ((SELECT id FROM cats WHERE slug = 'design'), 'gsap', 'GSAP', 'gsap', '#72C6A0', 2),
  ((SELECT id FROM cats WHERE slug = 'design'), 'motion', 'Motion', 'motion', '#F5D18A', 3),
  ((SELECT id FROM cats WHERE slug = 'design'), 'rive', 'Rive', 'rive', '#5C9DFF', 4),
  ((SELECT id FROM cats WHERE slug = 'design'), 'lottie', 'Lottie', 'lottie', '#67D9E8', 5)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  brand_color = EXCLUDED.brand_color,
  display_order = EXCLUDED.display_order;

-- Projects (6 verified projects: 4 featured + 2 role-specific)
INSERT INTO public.projects (
  slug, number_label, title, subtitle, category_label, short_caption, summary,
  overview, highlights, tech_stack, accent_tone, is_featured, display_order
) VALUES
  (
    'unverse', '01', 'UNVERSE — A Secret World',
    'Relationship & Shared Memories Platform',
    'Full Stack Development / Product Design',
    'A relationship and memories platform.',
    'A multi-relationship platform enabling people to connect, communicate, share memories, play interactive games, and nurture meaningful bonds.',
    'UNVERSE is designed around intentional private digital spaces where relationships evolve thoughtfully across shared timelines, interactive games, and media vaults.',
    '["Multi-relationship shared spaces built with React Native","Scalable NestJS backend with Prisma and PostgreSQL schema design","Cloudflare R2 media storage integration for memories"]'::jsonb,
    '["React Native","NestJS","PostgreSQL","Prisma","Cloudflare R2","Figma"]'::jsonb,
    'gold', true, 1
  ),
  (
    'edgefnf', '02', 'EdgeFNF',
    'Edge-Based Real-Time Fake News Detection',
    'AI / Machine Learning / Research',
    'Real-time fake news detection using TinyBERT, FL and XAI.',
    'Edge-based real-time fake news detection leveraging TinyBERT, Federated Learning, and Explainable AI for privacy-preserving low-latency inference.',
    'EdgeFNF investigates compact transformer distillation paired with federated training and token-level explainability served through FastAPI.',
    '["TinyBERT distilled NLP classifier built with PyTorch and Hugging Face Transformers","Federated Learning training workflow for decentralized privacy","Explainable AI attribution highlighting influential text spans via FastAPI"]'::jsonb,
    '["Python","PyTorch","Hugging Face","Transformers","TinyBERT","FastAPI"]'::jsonb,
    'cyan', true, 2
  ),
  (
    'smartinsight', '03', 'SmartInsight',
    'Data Analytics & Business Insights Platform',
    'Full Stack / Data Analytics',
    'Data analytics dashboard with business insights.',
    'A data analytics platform presenting structured insights through responsive dashboards and interactive visual charts.',
    'SmartInsight transforms structured metrics into clear visual narratives with responsive filtering and decision-ready dashboard layouts.',
    '["Interactive KPI overview panels and trend visualizations","Full-stack data API integration with clean state handling","Responsive analytical views engineered for readability"]'::jsonb,
    '["React","TypeScript","Node.js","Python","REST APIs"]'::jsonb,
    'blue', true, 3
  ),
  (
    'taskflow', '04', 'TaskFlow',
    'Task Management Web Application',
    'Software Development / Full Stack',
    'Task management application with modern UI.',
    'A task management application demonstrating modular frontend UI architecture, workflow status tracking, and backend API persistence.',
    'TaskFlow organizes daily execution across clear workflow stages with predictable REST state synchronization and structured TypeScript models.',
    '["Structured task workflow states with clean board interactions","Modular React and TypeScript component organization","RESTful Express.js backend backed by MongoDB persistence"]'::jsonb,
    '["React","TypeScript","Node.js","Express.js","MongoDB"]'::jsonb,
    'violet', true, 4
  ),
  (
    'memory-hunt', '05', 'Memory Hunt',
    'Interactive Memory Game Experience',
    'UI/UX Design / Game Interface',
    'Multiplayer-inspired card matching UI and flow.',
    'An interactive memory game interface focused on visual hierarchy, playful feedback states, and responsive tile interactions.',
    'Memory Hunt explores timing, tactile card states, and clean game HUD ergonomics across mobile and desktop breakpoints.',
    '["Card flip interaction states designed for clarity and feedback","Responsive board layout balancing visual density and touch targets"]'::jsonb,
    '["Figma","React","TypeScript","Tailwind CSS","Motion"]'::jsonb,
    'gold', false, 5
  ),
  (
    'mern-job-portal', '06', 'MERN Job Portal',
    'Full-Stack Job Discovery & Application Platform',
    'Full Stack Development',
    'Role-based job listing and application workflows.',
    'A full-stack job listing and candidate discovery platform built with MongoDB, Express.js, React, and Node.js.',
    'Implements structured authentication flows, searchable job listings, and separate recruiter vs candidate application views.',
    '["MERN stack REST API architecture with Express and MongoDB","Role-aware flows for job seekers and recruiters"]'::jsonb,
    '["React","Node.js","Express.js","MongoDB","REST APIs"]'::jsonb,
    'emerald', false, 6
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  short_caption = EXCLUDED.short_caption,
  summary = EXCLUDED.summary,
  tech_stack = EXCLUDED.tech_stack,
  is_featured = EXCLUDED.is_featured,
  display_order = EXCLUDED.display_order;

-- Certificates (3 verified)
INSERT INTO public.certificates (
  slug, title, issuer, issuer_key, credential_code, credential_id,
  issue_date, verify_url, preview_storage_bucket, preview_storage_path,
  summary, accent_tone, display_order
)
VALUES
  (
    'aws-clf-c01',
    'AWS Certified Cloud Practitioner (CLF-C01)',
    'Amazon Web Services',
    'aws',
    'CLF-C01',
    'e7bfe3140fc24518a41e82ede1e4863d',
    '2025-02-14',
    'https://aws.amazon.com/verification',
    'certificate-assets',
    '/images/certificates/aws-clf-c01.jpg',
    'Validates foundational understanding of AWS Cloud architecture, core services, billing models, and security shared responsibility.',
    'gold',
    1
  ),
  (
    'servicenow-csa',
    'ServiceNow Certified Administrator',
    'ServiceNow',
    'servicenow',
    'CSA',
    '27333675',
    '2026-02-06',
    NULL,
    'certificate-assets',
    '/images/certificates/servicenow-csa.jpg',
    'Demonstrates capability in ServiceNow platform configuration, user/access administration, CMDB basics, and workflow automation.',
    'cyan',
    2
  ),
  (
    'salesforce-agentblazer',
    'Salesforce Developer — Agentblazer Champion',
    'Salesforce Trailhead',
    'salesforce',
    'Agentblazer',
    NULL,
    NULL,
    NULL,
    'certificate-assets',
    NULL,
    'Recognizes hands-on Salesforce development fundamentals and AI agent workflow configuration through Trailhead.',
    'blue',
    3
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  issuer = EXCLUDED.issuer,
  credential_id = COALESCE(EXCLUDED.credential_id, public.certificates.credential_id),
  issue_date = COALESCE(EXCLUDED.issue_date, public.certificates.issue_date),
  verify_url = COALESCE(EXCLUDED.verify_url, public.certificates.verify_url),
  preview_storage_path = COALESCE(EXCLUDED.preview_storage_path, public.certificates.preview_storage_path),
  summary = EXCLUDED.summary,
  display_order = EXCLUDED.display_order;

-- Verified Project Media (idempotent)
INSERT INTO public.project_media (
  project_id, media_type, storage_bucket, storage_path, alt_text, caption, display_order, is_public
)
SELECT
  p.id,
  'screenshot',
  'project-assets',
  '/images/projects/edgefnf.png',
  'EdgeFNF fake news detection showcase preview',
  'EdgeFNF — Edge-based Fake News Detection using TinyBERT, Federated Learning & XAI',
  1,
  true
FROM public.projects p
WHERE p.slug = 'edgefnf'
  AND NOT EXISTS (
    SELECT 1
    FROM public.project_media pm
    WHERE pm.project_id = p.id
      AND pm.storage_path = '/images/projects/edgefnf.png'
  );

-- Roles (4 interactive roles)
INSERT INTO public.roles (slug, title, short_title, badge_label, tagline, description, accent_tone, illustration_key, tools_config, display_order)
VALUES
  (
    'ui-ux-developer',
    'UI/UX Developer',
    'UI/UX Developer',
    'SELECTED ROLE',
    'Human-centered interfaces and interactive systems.',
    'Designing user-centered, intuitive, and visually refined digital experiences backed by reusable design systems and clean frontend code.',
    'gold',
    'ui-ux',
    '[{"name":"Figma","iconKey":"figma"},{"name":"React","iconKey":"react"},{"name":"Tailwind CSS","iconKey":"tailwindcss"},{"name":"Motion","iconKey":"motion"},{"name":"GSAP","iconKey":"gsap"},{"name":"Rive","iconKey":"rive"},{"name":"Lottie","iconKey":"lottie"}]'::jsonb,
    1
  ),
  (
    'full-stack-developer',
    'Full Stack Developer',
    'Full Stack Developer',
    'SELECTED ROLE',
    'End-to-end web platforms from UI to PostgreSQL.',
    'Building complete production applications combining responsive TypeScript interfaces, structured REST APIs, authentication, and relational/cloud databases.',
    'cyan',
    'full-stack',
    '[{"name":"React","iconKey":"react"},{"name":"Next.js","iconKey":"nextjs"},{"name":"TypeScript","iconKey":"typescript"},{"name":"Node.js","iconKey":"nodejs"},{"name":"NestJS","iconKey":"nestjs"},{"name":"PostgreSQL","iconKey":"postgresql"},{"name":"MongoDB","iconKey":"mongodb"},{"name":"Prisma","iconKey":"prisma"}]'::jsonb,
    2
  ),
  (
    'software-developer',
    'Software Developer',
    'Software Developer',
    'SELECTED ROLE',
    'Maintainable architecture and reliable engineering.',
    'Engineering modular software applications with strong OOP fundamentals, clean API boundaries, database modeling, and Git-backed workflows.',
    'blue',
    'software-dev',
    '[{"name":"JavaScript","iconKey":"javascript"},{"name":"TypeScript","iconKey":"typescript"},{"name":"Python","iconKey":"python"},{"name":"Node.js","iconKey":"nodejs"},{"name":"PostgreSQL","iconKey":"postgresql"},{"name":"MongoDB","iconKey":"mongodb"},{"name":"GitHub","iconKey":"github"},{"name":"Postman","iconKey":"postman"}]'::jsonb,
    3
  ),
  (
    'ai-engineer',
    'AI Engineer',
    'AI Engineer',
    'SELECTED ROLE',
    'Applied NLP, edge inference, and explainable ML.',
    'Researching and deploying efficient NLP models using PyTorch, Hugging Face Transformers, TinyBERT, Federated Learning, and Explainable AI.',
    'violet',
    'ai-engineer',
    '[{"name":"Python","iconKey":"python"},{"name":"PyTorch","iconKey":"pytorch"},{"name":"Hugging Face","iconKey":"huggingface"},{"name":"Transformers","iconKey":"transformers"},{"name":"TinyBERT","iconKey":"tinybert"},{"name":"FastAPI","iconKey":"fastapi"}]'::jsonb,
    4
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  tools_config = EXCLUDED.tools_config,
  display_order = EXCLUDED.display_order;

-- Role Skills
WITH r AS (SELECT id, slug FROM public.roles)
INSERT INTO public.role_skills (role_id, skill_name, display_order)
VALUES
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'Figma', 1),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'UI Design', 2),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'UX Research', 3),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'Wireframing', 4),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'Prototyping', 5),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'Design Systems', 6),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'Responsive Design', 7),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'Component Design', 8),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), 'User-Centered Design', 9),

  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'React', 1),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'Next.js', 2),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'Node.js', 3),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'NestJS', 4),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'Express.js', 5),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'TypeScript', 6),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'MongoDB', 7),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'PostgreSQL', 8),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'Prisma', 9),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'REST APIs', 10),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'Authentication', 11),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), 'Cloud Integration', 12),

  ((SELECT id FROM r WHERE slug = 'software-developer'), 'JavaScript', 1),
  ((SELECT id FROM r WHERE slug = 'software-developer'), 'TypeScript', 2),
  ((SELECT id FROM r WHERE slug = 'software-developer'), 'Python', 3),
  ((SELECT id FROM r WHERE slug = 'software-developer'), 'OOP', 4),
  ((SELECT id FROM r WHERE slug = 'software-developer'), 'Database Management', 5),
  ((SELECT id FROM r WHERE slug = 'software-developer'), 'API Development', 6),
  ((SELECT id FROM r WHERE slug = 'software-developer'), 'Software Architecture', 7),
  ((SELECT id FROM r WHERE slug = 'software-developer'), 'Git & GitHub', 8),

  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'Python', 1),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'PyTorch', 2),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'Hugging Face Transformers', 3),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'BERT', 4),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'TinyBERT', 5),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'Federated Learning', 6),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'Explainable AI', 7),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'Machine Learning', 8),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'NLP', 9),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), 'FastAPI', 10)
ON CONFLICT (role_id, skill_name) DO NOTHING;

-- Role -> Project mappings
WITH r AS (SELECT id, slug FROM public.roles),
     p AS (SELECT id, slug FROM public.projects)
INSERT INTO public.role_projects (role_id, project_id, resource_kind, display_order)
VALUES
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), (SELECT id FROM p WHERE slug = 'unverse'), 'project', 1),
  ((SELECT id FROM r WHERE slug = 'ui-ux-developer'), (SELECT id FROM p WHERE slug = 'memory-hunt'), 'project', 2),

  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), (SELECT id FROM p WHERE slug = 'unverse'), 'project', 1),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), (SELECT id FROM p WHERE slug = 'mern-job-portal'), 'project', 2),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), (SELECT id FROM p WHERE slug = 'taskflow'), 'project', 3),
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), (SELECT id FROM p WHERE slug = 'smartinsight'), 'project', 4),

  ((SELECT id FROM r WHERE slug = 'software-developer'), (SELECT id FROM p WHERE slug = 'taskflow'), 'project', 1),
  ((SELECT id FROM r WHERE slug = 'software-developer'), (SELECT id FROM p WHERE slug = 'mern-job-portal'), 'project', 2),
  ((SELECT id FROM r WHERE slug = 'software-developer'), (SELECT id FROM p WHERE slug = 'smartinsight'), 'project', 3),
  ((SELECT id FROM r WHERE slug = 'software-developer'), (SELECT id FROM p WHERE slug = 'unverse'), 'project', 4),

  ((SELECT id FROM r WHERE slug = 'ai-engineer'), (SELECT id FROM p WHERE slug = 'edgefnf'), 'project', 1),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), (SELECT id FROM p WHERE slug = 'smartinsight'), 'project', 2)
ON CONFLICT (role_id, project_id, resource_kind) DO NOTHING;

-- Role -> Certificate mappings
WITH r AS (SELECT id, slug FROM public.roles),
     c AS (SELECT id, slug FROM public.certificates)
INSERT INTO public.role_certificates (role_id, certificate_id, display_order)
VALUES
  ((SELECT id FROM r WHERE slug = 'full-stack-developer'), (SELECT id FROM c WHERE slug = 'aws-clf-c01'), 1),
  ((SELECT id FROM r WHERE slug = 'software-developer'), (SELECT id FROM c WHERE slug = 'servicenow-csa'), 1),
  ((SELECT id FROM r WHERE slug = 'software-developer'), (SELECT id FROM c WHERE slug = 'salesforce-agentblazer'), 2),
  ((SELECT id FROM r WHERE slug = 'ai-engineer'), (SELECT id FROM c WHERE slug = 'salesforce-agentblazer'), 1)
ON CONFLICT (role_id, certificate_id) DO NOTHING;
