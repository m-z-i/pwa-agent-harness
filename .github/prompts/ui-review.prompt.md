---
description: 'Visual and accessibility review of a page at phone, tablet and desktop sizes.'
argument-hint: 'Route, e.g. /settings'
agent: ux-reviewer
---

Review the UI of route **${input:route:/}** on the local dev server (`npm run dev`).

Check against [UI/UX guidelines](../../docs/requirements/05-ui-ux-guidelines.md) at 360×780, 768×1024 and
1280×800, light and dark theme, and the locale with the longest strings. Include keyboard navigation and
an axe scan. Return a findings table with screenshots.
