# Donation Tracking Design QA

## Sources

- Figma mobile: node `7136:12632`
- Figma desktop: node `7148:31696`
- Reference captures: `/tmp/donaid-tracking-mobile.png`, `/tmp/donaid-tracking-desktop.png`
- Browser target: seeded McGyver donation at `/donations/[tag]`

## Verified

- Desktop viewport: 1366×768. The final campaign frame is 720×270 at x=323, matching the centered Figma frame width. The role/status surface is centered at 360px.
- Mobile viewport: 360×800. The document and scroll width are both 360px with no overflowing descendants.
- Clean URLs open Donation Summary. Dismissing it adds `?details=true` without losing the donation route.
- The mobile Summary drawer opens at the 50% snap point (`top=400` in an 800px viewport) and expands to full height (`top=12`, `data-expanded=true`).
- Desktop overlays render as native modal dialogs with backdrop dismissal and labelled close controls.
- The guide covers roles, statuses, timeline controls, and reports.
- DON is open for an acknowledged donation; REM and DLV are collapsed. Timeline controls are native buttons with `aria-expanded` state.
- Activation opens from the WhatsApp CTA. Phone change, OTP verification, and resend are three separate native forms.
- The ACK report opens from the timeline, preserves `?tag=`, and highlights the matching donation row.
- Legacy RRC navigation permanently resolves to the corresponding REC URL while preserving `?tag=`.
- Visible controls use repository brand tokens and Lucide icons; campaign and activation artwork use local assets.

## Findings Fixed During QA

1. Mobile campaign media enforced a 384px width inside a 360px viewport. Removed the conflicting minimum height; final horizontal overflow is zero.
2. Base UI exposes snap offsets but does not apply them in an unstyled Drawer. Added the documented swipe/snap transform and an accessible handle for deterministic half/full states.
3. Desktop content was wider than the source frame. Constrained header, hero, role/status card, and timeline to the measured Figma proportions.
4. The anonymous status card omitted the notification-intent link. Added the Figma/brief copy and kept the validated activation follow intent.

final result: passed
