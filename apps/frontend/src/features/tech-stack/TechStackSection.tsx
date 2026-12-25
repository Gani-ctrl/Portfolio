import { useState } from "react";
import { Blocks } from "lucide-react";
import { motion } from "motion/react";
import type { TechCategoryDto } from "@portfolio/shared-types";
import {
  SECTION_VIEWPORT,
  STAGGER_GRID_VARIANTS,
} from "@/components/animations/MotionPresets";
import { CategoryCard } from "@/components/cards/CategoryCard";
import { SectionHeader } from "@/components/common/SectionHeader";

interface TechStackSectionProps {
  categories: TechCategoryDto[];
}

export function TechStackSection({ categories }: TechStackSectionProps) {
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);

  return (
    <section id="tech-stack" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="MY TOOLKIT"
          title="Tech Stack"
          description="Technologies and tools I use to design, develop, and build digital products."
          icon={<Blocks className="h-4 w-4" />}
        />

        <motion.div
          variants={STAGGER_GRID_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              selectedTechId={selectedTechId}
              onSelectTech={(techId) =>
                setSelectedTechId((prev) => (prev === techId ? null : techId))
              }
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
