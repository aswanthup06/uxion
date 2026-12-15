<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI & Styling Rules

- **Borderless design system:** Never add `border`, `border-*`, or `focus:border-*` utility classes to cards, containers, inputs, or buttons. Use tonal surface contrast (`bg-surface-*`, `bg-white/10`, `focus:bg-white/15`, etc.) per [src/app/globals.css](file:///c:/Users/PAVLION/uxion/src/app/globals.css).
- **Reuse shared UI components:** Always check `src/app/components/` and sibling modals before writing raw form controls—for example, always use [Checkbox](file:///c:/Users/PAVLION/uxion/src/app/components/Checkbox.tsx) instead of a raw `<input type="checkbox">`.
