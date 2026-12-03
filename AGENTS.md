# AGENTS.md — CampusFind Engineering Rules & Workflow

This file defines the canonical architecture, design system, and development workflow for **CampusFind** (Campus Lost-and-Found).

## 1. Repository Layout

- `AGENTS.md` — Source of truth for project rules, visual tokens, and build workflow.
- `CLAUDE.md` — Imports `@AGENTS.md`.
- `docs/` — Product & engineering specifications:
  - `docs/mvp.md` — Core MVP scope, roles, and success metrics.
  - `docs/product.md` — Personas, functional requirements, and non-functional requirements.
  - `docs/tech-stack.md` — Flutter + Dart mobile stack, Supabase backend, and schema.
  - `docs/design.md` — Brand colors, Poppins typography scale, and full screen flow.
  - `docs/plan.md` — 4-week MVP sprint roadmap.
- `design/index.html` — Standalone, clickable HTML design prototype containing every screen as an interactive page. Open in any browser to click through the full user flow before or alongside Flutter implementation.
- `lib/` — Production Flutter (Dart) source code matching `design/index.html` and `docs/design.md`.

## 2. Design-First Workflow

1. **Prototype First in `design/index.html`:** Every screen and interactive state must be represented as a real clickable view in `design/index.html`.
2. **Verify Flows in Browser:** Test Student, Faculty, and Campus Security flows end-to-end in the browser before porting or modifying Dart widgets.
3. **1-to-1 Conversion to Flutter (`lib/`):** Mirror screen names, navigation routes, tokens, and state transitions directly into `lib/screens/`, `lib/widgets/`, `lib/models/`, and `lib/theme/app_theme.dart`.

## 3. Visual & Brand Invariants

- **Brand Palette:**
  - Campus Navy (`#1B2A4A`), Deep Navy (`#111C33`), Soft Navy Tint (`#E8EDF5`)
  - Warm Amber (`#F59E0B`), Amber Pressed (`#D97706`), Warm Amber Tint (`#FEF3C7`)
  - Off-White Canvas (`#F8F9FA`), Pure White Surface (`#FFFFFF`), Mist Gray Border (`#E5E7EB`)
- **Typography:** **Poppins** across all headings, body copy, buttons, and metadata (`400`, `500`, `600`, `700`). Never fall back to Roboto or Inter defaults.
- **Contrast & Accessibility:** Use Deep Navy (`#111C33`) or Ink Charcoal (`#111827`) text on Warm Amber buttons (`#F59E0B`) for WCAG AAA readability. Maintain minimum `44x44` logical pixel touch targets.
- **Metadata Restraint:** Prefer clean typographic separators (`·`) for timestamps, locations, and affiliation metadata. Reserve colored badges for high-signal states (`Lost`, `Found`, `Returned`, `Held at Security Desk`).

## 4. Product & Security Rules

- **Campus Access Only:** Enforce verified campus email OTP sign-in. Never expose user emails or phone numbers publicly in posts or chat headers.
- **Role Model:** `student`, `faculty`, and `security`. The `security` role is assigned server-side via allowlist/admin, never self-selected on sign-up.
- **Ownership Verification Gate:** Found items with a verification question require the claimant to submit an answer before opening a private 1-on-1 chat thread.
- **Flutter Code Standards:**
  - Strict typing with immutable model classes (`lib/models/`).
  - Centralized theme tokens in `lib/theme/app_theme.dart` (no inline magic hex colors inside screens).
  - Keep state mutations cleanly encapsulated in `AppState` (`ChangeNotifier`) or repository services so mock/local state swaps cleanly to Supabase.
