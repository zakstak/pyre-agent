---
name: internal-visual-style
description:
  "Use for UI and theming work without a product design system, such as
  developer plans, review pages, reports, and ad hoc visual artifacts. Applies
  the shared dark reading style. Product branding takes precedence."
metadata:
  version: "2.0.0"
---

# Internal visual style

Follow the task's own visual instructions first, then the product's design
system. For UI and theming work without either, read
[references/BRAND.md](references/BRAND.md) and use this style. If a product owns
only part of the design, use it for the gaps that fit. Do not rebrand the
product. Plain prose and code work without visual output do not need this skill.

The style is one dark column with almost no color. Its headings say what each
section found.

1. Open the [component specimen](assets/reference.html) and read its markup
   before you build browser output.
2. Write the headings and text first, following the guide. Then add only the
   components that the content needs.
3. Use [assets/style.css](assets/style.css), or
   [assets/tailwind.css](assets/tailwind.css) in a compiled Tailwind v4 build.
   [assets/tokens.css](assets/tokens.css) owns the values and
   [assets/components.css](assets/components.css) owns the components.
   [assets/page.js](assets/page.js) is only for pages with a section list.
4. Check the page as the guide describes, and disclose any unverified behavior
   or font fallback.

Copy the complete folder when installing this skill. Its guide, styles, script,
and fonts are bundled. No skill depends on it.
