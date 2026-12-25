# @sphere/ui

Components of [shadcn/ui](https://ui.shadcn.com), style `new-york-v4`, and the theme in `src/theme.css`. In every
file the imports are adapted: `cn` comes from `./utils`, other components from `./<name>`.

These differ in more than that. When you take over a newer version of one, put the change back:

| Component | Change |
|---|---|
| `alert` | The variant `warning` |
| `badge` | The variants `success`, `warning` and `danger` |
| `calendar` | The names of the months follow `locale` instead of the browser |
| `checkbox` | A dash instead of the check mark while it is `indeterminate` |
| `dialog`, `sheet` | `closeLabel`, the name of the close button for screen readers |
| `sonner` | No `next-themes`. The theme is a prop |

All others can be replaced as they are. Add a line here when you change one.
