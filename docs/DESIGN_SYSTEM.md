# Design System & Dual-Theme Specification

Implemented in `apps/frontend/src/styles/tokens.css` and `apps/frontend/src/app/providers/ThemeProvider.tsx`.

## Dark Theme — Obsidian Luxury Tech (`[data-theme="dark"]`)

- **Backgrounds**: Obsidian Black (`#080A10`), Midnight Navy (`#0B1220`), Deep Navy (`#101B2D`), Graphite (`#151B26`).
- **Card Surfaces**: `#111A29`, `#162235`, `#1B2638`.
- **Typography**: Primary `#F5F7FC`, Secondary `#B8C2D2`, Muted `#8290A3`.
- **Primary Accent**: Champagne Gold (`#E9BD72`, Soft `#F5D18A`).
- **Selective Secondary Accents**: Electric Blue (`#5C9DFF`), Soft Cyan (`#67D9E8`), Restrained Violet (`#9585D8`), Subtle Emerald (`#72C6A0`).

## Light Theme — Editorial Pearl & Navy (`[data-theme="light"]`)

Independently tailored rather than color-inverted:

- **Backgrounds**: Pearl White (`#F8F9FC`), Warm White (`#FFFFFF`), Soft Silver (`#EEF1F5`), Light Graphite (`#DCE2EA`).
- **Typography**: Deep Navy (`#172238`), Slate Secondary (`#596579`), Muted (`#6C788C`).
- **Accents**: Champagne Gold (`#B98B45`) and Muted Navy (`#344D70`) with subtle shadows and fine hairlines.

## Typography & Hierarchy Rules

- Every section follows strict vertical cadence: **Small Mono Eyebrow -> Primary Section Heading -> Concise Description -> Content Grid**.
- Headings remain solid `--text-primary` without half-word multi-color splits.
- Technology marks are rendered containerless on parent surfaces (`TechnologyTile.tsx`), and dark-on-light brand logos bind to `currentColor` (`--text-primary`) for legibility across both themes.

## Animation Principles (`components/animations/MotionPresets.ts`)

- Powered by `motion/react` wrapped in `<MotionConfig reducedMotion="user">`.
- Standard easing `[0.22, 1, 0.36, 1]`, once-triggered scroll reveals (`viewport={{ once: true, amount: 0.12 }}`), animated `layoutId` indicators for navbar & role tabs, and zero continuous bouncing or spinning loops.
