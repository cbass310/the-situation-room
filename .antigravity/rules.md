# Gridiron Mogul — Antigravity CLI Guardrails
- NEVER tear down or rearrange the existing Dashboard layout, single-line top bar, 2-row Positional Unit Rankings, 7-tab Roster bar, or 6-Book Master Ledger.
- NEVER store base64 image strings inside React game state or `serializeDynastyState()`. Keep `serializedSaveKb < 2000`.
- Keep `showQaDiagnosticBar` defaulting to `false` on boot.
- Keep public `Settings` clean of Supabase URLs, Anon Keys, table names, and dev version tags.
- All 14 comic-noir scene banners live in `public/assets/*.webp` or IndexedDB `gridiron_mogul_brand_assets` with `loading="lazy" decoding="async"`.
- Maintain strict position-locked archetypes across all 11 position groups and realistic `.0`/`.5` sack increments.
- Every visual/layout fix must look clean in Dark, Midnight, and Light modes.
- Always verify `npm run build` passes with 0 errors before finishing.

## UI Copy & Text-Layout Standard (Permanent)
- **Short, Punchy Navigation & Sub-Tab Labels:** Tabs and sub-tabs must be **1–2 words max** (e.g., `Suite`, `Mandates`, `Turf Wars`, `Agents`, `Staff`, `Alerts`, `Open Market`, `Retirements`, `Hall of Fame`). Never use long compound phrases or `&` chains in tab pills.
- **Crisp Action Buttons:** Buttons must be **1–3 words max** (`Proceed to Offseason →`, `Performance Bonus`, `Ultimatum / Hot Seat`, `Fire`, `Offer / Tag`, `Approve`, `Deny`). Never cram mechanical stat math or full sentences inside a button label (place stat previews in a clean sub-line or `title` tooltip if needed).
- **Clean Section Headers (Zero Redundancy):** Headers must be short, direct, and never repeat the same concept twice in stacked banners (e.g., `Season Financial & Field Summary`, `Statistical Leaders / Team Showcase`, `Staff Evaluation`, `Verdict:`).
- **Zero Internal Dev / Engine Jargon in Player-Facing UI:** Never show internal architecture terms like `"6-Book Master Ledger Synced"`, `"Book VII"`, `"Book VI"`, `"Book V"`, `"Schema"`, `"Canonical Weighted"`, or `"Article 12"` in player-facing modals, cards, or headers. Use authentic pro-football / boardroom language instead.
- **Dynamic Owner Identity:** Always inject the user's configured `ownerProfile.ownerName` (never hardcoded `"Managing Partner"`) and active Chief of Staff name in RPG dialogues and receipts.
- **Zero Truncation / Zero Clipped Boxes:** Every label, badge, and card header must fit cleanly on desktop (`1280px–1920px`) and mobile without awkward line-wrapping, `...` cutoffs, or empty clipped containers.
