# YAQMC host change for Motion

Host base: YAQMC/YAQMC@1524f60 (main, 0.1.3-beta.4 + 2)

`0001-feat-plugins-motion-hooks.patch` (`git am` on that base) adds what a style-only plugin needs to drive
transitions, all backward compatible:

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

Both patches modify GPL-3.0-or-later projects and are offered under that license; the plugin itself is MIT.
Verified with the host's renderer suite (1196 tests), Core plugin tests (199) and `tools/host-check.mjs`
against Electron + Core built from the patched tree ([report](../verification/report.json)).
