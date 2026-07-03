# Donation Tracking Design QA

## Previous Tracking Page QA

This section records the earlier tracking-page snapshot. Its Summary drawer assertions are superseded by the current Donation Summary Dialog QA below.

### Sources

- Figma mobile: node `7136:12632`
- Figma desktop: node `7148:31696`
- Reference captures: `/tmp/donaid-tracking-mobile.png`, `/tmp/donaid-tracking-desktop.png`
- Browser target: seeded McGyver donation at `/donations/[tag]`

### Verified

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

### Findings Fixed During QA

1. Mobile campaign media enforced a 384px width inside a 360px viewport. Removed the conflicting minimum height; final horizontal overflow is zero.
2. Base UI exposes snap offsets but does not apply them in an unstyled Drawer. Added the documented swipe/snap transform and an accessible handle for deterministic half/full states.
3. Desktop content was wider than the source frame. Constrained header, hero, role/status card, and timeline to the measured Figma proportions.
4. The anonymous status card omitted the notification-intent link. Added the Figma/brief copy and kept the validated activation follow intent.

final result: passed

## Activation Modal QA

### Sources and State

- Figma mobile: node `7138:22973`, 362x722, captured at `/tmp/activate-mobile.png`.
- Figma desktop: node `7148:31874`, 1366x768, captured at `/tmp/activate-desktop.png`.
- Implementation captures: `/tmp/activate-implementation-mobile.png` and `/tmp/activate-implementation-desktop.png`.
- Anonymous activation form; phone digits remain session-driven.

### Full-view and Focused Comparison

- Mobile overlay is a square-edged 378px bottom sheet; the reference is 377px. The 20px image inset, 120px image, full-width input and button, and stacked content match.
- Desktop overlay is 576x272 with an 8px inset, 264x256 image region, and compact form column.
- Lustria heading, Work Sans form copy, spacing, stone tokens, blue action, doorway asset, and visible copy match the references.
- The standalone route captures isolate the shared panel; intercepted shell geometry was verified from the same components at both responsive branches.

### Patches Made

- Removed the generic overlay header, close button, and mobile drag handle for this modal only.
- Added activation-specific mobile and desktop shell geometry.
- Matched the image crop, heading, input, legal copy, and action sizing.

### Findings

- No actionable P0, P1, or P2 differences remain.

final result: passed

## Tracking Page Figma Fidelity QA — Current

### Sources

- Figma mobile all expanded: node `7147:26923`, 362×1227
- Figma mobile all collapsed: node `7147:26285`, 362×806
- Figma mobile latest-progress states: nodes `7140:23509`, `7145:25482`, `7145:25854`, `7147:26719`, `7147:26481`, and `7146:26089`
- Figma desktop: node `7148:31696`, 1366×768
- Reference captures: `/tmp/tracking-all-expanded.png`, `/tmp/tracking-all-collapsed.png`, `/tmp/tracking-acknowledged.png`, `/tmp/tracking-issued.png`, `/tmp/tracking-late.png`, `/tmp/tracking-remitted.png`, `/tmp/tracking-scheduled.png`, `/tmp/tracking-delivered.png`, and `/tmp/tracking-desktop.png`
- Implementation captures: `/tmp/tracking-implementation-mobile-default-final.png`, `/tmp/tracking-implementation-mobile-all-collapsed.png`, `/tmp/tracking-implementation-desktop-final.png`

### Viewports and States

- Mobile implementation: 360px wide; acknowledged donation with DON open by default, plus verified all-collapsed and all-expanded control states.
- Desktop implementation: 1366×768; acknowledged donation with the centered 720px campaign frame and the right-half timeline.
- Interaction verification: the three native timeline buttons independently reached all `aria-expanded=true` and all `aria-expanded=false`; a reload restored only the current progress to open.

### Full-view and Focused Comparison Evidence

- The original-resolution mobile source and implementation, mobile collapsed source and implementation, and desktop source and implementation were opened together in one comparison input.
- Focused inspection covered the header/guide row, hero crop and overlapping party marks, role rail, status card/action treatment, notification footer, and timeline markers/copy. Separate crops were unnecessary because these regions were readable at original resolution.

### Required Fidelity Surfaces

- Fonts and typography: Work Sans and Lustria use the source sizes, weights, leading, tracking, and tabular date treatment. Timeline AM/PM casing is deterministic across server and browser rendering.
- Spacing and layout rhythm: mobile hero is 320×120 at x=20/y=153 and the role rail is 320×33 at x=20/y=380. Desktop hero is 720×270 at x=323/y=129, role rail is x=503/y=379, status is x=503/y=420, and the timeline axis is x=683.
- Colors and visual tokens: the page uses the Figma `#eeeded` surface, stone borders/text, brand progress states, orange notified badge, and `#e3e1ee` notification footer.
- Image quality and asset fidelity: the campaign crop and both party marks use source Figma assets stored locally; the 1440px campaign JPEG is sharp at the 720px desktop slot.
- Copy and content: status descriptions, stage titles, timeline detail sentences, and report labels remain data-driven and match the supplied state designs.

### Patches Made

- Rebuilt the responsive page composition and exact mobile/desktop overlap geometry.
- Replaced the generic role/status/timeline styling with the supplied role rail, compact status panel, and center-axis timeline.
- Corrected state ownership: Acknowledged/Issued/Notified open DON, Remitted/Scheduled open REM, and Pending/Released open DLV.
- Kept exactly three timeline stages and moved advice, reminder, reconciliation, payment, and delivery copy into the appropriate expandable stage.
- Added persistent source campaign and party assets plus the desktop notification pointer.
- Restyled follow/WhatsApp and Donation summary controls without changing their navigation or server actions.

### Accepted State Variance

- The local QA donation contains current seeded amount, dates, and campaign text rather than the illustrative Figma values.
- The local anonymous session renders the designed WhatsApp notification action/footer; the mobile Figma frames show the authenticated Following branch.
- The circular Next.js development indicator is development-only and is absent from the production build.

### Findings

- No actionable P0, P1, or P2 differences remain.

final result: passed

## Donation Summary Overlay Positioning QA

### Sources

- Figma mobile overlay: node `7337:6113`, 360×720
- Figma desktop overlay: node `7337:5599`, 1366×768
- Mobile implementation: `/tmp/donaid-summary-sheet-mobile-collapsed.png`
- Desktop implementation: `/tmp/donaid-summary-dialog-desktop-centered.png`
- Full-view comparisons: `/tmp/donaid-summary-overlay-comparison-mobile.png`, `/tmp/donaid-summary-overlay-comparison-desktop.png`

### State and Geometry

- Mobile collapsed state: the native dialog is 360×720; its 366px transparent backdrop spacer places the 816.48px summary at y=366, matching the Figma wrapper exactly.
- Mobile expanded state: one user scroll snaps the summary to y=0 at `scrollTop=366`; continued scrolling reaches `scrollTop=462.5`, exposing the complete summary.
- Desktop state: the native dialog is 720×466 at x=323, y=151, exactly centered in the 1366×768 safe viewport.

### Fidelity Surfaces

- Fonts and typography: unchanged from the previously passed summary-content comparison.
- Spacing and layout rhythm: overlay dimensions and positions match both new reference frames.
- Colors and visual tokens: the native backdrop opacity and summary surfaces match the references.
- Image quality and assets: existing campaign and QR assets remain sharp at both target sizes.
- Copy and content: complete summary copy remains intact and data-driven.
- Focused comparison was not required because the requested change concerns full-frame positioning and scrolling; summary content detail already passed its focused QA above.

### Patches Since Previous QA

- Added a mobile scroll-snap spacer that initially exposes the bottom 354px of the summary.
- Kept the complete summary in the same native dialog scroll container so expansion and subsequent content scrolling form one continuous gesture.
- Constrained the desktop native dialog to the Figma 720×466 frame with safe viewport maximums and automatic centering.

### Findings

- No actionable P0, P1, or P2 differences remain.

final result: passed

## Donation Summary Dialog QA

### Sources

- Figma mobile: node `7225:3570`, 360×816
- Figma desktop: node `7248:4389`, 720×466
- Side-by-side captures: `/tmp/donaid-summary-comparison-mobile.png`, `/tmp/donaid-summary-comparison-desktop.png`
- Browser target: intercepted `/donations/[tag]/summary` dialog using local seeded donation data

### Verified

- Section geometry, responsive reflow, borders, campaign image placement, and QR placement match both reference frames.
- Lustria and Work Sans hierarchy, sizes, weights, line heights, and link treatments match.
- The complete copy and content order are preserved; donation-specific values remain data-driven.
- Summary opens through an intercepted parallel route in a native `dialog`; Dismiss returns to the donation detail route.
- The canonical summary route remains directly accessible.

### Accepted P3 Variance

- The generated QR uses the repository's existing branded center mark instead of the plain Figma QR center. QR content remains donation-specific and scannable.

final result: passed
