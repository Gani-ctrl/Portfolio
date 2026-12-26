import {
  Code2,
  Cpu,
  Database,
  Globe,
  LayoutGrid,
  Palette,
  PenTool,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { TechLogo } from "@/components/common/TechLogo";

const EXACT_ICON_KEY_MAP: Array<[RegExp, string]> = [
  [/^react(\.js)?$/i, "react"],
  [/^react native$/i, "react"],
  [/^next(\.js)?$/i, "nextjs"],
  [/^typescript$/i, "typescript"],
  [/^javascript$/i, "javascript"],
  [/^tailwind(\s*css)?$/i, "tailwindcss"],
  [/^shadcn(\/ui|\s*ui)?$/i, "shadcn"],
  [/^html5?$/i, "html5"],
  [/^css3?$/i, "css3"],
  [/^node(\.js)?$/i, "nodejs"],
  [/^express(\.js)?$/i, "express"],
  [/^nest(\s*js|js)?$/i, "nestjs"],
  [/^python$/i, "python"],
  [/^fastapi$/i, "fastapi"],
  [/^rest\s*apis?$/i, "rest-api"],
  [/^postgres(ql)?$/i, "postgresql"],
  [/^mongo(db)?$/i, "mongodb"],
  [/^mongoose$/i, "mongodb"],
  [/^prisma$/i, "prisma"],
  [/^upstash(\s*redis)?$/i, "upstash"],
  [/^redis$/i, "redis"],
  [/^pytorch$/i, "pytorch"],
  [/^hugging\s*face/i, "huggingface"],
  [/^transformers$/i, "transformers"],
  [/^tinybert$/i, "tinybert"],
  [/^bert$/i, "huggingface"],
  [/^aws$/i, "aws"],
  [/^cloudflare(\s*r2)?$/i, "cloudflare-r2"],
  [/^neon$/i, "neon"],
  [/^git$/i, "git"],
  [/^github$/i, "github"],
  [/^postman$/i, "postman"],
  [/^figma$/i, "figma"],
  [/^gsap$/i, "gsap"],
  [/^motion$/i, "motion"],
  [/^rive$/i, "rive"],
  [/^lottie$/i, "lottie"],
];

export function ProjectTechChipIcon({ name }: { name: string }) {
  const normalized = name.trim();
  for (const [pattern, iconKey] of EXACT_ICON_KEY_MAP) {
    if (pattern.test(normalized)) {
      return <TechLogo iconKey={iconKey} className="h-4 w-4 shrink-0" />;
    }
  }

  if (/ui\/ux|interaction/i.test(normalized)) {
    return <PenTool className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
  }
  if (/product|system/i.test(normalized)) {
    return <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
  }
  if (/wirefram|design/i.test(normalized)) {
    return <Palette className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
  }
  if (/prototyp|responsive|expo|mobile/i.test(normalized)) {
    return <Smartphone className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
  }
  if (/ai|ml|learning|nlp|fedavg|deep/i.test(normalized)) {
    return <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
  }
  if (/edge|cloud/i.test(normalized)) {
    return <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
  }
  if (/map|location|gps|geo|web/i.test(normalized)) {
    return <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
  }
  if (/data|sql|db/i.test(normalized)) {
    return <Database className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
  }
  return <Code2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />;
}
