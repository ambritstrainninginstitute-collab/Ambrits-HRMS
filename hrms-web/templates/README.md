# Ambrits HRMS — UI Design System Templates

Reusable UI templates built with **Tailwind CSS v4 + shadcn/ui + lucide-react**,
following the Ambrits UI Design System spec. **Templates only** — nothing here
is wired into the existing app (`/src`) yet.

## Preview

```bash
cd web
npm run dev:templates        # serves the preview on :3001
# open http://localhost:3001/templates-preview.html
```

The preview renders every template inside a template switcher. The production
app (`npm run dev`) is untouched — it does not import `templates.css`.

## Design tokens (exact spec values)

| Token | Value | Where |
|---|---|---|
| Primary | `#0A4CA3` | buttons, active text, links |
| Gradient | `#0A4CA3 → #083A7D` | sidebar, mobile sheet, `.ds-gradient` |
| Active indicator | `#7ED957` | green left border, badges |
| Background | `#F5F7FA` | content area (`bg-surface`) |
| Card | `#FFFFFF` | cards, tables (`bg-card`) |
| Text | `#1F2937` | `text-ink` |
| Muted | `#6B7280` | `text-muted` |
| Border | `#E5E7EB` | `border-line` |
| Font | Poppins (400/500/600/700) | self-hosted via `@fontsource/poppins` |

Tokens are declared in `templates.css` under `@theme` and **scoped to
`.ds-root`** so they cannot leak into existing pages.

## Layout

| File | Spec |
|---|---|
| `layout/SidebarTemplate.jsx` | 64px collapsed → 224px on hover, 300ms transition, gradient bg; active = white bg + blue text + green left border |
| `layout/HeaderTemplate.jsx` | the ONE per-page header row (title + subtitle + bell + page actions + user chip), non-sticky like the real portal |
| `layout/MainLayoutTemplate.jsx` | sidebar + header + content (`#F5F7FA`, responsive padding); mobile → bottom-sheet nav (Sheet, rounded top, same gradient) |

## Pages (UI only, static sample data)

`pages/DashboardTemplate.jsx` · `pages/RecruitmentTemplate.jsx` ·
`pages/EmployeeTemplate.jsx` · `pages/OrganizationTemplate.jsx`

## Reusable components

`components/CardTemplate.jsx` (CardTemplate, StatCardTemplate) ·
`components/TableTemplate.jsx` (toolbar, badges, empty state, pagination) ·
`components/FormTemplate.jsx` (schema-driven fields, no logic)

`components/ui/*` are the shadcn/ui primitives (button, card, table, input,
textarea, label, select, badge, separator, sheet) restyled with the tokens.

## Rules honoured

- No APIs connected, no backend changes, no integration with existing logic.
- Existing `/src` pages and styles unmodified.
- Vite gains only: the `@tailwindcss/vite` plugin (inert until `templates.css`
  is imported) and a `dev:templates` script.
