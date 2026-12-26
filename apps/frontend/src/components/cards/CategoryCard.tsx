import { Brain, Cloud, Database, Layers, Monitor, PenTool } from "lucide-react";
import { motion } from "motion/react";
import type { TechCategoryDto } from "@portfolio/shared-types";
import { STAGGER_ITEM_VARIANTS } from "@/components/animations/MotionPresets";
import { TechnologyTile } from "@/components/common/TechnologyTile";

interface CategoryCardProps {
  category: TechCategoryDto;
  selectedTechId: string | null;
  onSelectTech: (techId: string) => void;
}

const CATEGORY_ICONS = {
  monitor: Monitor,
  layers: Layers,
  database: Database,
  brain: Brain,
  cloud: Cloud,
  pen: PenTool,
};

export function CategoryCard({
  category,
  selectedTechId,
  onSelectTech,
}: CategoryCardProps) {
  const IconComponent = CATEGORY_ICONS[category.icon];
  const gridColsClass =
    category.desktopTileCols === 5
      ? "grid-cols-3 sm:grid-cols-5"
      : "grid-cols-3 sm:grid-cols-4";

  return (
    <motion.article
      variants={STAGGER_ITEM_VARIANTS}
      className="surface-card flex flex-col rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 inline-flex shrink-0 items-center justify-center text-[var(--accent-gold)]"
          aria-hidden="true"
        >
          <IconComponent className="h-5 w-5" />
        </span>

        <div>
          <h3 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
            {category.label}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {category.description}
          </p>
        </div>
      </div>

      <div className={`mt-5 grid ${gridColsClass} gap-x-2 gap-y-3`}>
        {category.items.map((tech) => (
          <TechnologyTile
            key={tech.id}
            name={tech.name}
            iconKey={tech.iconKey}
            logoUrl={tech.logoUrl}
            selected={selectedTechId === tech.id}
            onSelect={() => onSelectTech(tech.id)}
          />
        ))}
      </div>
    </motion.article>
  );
}
