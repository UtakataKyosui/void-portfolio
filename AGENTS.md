# Agent guidance

## UI and design work

- Read `DESIGN.md` and inspect the existing page and components before changing the interface. Keep the portfolio’s underwater visual direction, established tokens, and interaction patterns unless the user asks for a different direction.
- Choose only the skill or skills that fit the request. The skills under `.agents/skills/` are a toolbox; do not load the whole collection for routine UI work.
- For a new visual direction, use `frontend-design` or `hallmark`, choosing the closer fit. Hallmark can design new pages; use it to redesign an existing interface only when the user names Hallmark.
- Use `impeccable` for a requested interface critique, audit, polish, or broader redesign. For a focused review, prefer the matching `better-*` skill such as `better-interface`, `better-layout`, `better-motion`, or `better-accessibility`.
- For interaction details, prefer `emil-design-eng`; use `better-motion`, `threejs-animation`, or `web-motion-view-transitions` when the task is specifically about those areas.
- The user’s brief and `DESIGN.md` define the project direction. Treat skill advice as guidance and adapt it to the existing code, accessibility needs, and requested scope.
- Preserve upstream skill references, invocation metadata, and license files when updating imported skills. Their source commits are recorded in `docs/agent-skills.md`.
