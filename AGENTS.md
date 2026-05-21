# Project Convention: Electric Universe Architecture

This document defines the architectural and design conventions for the "Electric Universe" platform.

## 1. Visual Identity (Neon Tech Aesthetic)
- **Primary Palette**: High-contrast Zinc-based backgrounds with Neon Blue (`#00E5FF`) accents.
- **Typography**: 
  - **Headings**: Highly expressive, italicized, tracking-tighter, font-black (e.g., Space Grotesk or Inter with heavy weights).
  - **Data/Mono**: JetBrains Mono for system metrics, UIDs, and technical parameters.
- **Micro-interactions**: 
  - Scale effects on active buttons (`active:scale-95`).
  - Staggered entrances for product grids.
  - Backdrop blur (`backdrop-blur-3xl`) for all overlays and navigation bars.

## 2. Component Structure
- **Full-Stack by Default**: All sensitive logic (AI Generation, Payments) must reside in `server.ts`.
- **Responsive-First**: Use custom scrollbars and snap-scrolling for horizontal category lists on mobile.
- **Theme Awareness**: Every component MUST support the `isDarkMode` prop and transition gracefully between `bg-[#121212]` (Dark) and `bg-[#F4F4F5]` (Light).

## 3. Product Architecture
- **Neural Buffer**: The shopping cart is referred to as the "Neural Buffer".
- **Daily Bleed**: The deals section is referred to as the "Daily Bleed".
- **Vector Indexing**: Search results and category filtering are framed as "Vector Data Retrieval".
- **Neural Summary**: AI-generated descriptions are labeled as "Neural Enhanced Protocols".

## 4. State Management
- **Persistence**: Prefer `localStorage` for cart and wishlist state to maintain session continuity during protocol reloads.
- **Loading Protocols**: Use `SkeletonCard` for component-level loading states instead of generic spinners where possible.
