---
name: design-taste-frontend
description: Review and refine public portfolio screens for specific art direction, clear information hierarchy, meaningful imagery and responsive layout. Local guidance-only adaptation of Taste Skill, without external tooling or hooks.
---

# Taste Skill — local refinement route

Source: [Taste Skill 2.6](https://github.com/Leonxlnx/taste-skill/tree/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill) (MIT). This is a deliberately limited adaptation, not the upstream full kit.

1. Read the project DESIGN.md and AGENTS.md. Preserve the actual content, functionality, stack, identity, and intended information architecture.
2. Establish the visitor's job and inspect the existing layout at desktop and phone sizes. Make the opening explain the person's role, point of view and next action. Review at a distance for composition and at reading size for type, crops and clarity.
3. Make a deliberate composition for each section's purpose. Use the existing original artwork and project imagery; don't invent claims, brands or screenshots. Avoid repeating generic badge grids, identical cards, gratuitous rules and labels. Use existing design tokens and Utakata-UI primitives.
4. Read [writing](references/writing.md) for concise copy and [interactions](references/interactions.md) for native interactions, adapting to the existing GSAP and View Transitions.
5. Check the same content before and after with a trusted local browser: mobile wrapping, visible actions, keyboard return, long or empty data and reduced motion. Report gaps honestly.

No upstream scripts, bundled demos, downloads, model/image providers, or Stop hooks are installed. Do not run external scripts or add dependencies from this reference. The five-section portfolio architecture takes precedence over new-site templates and section quotas.
