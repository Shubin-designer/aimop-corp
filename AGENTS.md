# Project implementation rules

These rules are mandatory for every change in this repository.

## Single source of truth

- Figma layouts, the supplied design-token JSON files, and the shared project tokens are the only sources of design values.
- Do not invent dimensions, spacing, colors, typography, breakpoints, effects, or responsive behavior.
- Use the established responsive ranges: `320–479`, `480–767`, `768–1023`, `1024–1439`, `1440–1919`, and `1920+`.

## Shared styles and components

- Define every repeated primitive once in the global design system. Examples include headings, `section-copy`, buttons, links, fields, focus states, icons, and spacing tokens.
- Build every repeated section as one reusable component. Pages may pass content and only those variants that are explicitly present in Figma or requested by the user.
- Never recreate a shared component or its CSS for an individual page.
- Never add page-specific overrides, combo classes, higher-specificity selectors, or one-off values to alter a shared primitive.
- A local exception is allowed only when the user or Figma explicitly defines a real variant. Implement that variant at the shared component level and document why it exists.
- When a shared element is wrong, fix its token or source component. Do not cover the problem with another override.
- Pointer and browser-autofill focus on fields and controls may apply the UIKit active state but must not show the outer focus ring. The shared LilacRing is shown only after keyboard focus navigation with Tab, not while typing into or autofilling an already focused field. Custom radio and checkbox controls must render a single ring on their visible control, never a second ring on the visually hidden native input.

## Responsive implementation

- Each shared component owns its responsive behavior across all approved ranges.
- Prefer content-driven flex layouts, wrapping, intrinsic sizing, `min()`, `max()`, and `clamp()` where they express the approved layout mathematically.
- Do not introduce isolated breakpoints or fixed dimensions to patch a single viewport.
- Do not add forced line breaks to control wrapping unless the user or Figma explicitly requires that exact break. Preserve natural wrapping and Russian typography.

## Change discipline

- Before editing, search for the existing token, primitive, component, and all overrides that affect it.
- Remove redundant or conflicting declarations instead of layering new declarations on top.
- Keep changes limited to the elements requested by the user. Do not restyle adjacent or previously approved sections.
- After editing, search again for duplicate or conflicting rules, run `git diff --check`, and run the project build.

## Icons

- Use Tabler Icons unless the user or Figma explicitly provides a custom icon.
- Keep icon size, color, and stroke aligned with the shared UI tokens; do not substitute icons from another library.

## Typography

- Always join `AI` and `агент` with a non-breaking hyphen: `AI‑агент`. The rule applies to every grammatical form and prevents `агент` from moving to a separate line.
- Keep the global Russian typography transform enabled so future plain-hyphen content is normalized automatically.
