# Saddlepatch

The build plan, decisions and safety rules are in `PLAN.md`.

## Design system
All UI follows the design system in `design/`.
- Read `design/README.md` before any UI work. Section 12 is the build brief; section 11 is the "Never" list.
- Use the CSS variables in `design/tokens.css` and the classes in `design/components/bundle.css`. Don't hard-code colours, fonts or sizes.
- Before building a component, read `design/components/<Name>/README.md` and match `preview.html`.
- After building a page, screenshot it and check it against the "Never" list.
