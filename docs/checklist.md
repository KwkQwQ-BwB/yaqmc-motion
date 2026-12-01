# Motion test checklist

Each step: what to do → what you should see. Run on a YAQMC build that includes
YAQMC/YAQMC@535911a (`main` after 0.1.3-beta.4). Start from a fresh install of the plugin unless a step says otherwise.

| #   | Operation | Expected result |
| --- | --------- | --------------- |
| 1   | Settings → Plugins → Install from file → `dev.motion.yaqmc-<version>.yaqmc-plugin` → keep **Register styles** → Install and enable. | Motion is Active. Only the *Register styles* permission is requested. |
| 2   | Click Home, then Search in the sidebar. | Each page fades in (global default: Fade in, 220 ms). |
| 3   | Plugins → Motion → Details → **Global default › Every transition** = *Slide*. Navigate Home → Search, then press Back. | Applies immediately, no restart. Forward slides in from the right; Back slides in from the left (the forward transition mirrored). |
| 4   | Set **Every transition · duration (ms)** = 800 and navigate. | The slide takes visibly longer. Rows below show "Inherited: 800 from Global default › …". |
| 5   | **By interaction › Menus** = *Fade and scale*. Open any dropdown or a "More actions" menu. | The menu scales in. Under **Page: Lyrics › Menus** the row reads "Inherited: Fade and scale from By interaction › Menus". |
| 6   | **Page: Settings › Whole page** = *None*. Open Settings, then open one of its dropdowns; then open a menu on Home. | Settings appears without animation and its dropdowns open instantly (a page rule beats an interaction rule). Menus on Home still scale in. |
| 7   | **Page: Lyrics › Close lyrics** = *None*. Play a song, open the lyrics page, open its "More actions" menu, close the menu, close the lyrics page. | Lyrics opens with the inherited transition, its menu still animates in, and the lyrics page closes instantly, with no 500 ms slide. |
| 8   | On that row, check the source line, then press **Reset**. Close the lyrics page again. | Before: "Set here; overrides inherited rules". After Reset the select shows "Inherit (…)", the source line names the rule it inherits, and closing plays the open transition in reverse. *None* and *Inherit* are different values. |
| 9   | Press **Replay** next to several rules; set one rule to *None* and press Replay. | The swatch plays that rule's effective preset and duration each time; a *None* rule's swatch does not move. |
| 10  | Plugins page → switch between **Management** and **Plugin Store** tabs (also Search result tabs, Artist tabs). | The newly shown tab content animates. |
| 11  | Open a plugin's **Details** (dialog). Player bar → **Show queue** (drawer). | The dialog and the queue drawer animate with their rules. |
| 12  | Open an album or playlist; then reorder a song in the queue. | Track rows animate in; the moved queue row animates. |
| 13  | Press and hold any button; flip a Settings switch on, then off. | Holding gives press feedback; the switch animates in both directions. |
| 14  | Turn on the OS reduce-motion setting (Windows: Settings → Accessibility → Visual effects → Animation effects off; macOS: Reduce motion; Android: Remove animations). Repeat steps 2, 5, 7. | No plugin animation anywhere; the lyrics page opens and closes without a transition. |
| 15  | With the keyboard only: Tab to a menu button, press Enter, use the arrow keys, press Escape. | Focus moves into the menu and back to its button exactly as without the plugin. |
| 16  | On a touch device: scroll lists, drag lyrics, use the back gesture during and right after a transition. | Gestures respond normally; nothing blocks touches while animating. |
| 17  | While a song plays, open and close the lyrics page several times with different presets (including *None*). | The progress bar and the highlighted lyric line keep time: no pause, jump or restart. |
| 18  | Quit and restart YAQMC. | Rules from steps 3–7 still apply without opening the settings; the form shows the same values. |
| 19  | Plugins → Motion → **Disable**. Navigate and open/close lyrics. Then **Enable**. | Disabled: YAQMC's own animations return (lyrics slides up/down in 500 ms). Enabled: the saved rules apply again. |
| 20  | Plugin details on a wide window, then on a narrow window or phone. | Desktop: every row's control lines up in one column. Narrow: one column, full-width controls at least 44 px tall. |
| 21  | Open another plugin's settings (for example the *Actions* example) and change a value. | Same classic form as before, the value saves and survives a restart. |
| 22  | Settings → Language → 简体中文, open Motion's settings; then 繁體中文, then English. | Group titles, rule names, presets, descriptions and source lines switch language in the open form; the selected values stay the same. |
