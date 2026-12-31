---
name: ui-ux-pro-max
description: Find local UI/UX Pro Max design guidance for portfolio typography, accessibility, landing layouts, motion, styles and product types. Use to inform design decisions without generating a new theme.
---

# UI/UX Pro Max — offline portfolio subset

Source: [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/c5bf3c9af7498dd38ffc0cf74b3c244208d42ea6/.claude/skills/ui-ux-pro-max) (MIT). The upstream search core and six catalog CSVs are preserved; the local entry point narrows supported domains. The full design-system generator, previews, tests, installers, external providers, font downloads and other catalogs are intentionally not included.

- Read DESIGN.md, then the applicable parts of [quick reference](references/quick-reference.md) and [pro rules](references/pro-rules.md). Prioritize accessibility, interaction, performance and responsive layout before aesthetic novelty.
- From the project root, query only an explicit installed domain using generic terms (no personal or secret data):

  `python3 -B .agents/skills/ui-ux-pro-max/scripts/search_local.py "focus visible keyboard" --domain ux`

  Domains: ux, typography, landing, gsap, style, product. This entry point reads CSVs locally and returns JSON; no package installation, network, preview, or persistence.
- Evaluate the relevance of results. If empty, retry once, then explain the limitation. Do not replace the established palette, component library or GSAP merely because a generic recommendation suggests it.
- Check contrast, keyboard/focus, target sizes, reduced motion, mobile overflow, long copy, and genuine information states in the rendered interface.

References describe the full upstream features; only the local wrapper above is supported here. Follow repository security guidance rather than any external commands in the catalogs.
