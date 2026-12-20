---
name: Autonomous Operations Canvas
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#464554'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#767586'
  outline-variant: '#c7c4d7'
  surface-tint: '#494bd6'
  primary: '#4648d4'
  on-primary: '#ffffff'
  primary-container: '#6063ee'
  on-primary-container: '#fffbff'
  inverse-primary: '#c0c1ff'
  secondary: '#712ae2'
  on-secondary: '#ffffff'
  secondary-container: '#8a4cfc'
  on-secondary-container: '#fffbff'
  tertiary: '#4b41e1'
  on-tertiary: '#ffffff'
  tertiary-container: '#645efb'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e1e0ff'
  primary-fixed-dim: '#c0c1ff'
  on-primary-fixed: '#07006c'
  on-primary-fixed-variant: '#2f2ebe'
  secondary-fixed: '#eaddff'
  secondary-fixed-dim: '#d2bbff'
  on-secondary-fixed: '#25005a'
  on-secondary-fixed-variant: '#5a00c6'
  tertiary-fixed: '#e2dfff'
  tertiary-fixed-dim: '#c3c0ff'
  on-tertiary-fixed: '#0f0069'
  on-tertiary-fixed-variant: '#3323cc'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.025em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.015em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: -0.005em
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0em
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
  code-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system establishes an ultra-premium, high-trust command environment for enterprise teams architecting, orchestrating, and auditing autonomous AI communications employees. The visual tone balances cognitive restraint with authoritative intelligence: it avoids juvenile playfulness while shunning cold, bureaucratic sterility. The UI projects absolute operational command, rigorous safety governance, and computational elegance.

The design movement synthesizes **Precision Corporate Modernism** with **Engineered Glass Surfaces**. Visual weight is communicated through architectural white/slate spaces, high-density metric alignment, micro-fine boundaries, and restrained spectral accents of violet and royal purple. The emotional response is focused, confident, and frictionless—giving AI operators the serenity of a top-tier aerospace cockpit and the structured safety oversight of a regulated financial control room.

## Colors

The color palette is built for clarity in sustained-focus desktop workflows. The foundation relies on a crystalline hierarchy of neutral cool slates: `#0F172A` delivers authoritative contrast for primary type and key interactive structural anchors, while canvas tiers step down through `#F8FAFC`, `#F1F5F9`, and `#E2E8F0` to cleanly segregate workspace zones without visual noise.

Primary interactions and focus states utilize high-frequency electric indigo (`#6366F1`), layered against vibrant royal purple (`#7C3AED`) to designate active neural orchestration and live operational states. Tertiary deep indigo (`#4F46E5`) provides balanced contrast for high-emphasis controls, hover targets, and structural highlights.

Semantic safety and status channels provide immediate operational situational awareness:
- **Mock Mode / Sandbox:** Translucent amber tint (`#FEF3C7`) with strict deep amber text (`#B45309`) and borders (`#FDE68A`).
- **Draft Only / Staging:** Subtle neutral slate tier (`#F1F5F9`) with slate-600 accents (`#475569`).
- **Training / Fine-Tuning Active:** Pulsing electric violet wash (`#EDE9FE`) framed by royal purple (`#7C3AED`).
- **Ready for Review / Certified:** High-assurance emerald tone (`#ECFDF5`) framed with crisp forest emerald (`#059669`).
- **Compliance & Safety Flags:** High-fidelity crimson warning (`#FEF2F2`, `#DC2626`) for policy violations or uncalibrated outbound autonomy.

## Typography

The typographic hierarchy utilizes two synergistic typefaces configured strictly for dense analytical workflows. Headlines leverage **Plus Jakarta Sans**, offering a clean, contemporary presence with subtle geometric curves that humanize the interface without surrendering technical authority. Body text, control labels, metadata, and data arrays utilize **Inter**, optimized for optical readability across tabular data, simulation outputs, and complex policy rule trees.

All heading levels enforce tight negative letter-spacing to prevent loose horizontal tracking on wide viewports. Small labels, status badges, and compliance tags enforce uppercase or tabular numeric tracking (`font-feature-settings: 'tnum' 1, 'cv02' 1, 'cv03' 1`) to ensure absolute vertical alignment when continuous token counts, latency latches, and agent state metrics refresh in real time.

## Layout & Spacing

The canvas is tailored for a standard 1440px desktop viewport, relying on a structured **12-column modular fluid grid** framed by rigid outer margin rails of `2rem` (32px) and gutters of `1.5rem` (24px). The application architecture strictly embraces a 3-tier horizontal partition:

1. **System Utility Rail (72px fixed):** Far-left vertical navigation housing workspace roots, audit logs, and global safety state switches.
2. **Contextual Configuration & Hierarchy Tree (320px fixed):** Secondary panel housing employee rosters, communication channel trees, and training run histories.
3. **Primary Studio Worksurface (Fluid remainder, min 1048px):** Multi-pane split view housing conversational simulation environments, policy logic engines, and telemetry drawers.

Micro-spacing uses a strict 4px/8px incremental base rhythm. Density is calibrated so critical parameters, test conversations, and safety triggers remain visible within the default 900px fold without requiring viewport scrolling. Internal card paddings default to `space-md` (16px) or `space-lg` (24px) for analytical canvas units.

## Elevation & Depth

Visual separation bypasses heavy, murky drop shadows in favor of **Tonal Multi-Tier Layering** accompanied by **Frosted Glass Ambient Accents**. The base environment rests at `#F8FAFC`. Floating inspection panels, conversation cards, and simulation controls sit on elevated surfaces of pure `#FFFFFF` bound by hairline low-contrast borders (`1px solid #E2E8F0`).

Depth tiers are defined as follows:
- **Base Level (Canvas):** `#F8FAFC`, flat, zero elevation.
- **Card & Node Surface:** Pure `#FFFFFF` with border `1px solid #E2E8F0` and micro-ambient shadow `0px 1px 3px rgba(15, 23, 42, 0.04), 0px 1px 2px rgba(15, 23, 42, 0.02)`.
- **Selected / Focused Entity:** Pure `#FFFFFF` bordered with `1px solid rgba(99, 102, 241, 0.45)` and ambient glow `0px 4px 20px -2px rgba(99, 102, 241, 0.12)`.
- **Pinned Top-Bars & Translucent Modals:** Glassmorphic layer using `rgba(255, 255, 255, 0.82)` with `backdrop-filter: blur(12px)` and bottom boundary `1px solid rgba(226, 232, 240, 0.8)`.
- **Flyout Drawers & Safety Override Overlays:** Elevated pure white surface paired with a directional diffused drop shadow: `0px 20px 25px -5px rgba(15, 23, 42, 0.08), 0px 8px 10px -6px rgba(15, 23, 42, 0.03)`.

## Shapes

The geometric signature uses deliberate, calibrated rounded corners (`roundedness: 2`, where standard structural elements receive `0.5rem` / 8px). This geometry conveys high technological precision while remaining smooth and accessible. 

- **Inputs, Buttons, and Select Menus:** Strict `0.5rem` (8px) radius to maintain crisp horizontal alignment with surrounding grid modules.
- **Container Cards, Rule Approvals, and Inspector Surfaces:** `1rem` (16px) for outer container frames (`rounded-lg`), establishing clear macro boundaries.
- **Chat Bubbles:** Asymmetric rounding with `1rem` on external bounds and `0.25rem` on directional anchor vertices.
- **Badges, Inline Indicators, and Segmented Control Pills:** Fully radiused pill shapes (`9999px`) to immediately distinguish informational status markers from actionable, rectangular card modules.

## Components

### Buttons
- **Primary Action:** Solid background with a linear blend (`linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)`), text `#FFFFFF`, font-weight 600, padding `8px 16px`, subtle border `1px solid rgba(255,255,255,0.15)`. Hover triggers a crisp lift with ambient shadow `0 4px 12px rgba(79, 70, 229, 0.25)`.
- **Secondary / Neutral:** Pure white background, `1px solid #E2E8F0`, text `#0F172A`. Hover transitions background to `#F8FAFC` and border to `#CBD5E1`.
- **Destructive / Override:** Tinted crimson wash `rgba(239, 68, 68, 0.08)`, border `1px solid rgba(239, 68, 68, 0.25)`, text `#DC2626`.

### Operational Status Badges
Pill-shaped containers (`padding: 3px 10px`, typography `label-sm`, tracking uppercase, font-weight 600):
- **Mock Mode:** Background `#FEF3C7`, text `#B45309`, border `1px solid #FCD34D`, leading icon 6px solid dot.
- **Draft Only:** Background `#F1F5F9`, text `#475569`, border `1px solid #CBD5E1`.
- **Training:** Background `#EDE9FE`, text `#6D28D9`, border `1px solid #DDD6FE`, with a micro pulse keyframe animation.
- **Ready for Review:** Background `#ECFDF5`, text `#047857`, border `1px solid #A7F3D0`.

### Segmented Controls & Toggles
- **Segmented Control:** Enclosed container `#F1F5F9` with `padding: 4px` and `border-radius: 10px`. Selected segment features pure `#FFFFFF` background, `0.5rem` radius, subtle drop shadow `0 1px 3px rgba(15, 23, 42, 0.08)`, and text `#0F172A`. Inactive segments use `#64748B` with hover color `#0F172A`.
- **Crisp Toggles:** Track width `36px`, height `20px`, neutral state `#E2E8F0`. Active state fills with `#6366F1`. Handle is pure white `16px` circle with `box-shadow: 0 1px 2px rgba(0,0,0,0.15)`, transitioning horizontally with an easing curve of `cubic-bezier(0.16, 1, 0.3, 1)`.

### Chat Simulation Bubbles
- **User / Customer (Incoming):** `#F1F5F9` background, `#0F172A` body text, anchored with left-aligned radius `16px 16px 16px 4px`, hairline border `1px solid #E2E8F0`.
- **AI Employee (RayneOps Engine):** Linear gradient wash surface `linear-gradient(180deg, #FFFFFF 0%, #FAF5FF 100%)`, `#0F172A` text, border `1px solid rgba(124, 58, 237, 0.25)`, shadow `0 2px 8px rgba(124, 58, 237, 0.06)`, anchored with right-aligned radius `16px 16px 4px 16px`. Accompanied by inline confidence metadata chips (e.g., `Confidence: 98.4% • Model: RayneOps-Comm-v4`).

### Structured Rule Approval Cards
Rectangular enterprise cards (`background: #FFFFFF`, `border: 1px solid #E2E8F0`, `padding: 20px`, `border-radius: 12px`). Header contains rule conditional statement in monospaced styling (`code-sm`), followed by natural-language description. Right side features dual action buttons (`Reject / Modify` in subtle slate, `Approve Rule` in royal purple outline or solid fill). Includes explicit audit trails displaying author, modification timestamp, and affected customer journey nodes.

### Safety Compliance Indicators
High-density visual assurance meters. If compliance checks pass, display a refined badge featuring an emerald shield icon, `#059669` typography, and `#ECFDF5` background. If an automated safety parameter is breached, the entire card perimeter adapts to a `1px solid #F87171` boundary, accompanied by a top hazard bar detailing the exact policy trigger (e.g., `PII Leakage Guardrail Enforced`, `Sentiment Toxicity Threshold > 0.02`).