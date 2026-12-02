# TikNP Frontend Design System

This document defines the visual tokens, surface elevation hierarchy (`0–5`), animation tokens, and 3D CSS class specifications implemented in `src/index.css`, `src/components/DesignSystem.tsx`, `src/components/CommonComponents.tsx`, and `src/components/creator/CreatorCard.tsx`.

---

## 1. Theme Tokens & Color Architecture

TikNP supports three theme modes toggled via the `data-theme` attribute on `document.documentElement`:

| Token | `dark` (Default) | `light` | `pink` (Warm Cream) | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-primary` | `#090612` | `#fff8fa` | `#fdf8f1` | Root viewport canvas |
| `--bg-secondary` | `#140f24` | `#ffffff` | `#fbf2e6` | Primary container surface |
| `--bg-tertiary` | `#1f1735` | `#fceff3` | `#f5e8d8` | Inset controls & interactive tiles |
| `--text-primary` | `#f9f7ff` | `#21131a` | `#42271d` | High-contrast body & headings |
| `--text-secondary` | `#a89ec4` | `#6b535e` | `#6c4a3c` | Muted metadata & captions |
| `--border-color` | `#2d2248` | `#f1d4dd` | `#e6cfb8` | Structural `1px` hairline borders |
| `--accent` | `#f23868` | `#e86a92` | `#c08a5e` | Primary CTA & active indicator |
| `--secondary-accent` | `#25f4ee` | `#0ea5a4` | `#e8b98c` | Focus rings, verification & highlights |
| `--overlay-bg` | `rgba(9, 6, 18, 0.78)` | `rgba(255, 248, 250, 0.85)` | `rgba(253, 248, 241, 0.86)` | Scrim & translucent overlay backing |

### Brand & Semantic Palette (`:root`)
- `--neon-pink`: `#f23868`
- `--neon-cyan`: `#25f4ee`
- `--electric-violet`: `#9b5de5`
- `--aurora-orange`: `#ff7b54`
- `--coin-gold`: `#ffd166`
- `--khalti-purple`: `#6c5ce7`
- `--esewa-green`: `#1abc9c`
- `--success-green`: `#22c55e`
- `--warning-amber`: `#f59e0b`
- `--danger-red`: `#ef4444`

### Typography Tokens
- **Display**: `--font-display` (`"Outfit"`, `.font-display`)
- **Body**: `--font-body` (`"Plus Jakarta Sans"`)
- **Monospace / Metrics**: `--font-mono` (`"JetBrains Mono"`, `.font-mono-num`, `.tabular-nums`)

---

## 2. Elevation Levels (`0–5`)

TikNP separates visual hierarchy across six semantic surface tiers using CSS variables (`--surface-0` through `--surface-5`) and utility classes (`.tiknp-surface-0` through `.tiknp-surface-5`):

| Level | CSS Variable | Utility Class | Dark Value | Light Value | Pink Value | Intended Usage |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **0** | `--surface-0` | `.tiknp-surface-0` | `#090612` | `#fff8fa` | `#fdf8f1` | Root app shell and page canvas |
| **1** | `--surface-1` | `.tiknp-surface-1` | `#110c1e` | `#ffffff` | `#fbf2e6` | Standard cards, list containers, settings panels (`1px` border) |
| **2** | `--surface-2` | `.tiknp-surface-2` | `#18122b` | `#fdf1f5` | `#f5e8d8` | Metric tiles, stepped plinths, secondary panels (`1px` border) |
| **3** | `--surface-3` | `.tiknp-surface-3` | `#211939` | `#f8e4eb` | `#eedbc5` | Recessed/nested interactive chips, active button fills, avatar plinths |
| **4** | `--surface-4` | `.tiknp-surface-4` | `rgba(20, 15, 36, 0.84)` | `rgba(255, 255, 255, 0.9)` | `rgba(251, 242, 230, 0.9)` | Translucent glass bars, sticky docks, floating toolbars (`backdrop-filter: blur(18px)`) |
| **5** | `--surface-5` | `.tiknp-surface-5` | `#292045` | `#ffffff` | `#fffaf3` | High-priority confirmation dialogs, modals, sheets (`box-shadow: 0 22px 48px -14px rgba(0,0,0,0.55)`) |

The `TikNpCard` primitive in `src/components/DesignSystem.tsx` accepts `level={1 | 2 | 3 | 4 | 5}` and applies `.tiknp-surface-${level}` directly.

---

## 3. Core 3D & Glass CSS Class Definitions

All 3D and glass classes are GPU-composited (`transform`, `opacity`, `backdrop-filter`) and adapt to `[data-theme="light"]` and `[data-theme="pink"]`.

### `.scene-3d`
Sets `perspective: 1100px` on wrapper containers so child cards, badges, and logos render with authentic foreshortening.

### `.card-3d`
Elevated interactive card surface with `transform-style: preserve-3d`, layered drop shadow + top `1px` specular inset highlight, and smooth hover lift:
- **Transition**: `transform 200ms cubic-bezier(0.16, 1, 0.3, 1)`, `box-shadow 220ms cubic-bezier(0.16, 1, 0.3, 1)`, `border-color 200ms ease`
- **Hover**: `transform: perspective(900px) translateY(-3px) rotateX(1.6deg)` with pink/cyan ambient glow shadow

### `.glass-3d`
Frosted-glass panel with a `145deg` subtle directional sheen, `backdrop-filter: blur(18px)`, deep ambient shadow (`0 18px 42px -12px rgba(0, 0, 0, 0.62)`), and top/bottom bevel highlights. Light and pink themes switch to high-luminance translucent fills (`rgba(255, 255, 255, 0.92)` → `rgba(255, 245, 248, 0.85)`).

### `.btn-3d`
Tactile extruded primary button:
- **Resting**: `translateY(0)`, `6px` bottom extrusion shadow + pink ambient drop shadow + `1px` top inner rim
- **Hover**: `translateY(-2px)` (`150ms cubic-bezier(0.16, 1, 0.3, 1)`)
- **Active**: `translateY(2px) scale(0.985)` compressing the extrusion lip

### Creator Profile 3D System
Implemented in `src/components/creator/CreatorCard.tsx` and `src/components/CommonComponents.tsx`:
- **`.creator-card-3d`**: Multi-tier gradient card (`--surface-2` → `--surface-1` → `--bg-secondary`) with triple-layered depth shadow and pink/cyan hover halo. Paired in `CreatorCard` with Framer Motion pointer-driven `rotateX`/`rotateY` tilt, radial specular sheen, and subtle hover scale-up (`1.022` on grid/compact cards, `1.008` on hero cards).
- **`.creator-card-3d-hero`**: Expanded hero variant with deeper elevation shadow (`0 22px 46px -14px rgba(0, 0, 0, 0.65)`).
- **`.creator-plinth-3d`**: Recessed stats pedestal (`--surface-2`) using inner shadow (`inset 0 2px 6px rgba(0, 0, 0, 0.34)`) for follower/like stat grids.
- **`.creator-avatar-plinth-3d`**: Circular `3px` metallic bezel (`--surface-3` → `--surface-1`) lifted `translateZ(14px)` above the card plane.
- **`.verified-badge-3d`**: Cyan verification seal with specular top rim and `rgba(37, 244, 238, 0.45)` under-glow.

### Utility 3D & Feedback Classes
- **`.tilt-badge-3d`**: `translateZ(6px)` floating badge elevation for `LivePulseBadge`.
- **`.coin-3d` / `.coin-spin-3d`**: Metallic radial gold coin token with `4.8s linear infinite` Y-axis rotation.
- **`.float-3d`**: Gentle `4.2s ease-in-out infinite` levitation (`translateY(-6px)` + subtle `rotateX`/`rotateY`).
- **`.gift-pop-3d`**: Modal/toast entrance (`340ms cubic-bezier(0.16, 1, 0.3, 1)`).
- **`.skeleton-3d`**: Glass-morphism loading shimmer (`1.55s ease-in-out infinite`).

---

## 4. Animation Tokens, Motion Budgets & Accessibility

### Easing & Timing Tokens
- **Primary Settling Curve**: `cubic-bezier(0.16, 1, 0.3, 1)` — used across `.card-3d`, `.btn-3d`, `.gift-pop-3d`, PK score pops, and gift entrance choreography (`150ms–360ms` for interactive feedback; `620ms–1100ms` for theatrical gift entrances).
- **Secondary Bounce Curve**: `cubic-bezier(0.22, 1, 0.36, 1)` — used for `.animate-heart-burst` (`780ms`) and `.gift-spice-shake` (`720ms`).
- **Framer Motion Spring Config (`CreatorCard`)**:
  - Pointer tilt (`smoothX` / `smoothY`): `{ stiffness: 260, damping: 22, mass: 0.6 }`
  - Specular sheen (`smoothSheenX` / `smoothSheenY`): `{ stiffness: 200, damping: 24 }`
  - Hover scale/lift transition: `{ type: 'spring', stiffness: 300, damping: 24 }` (grid), `{ stiffness: 320, damping: 24 }` (compact), `{ stiffness: 260, damping: 24 }` (hero)

### PK Battle & 15-Gift Choreography Classes
- **PK Battle**: `.pk-surge-glow` (`1.1s`), `.pk-delta-rise` (`1.35s`), `.pk-score-bump` (`360ms`), `.pk-clash-spark` (`1.2s`), `.pk-float-reaction` (`2.1s`).
- **Gift Stage**: `.gift-chiya-cup`, `.gift-steam-rise`, `.gift-momo-bounce`, `.gift-shockwave-ring`, `.gift-rose-bloom`, `.gift-petal-fall`, `.gift-selroti-spin`, `.gift-spice-shake`, `.gift-garland-sway`, `.gift-slash-left`, `.gift-slash-right`, `.gift-crown-drop`, `.gift-lantern-ascent`, `.gift-sarangi-wave`, `.gift-note-float`, `.gift-yacht-cruise`, `.gift-supercar-drift`, `.gift-laser-streak`, `.gift-palace-rise`, `.gift-firework-burst`, `.gift-everest-snow`, `.gift-galaxy-orbit`, `.gift-pack-parade`.

### Reduced Motion & Power-Efficiency Mode
- **`prefers-reduced-motion: reduce`**: Disables hover `transform` overrides on `.card-3d`, `.creator-card-3d`, and `.btn-3d`, sets `animation: none !important` on all ambient/gift keyframes, and disables Framer Motion pointer tilt in `CreatorCard` via `useReducedMotion()`.
- **Power-Save (`[data-power-save="true"]`)**: Triggered automatically below 20% battery or manually in Settings; slows ambient animations (`.float-3d`, `.coin-spin-3d`, `.pk-surge-glow`, `.animate-spin-slow` to `9s`, gift particles to `5s`), reduces `.glass-3d` blur to `6px`, softens `.card-3d:hover` lift, and disables `CreatorCard` mouse-tilt when `powerEfficiencyForced` is enabled.
- **Focus Accessibility**: All interactive elements (`button`, `a`, `input`, `select`, `textarea`) share a global `2px solid var(--secondary-accent)` `:focus-visible` ring with `2px` offset.
