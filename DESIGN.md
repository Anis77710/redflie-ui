# Redflie · publishing desk

This is an interactive design preview. The first visit opens Anisha’s Business dashboard. Use the four-square menu next to the bell, the profile menu, or ⌘/Ctrl K to change sample workspaces. The public site is at `/?site=1` when signed in and `/` when signed out. The interactive style guide is at `/design-system`.

## Visual system

- **Desk:** a neutral gray canvas, white frame, inset #F6F6F7 work areas, white cards. The public and discovery surfaces add rice paper and restrained grain. Text #19191C, secondary #656770, borders #E6E5E5.
- **Ink & emphasis:** #C72E28 vermilion, #7E1018 wine, #FCEAE8 blush. Save the dark silk treatment for plan or action summaries. Marigold is a festival accent. Teal, blue and amber identify status; each status has text. Destructive actions use outlined #B42318, not the primary gradient.
- **Type:** locally hosted Bricolage Grotesque for headings and figures, Figtree for UI, Noto Sans Devanagari for Nepali. Tabular metrics; 12 / 14 / 16 / 18 / 24 / 32 / 44 / 64 base scale. Dates display in Nepal time, stored as ISO instants. Pricing uses NPR.
- **Geometry:** 4px base, 12px form controls, 16–20px panels, pill actions and tabs. The working surface scrolls independently from the desktop navigation. At 900px and below, bottom navigation or the admin drawer replaces the rail. Compact admin records respond to the available panel width.
- **Interaction:** Radix dialogs and menus, visible focus, reduced-motion overrides, guarded editors, short transitions, live status feedback, inline validation and specific confirmations. Patterned bars and the semicircular pipeline share the same four red tones. Posters render structured text inside a 4:5 keyline, without HTML injection.

## Preview map

| Surface | Entry points |
| --- | --- |
| Public | `/`, `/pricing`, `/for-creators`, `/for-businesses`, `/privacy`, `/terms`, `/design-system` |
| Access | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`, `/403`, custom unknown-route view |
| Business / Creator | `/app`, `/app/studio[/id]`, `/app/posts`, `/app/calendar`, `/app/accounts`, `/app/media`, `/app/analytics`, `/app/automation`, `/app/billing`, `/app/settings` |
| Shopper | `/feed`, `/saved`, `/following`, `/preferences` |
| Admin | `/admin`, `/admin/users[/id]`, `/admin/workspaces[/id]`, `/admin/moderation`, `/admin/accounts`, `/admin/publishing`, `/admin/plans`, `/admin/subscriptions`, `/admin/ai`, `/admin/announcements`, `/admin/audit`, `/admin/settings` |
| Shared | `/notifications`, search palette, persona selector, account menu |

## Reference flows

- **Business:** Plan campaign → Generate post → Try another version → English / नेपाली → choose channels and media → Schedule → Tomorrow 10:00 → Schedule post → Open calendar. Drafts don’t use quota. The illustrated concept is not attached media.
- **Shopper:** Switch to Local feed → save a post → follow its author → adjust town and interests. Undo removes or restores collection changes.
- **Admin:** Switch to Admin panel → Retry failed jobs → Retry → enter a reason → inspect Queued and Audit log. The staff-role selector previews access levels. Moderation decisions apply to matching sample feed entries in this preview only.

## Implementation boundary

Next.js App Router, React, TypeScript and Tailwind. Preview sessions, registration, login, logout, notifications and workspace persistence run in the browser through `localStorage` in `src/services/preview.ts`; no server, database or account service is required. `src/services/preview.ts` and `src/services/admin.ts` separate typed preview behavior and fixtures. No real social credentials are needed; never paste real provider tokens into a preview. Manual token fields are discarded. Live Meta OAuth, external publishing, automated posting, real admin operations, email reset delivery, file uploads, poster export, payments, invoices, SMS and WhatsApp delivery are not connected. The preview clock checks due posts while open and on return. Platform insights use unavailable values, not estimated engagement.

Use `src/app/globals.css` and `src/ui/kit.tsx` for shared tokens and primitives. The central language catalog is `src/ui/locale.tsx`. UI language and Studio’s default content language are separate preferences.
