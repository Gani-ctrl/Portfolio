import { useEffect, useState } from "react";

export function useActiveSection(sectionIds: string[], defaultId = "home") {
  const [activeId, setActiveId] = useState(defaultId);

  useEffect(() => {
    const updateActive = () => {
      const scrollTop = window.scrollY;
      const offset = 150;
      let current = defaultId;

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.offsetTop - offset;
        if (scrollTop >= top) {
          current = id;
        }
      }

      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 60
      ) {
        current = sectionIds[sectionIds.length - 1] ?? defaultId;
      }

      setActiveId(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, [sectionIds, defaultId]);

  return activeId;
}
