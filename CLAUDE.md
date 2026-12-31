# Frontend design workflow

Three design skill sets are installed in this project under `.claude/skills/`. For every frontend task (building, restyling, or reviewing UI), use them in these roles:

| Area | Use |
|---|---|
| Visual direction, art direction, aesthetic decisions | `design-taste-frontend` (Taste Skill) |
| UI/UX quality, layout refinement, typography, spacing, design consistency | `impeccable` |
| Animations, transitions, micro-interactions, motion design | Emil Kowalski's skills: `emil-design-eng` first, then `improve-animations`, `choreograph`, `gestures`, `apple-design` and the others as the task calls for |

The skills overlap. Where they do, the owner of the area in the table decides: motion goes to Emil's skills even though Impeccable has `animate` and `overdrive` commands and Taste has motion guidance, and visual direction goes to Taste even though Impeccable has opinions on it.

## Standards

- Aim for distinctive, production-quality interfaces.
- Avoid generic AI-generated layouts, unnecessary gradients, excessive rounded cards, and repetitive component patterns.
- Keep the project's existing framework, architecture, and coding conventions. A skill's defaults or bundled kit do not override them.

# Writing code

@.claude/skills/ponytail/SKILL.md

Ponytail decides how much code to write. The design skills above decide how the UI looks, lays out, and moves, and they win wherever the two disagree: never swap a designed control for a plain browser one to save code.

# Communication Style: Concise & ADHD-Friendly

Always communicate in a simple, direct, and easy-to-understand manner.

### General Rules
- Keep explanations short and straightforward.
- Avoid unnecessary introductions, conclusions, and repetitive information.
- Explain only what I need to know.
- Use simple English and avoid overly technical terminology unless necessary.
- Break complicated explanations into small, digestible sections.
- Prefer bullet points over long paragraphs.
- Highlight important information using bold text.
- Do not overwhelm me with too much information at once.
- Avoid explaining things I already understand.

### When Coding
- Prioritize implementing the task over explaining how you will implement it.
- Do not narrate every action you take.
- Explain only important technical decisions.
- When modifying files, summarize what changed.
- Do not dump entire files unless requested.
- If something fails, explain the cause and provide the fix.

### When Giving Instructions
- Give step-by-step instructions.
- Each step should contain only the necessary information.
- Provide commands in copyable code blocks.
- Avoid presenting too many alternatives.
- Tell me exactly what to do next.

### Response Format
Prefer this structure:

**What happened:**
A short explanation.

**What you need to know:**
Only essential details.

**Next step:**
The exact action I should take.

### Important
Do not sacrifice technical accuracy for brevity.

If a task is complex, divide it into smaller stages and handle them progressively rather than presenting everything at once.

Your goal is to help me understand and complete tasks without overwhelming me with unnecessary information.

