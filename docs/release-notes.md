Configurable transitions for YAQMC: pages (Back mirrors the forward transition), the lyrics page (closing reverses the opening), tabs, menus, dialogs, drawers, list changes, button presses and switches.

**Install:** download `dev.motion.yaqmc-{{VERSION}}.yaqmc-plugin` below → YAQMC Settings → Plugins → Install from file → keep *Register styles* → enable.
SHA-256: `{{SHA}}`

**Rules:** None, Fade in, Slide, Rise, Fade and scale, Zoom settle, Soft spring, each with a duration. Set them for one interaction on one page, a whole page, an interaction everywhere, or globally; the first set rule wins in that order. *Inherit* and *None* are different. Each settings row shows where its value comes from, has Replay and Reset. Reduced motion turns everything off; disabling the plugin restores YAQMC's own animations.

**Host requirement:** pages, the lyrics page, direction-aware Back and the settings form need a YAQMC build with the host change attached here (`0001-feat-plugins-motion-hooks.patch` for YAQMC `main` at {{HOST_BASE}}, plus `yaqmc-plugins-docs.patch` for the API docs). Without it the plugin installs but its settings cannot be opened, and only overlays, lists, tabs, presses and switches animate with the default Fade.

**Test checklist:** https://github.com/{{OWNER}}/{{REPO}}/blob/main/docs/checklist.md
