# TikNP — Liquid Glass 3D Design System

## 1. Core Design Philosophy
TikNP uses a unified **Liquid Glass 3D** architectural material language across all 29 routes: translucent depth layering, specular top-edge highlights, restrained ambient illumination, tactile spring depth, and hardware-respectful motion.

## 2. Six Liquid Glass Material Primitives
| Material | CSS Utility Class | Typical Usage | Backdrop / Surface Treatment |
| :--- | :--- | :--- | :--- |
| **Primary Liquid Glass** | `.lg-primary` | Floating desktop sidebar, rounded mobile bottom dock, headers, main toolbars | Multi-layer translucent fill + top-edge specular gradient + `backdrop-filter: blur(22px) saturate(155%)` |
| **Frosted Glass** | `.lg-frosted` | Modals, bottom sheets, dropdowns, filter panels, search containers | Higher opacity frosted background (`blur(28px)`) with crisp hairline border for WCAG AA legibility |
| **Floating Glass** | `.lg-floating` | Edge video action buttons, floating controls, quick action pills, stage tool rails | Elevated shadow + compact pill/orb geometry + subtle press compression (`scale(0.95)`) |
| **Crystal Glass** | `.lg-crystal` | Coin packages, premium gifts, VIP badges, milestone cards, receipts | Richer corner iridescence (Pink `#F23868`, Purple `#B388FF`, Cyan `#25F4EE`, Gold `#FFD166`) |
| **Dark Liquid Glass** | `.lg-dark` | Short Feed, Create/Editor camera stage, LIVE Virtual Glass Arena, PK stage | Deep obsidian translucent tint (`rgba(11, 8, 22, 0.72)`) preserving video vibrancy |
| **Light Crystal Glass** | `.lg-light` / Light Theme | Daylight UI mode & light-mode cards | Milky translucent white (`rgba(255, 255, 255, 0.78)`) with rose-gold hairline & `#0F172A` crisp ink |

## 3. Depth Hierarchy (Layers 0–5)
- **Layer 0 (`--surface-0`)**: Canvas background (`#090612` Dark, `#FFF8FA` Light, `#FDF8F1` Pink/Rose, `#1B070E` Nepali Festive) with soft ambient radial light.
- **Layer 1 (`--surface-1`)**: Resting content glass panels (`lg-primary`).
- **Layer 2 (`--surface-2`)**: Interactive cards, tabs, search fields (`lg-frosted`).
- **Layer 3 (`--surface-3`)**: Hover-lifted tiles, active filters, Creator Cards.
- **Layer 4 (`--surface-4`)**: Floating mobile bottom dock, floating action rails, toast banners (`lg-floating`).
- **Layer 5 (`--surface-5`)**: Confirmation dialogs, payment confirmation sheets, modals (`lg-frosted`).

> **WebGL Stage Constraint**: Never place CSS `backdrop-filter` directly over an active Three.js WebGL `<canvas>` (e.g., `GiftCelebrationOverlay`). Use solid/alpha `rgba(...)` surfaces over WebGL stages.

## 4. Color & Lighting Tokens
- **Brand Pink Glow**: `#F23868` (`--accent`)
- **Violet Depth Glow**: `#B388FF` / `#9B5DE5`
- **Cyan Accent Glow**: `#25F4EE` (`--secondary-accent`)
- **Warm Coin / VIP Gold**: `#FFD166`
- **LIVE Pulse Red**: `#FF3158`

## 5. Theme Modes
- `dark`: Dark Liquid Glass obsidian (`data-theme="dark"`)
- `light`: Light Crystal Glass milky rose-gold (`data-theme="light"`)
- `pink`: Warm Blush Velvet Glass (`data-theme="pink"`)
- `nepali-festive`: Heritage Dhaka Maroon, Gold & Temple Green (`data-theme="nepali-festive"`)
- `system`: Automatically tracks `prefers-color-scheme: dark | light`

## 6. Motion & Accessibility
- Unified easings: `--ease-spring: cubic-bezier(0.22, 1, 0.36, 1)` and durations `--dur-fast: 150ms`, `--dur-base: 240ms`, `--dur-slow: 380ms`.
- Respects `@media (prefers-reduced-motion: reduce)` and `[data-power-save="true"]` by flattening 3D tilt/float motion and disabling heavy backdrop-blur when battery-saving mode is engaged.
- All numeric amounts (`coins`, `NPR`, followers, fees, timestamps) use `font-variant-numeric: tabular-nums` (`.font-mono-num`).
