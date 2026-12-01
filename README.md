# Motion for YAQMC

Configurable transitions for [YAQMC](https://github.com/YAQMC/YAQMC): page navigation (Back plays the forward
transition mirrored), the lyrics page (closing plays the opening in reverse), tabs, menus, dialogs, drawers, list
changes, button presses and switches.

**Download:** [latest release](https://github.com/KwkQwQ-BwB/yaqmc-motion/releases/latest) →
`dev.motion.yaqmc-<version>.yaqmc-plugin`, then Settings → Plugins → Install from file.

## Rules

Presets: **None**, **Fade in**, **Slide**, **Rise**, **Fade and scale**, **Zoom settle**, **Soft spring**, each with
a duration in milliseconds. Rules can be set:

1. for one interaction on one page (for example *Lyrics › Close lyrics*),
2. for a whole page,
3. for an interaction everywhere,
4. globally.

The first rule that is set wins, in that order. *Inherit* (empty) and *None* are different: *None* turns that
transition off, *Inherit* takes the next rule. *Back / close* inherits *Open / navigate* at the same level.
Example: *Lyrics › Close lyrics* = None turns off the lyrics close animation, while the lyrics page's menus keep
the global fade.

The settings group these rules (global, by interaction, one collapsible section per page). Each row shows where
its value comes from, has a **Replay** preview and a **Reset** back to inherit. Changes apply immediately and
persist. The OS reduce-motion setting turns every transition off. Disabling the plugin restores YAQMC's own
animations. Settings text follows YAQMC's language: English, 简体中文 or 繁體中文. The plugin is CSS only: no script, no data access, no network; it never touches playback, focus or input.

## Host requirement

Pages, the lyrics page, direction-aware Back, the settings form and its Chinese text need a YAQMC build that
includes [YAQMC/YAQMC@535911a](https://github.com/YAQMC/YAQMC/commit/535911a) (on `main` since 2026-11-30, not in a
tagged release yet; 0.1.3-beta.4 and earlier lack it). That change adds stable page/direction hooks, plugin settings as CSS
variables, grouped/inheriting settings with previews, and lets plugins replace the lyrics sheet animation.
On hosts without it the plugin still installs (YAQMC ≥ 0.1.2), but its settings cannot be opened ("too many
fields") and only menus, dialogs, drawers, lists, tabs, presses and switches animate, with the default Fade
(not verified on those hosts).

## Development

```bash
npm run build   # build/dev.motion.yaqmc/ (unpacked) and dist/dev.motion.yaqmc-<version>.yaqmc-plugin
npm test        # schema limits, CSS chains = settings inheritance, reduced-motion gate, package rules
node tools/host-check.mjs <yaqmc-checkout> <out-dir> [example-plugin]   # real Electron host + Core
```

`tools/model.mjs` is the single rule table: the settings schema and the stylesheet are both generated from it.
[Test checklist](docs/checklist.md) · MIT licensed.
