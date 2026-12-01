# YAQMC host change for Motion

Host base: YAQMC/YAQMC@535911a (`main` after 0.1.3-beta.4; not in a tagged release yet)

Upstream merged this change as 535911a, together with plugin settings i18n. It adds what a style-only plugin needs
to drive transitions, all backward compatible:

- **Style hooks:** `html[data-yaqmc-page]`, `html[data-yaqmc-nav="forward|back"]`, `html[data-yaqmc-lyrics]`,
  `[data-yaqmc="page"]` (route content), `[data-yaqmc="lyrics-stage"]`.
- **Lyrics sheet:** an enter/exit ends when whatever animation runs on the stage ends (not only the built-in
  keyframes); a `0s` animation settles at once; the watchdog uses the computed duration.
- **Settings → CSS:** `"cssVariables": true` in a style plugin's `settingsSchema` exposes declaration-safe values as
  `--yaqmc-setting-<plugin>--<field>`. A settings write to a plugin without a worker re-syncs its styles in place
  instead of removing and re-adding them.
- **Settings form:** optional `groups`/`group`, `inherits` (effective value + source line + Reset), `preview`
  (replayable sample), `{ value, label }` options; desktop rows align, narrow widths use one column with 44px
  controls. Schemas without these keys render exactly as before; saved values are untouched.
- **Core:** up to 256 settings fields, labelled select options, `null` clears a non-required field,
  `styleSettings` in `plugin_active_resources`.

`yaqmc-plugins-docs.patch` documents these additions in YAQMC/yaqmc-plugins (`docs/plugin-style-api.md`,
`docs/plugin-development.md`, zh-CN and the starter's offline mirror; base 1157a2d).

The docs patch modifies a GPL-3.0-or-later project and is offered under that license; the plugin itself is MIT.
Verified with `tools/host-check.mjs` (39 checks, including zh-CN/zh-TW settings) against Electron + upstream
`main` at 535911a ([report](../verification/report.json)).
