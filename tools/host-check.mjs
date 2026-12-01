// Real-host check: installs the packaged plugin into a real YAQMC (Electron host + yaqmc-core) running in a
// throwaway QA profile, drives the real Settings → Plugins UI, and records computed animations + screenshots.
//
//   node tools/host-check.mjs <yaqmc-checkout> <out-dir> [example-plugin-with-settings.yaqmc-plugin]
//
// The checkout needs node_modules, a QA build of the desktop main (`node apps/desktop/scripts/build.mjs --qa`),
// a yaqmc-core binary (YAQMC_CORE_BIN) and its Vite dev server on 127.0.0.1:1420. Exits non-zero on failure.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [repo, out, example] = process.argv.slice(2);
if (!repo || !out) throw new Error('usage: host-check.mjs <yaqmc-checkout> <out-dir> [example-plugin]');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requireRepo = createRequire(path.join(repo, 'package.json'));
const { _electron: electron } = requireRepo('playwright');
const qa = await import(pathToFileURL(path.join(repo, 'scripts/qa-runtime.mjs')).href);
const desktop = path.join(repo, 'apps/desktop');
const electronBinary = createRequire(path.join(desktop, 'package.json'))('electron');
const coreBin = process.env.YAQMC_CORE_BIN ?? path.join(desktop, 'resources/core/yaqmc-core');
const meta = JSON.parse(readFileSync(path.join(root, 'build/dev.motion.yaqmc/manifest.json'), 'utf8'));
const ID = meta.id;
const pkg = path.join(root, 'dist', `${ID}-${meta.version}.yaqmc-plugin`);
const VAR = (field) => `--yaqmc-setting-${ID.replace(/[^a-z0-9-]+/gi, '-')}--${field}`;

mkdirSync(out, { recursive: true });
const box = qa.createQaSandbox({ purpose: 'motion-host-check' });
const report = { host: {}, checks: [], states: {} };
const check = (name, ok, detail) => {
  report.checks.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`);
};

async function launch() {
  const env = qa.qaElectronEnv({ ...process.env }, box, {
    YAQMC_ELECTRON_E2E: '1',
    YAQMC_VITE_DEV: '1',
    YAQMC_E2E_NATIVE: '1',
    YAQMC_E2E_CORE: '1',
    YAQMC_CORE_BIN: coreBin,
    ELECTRON_DISABLE_GPU: '1',
  });
  const app = await electron.launch({
    executablePath: electronBinary,
    args: qa.electronQaArgs(box, ['--lang=en-US']),
    cwd: desktop,
    env,
    timeout: 90_000,
  });
  const page = await app.firstWindow();
  await page.waitForSelector('.app-shell', { timeout: 60_000 });
  for (let i = 0; i < 120 && !(await invoke(page, 'plugin_list').then(() => true, () => false)); i += 1)
    await page.waitForTimeout(500);
  await page.setViewportSize({ width: 1280, height: 800 });
  return { app, page };
}

const invoke = (page, method, params) => page.evaluate(([m, p]) => window.yaqmc.invoke(m, p), [method, params]);
const runtime = (page, fn, ...args) =>
  page.evaluate(async ([name, a]) => (await import('/src/application/plugin-runtime.ts'))[name](...a), [fn, args]);
const settle = (page, ms = 600) => page.waitForTimeout(ms);
const shot = (page, name) => page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 80 });
const settings = (page) => invoke(page, 'plugin_settings_get', { id: ID });

/** Computed animation of the first element matching `selector` (optionally inside a lyrics/page scope). */
const anim = (page, selector) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    return {
      name: cs.animationName,
      duration: cs.animationDuration,
      direction: cs.animationDirection,
      slide: cs.getPropertyValue('--m-slide').trim(),
      running: el.getAnimations().map((a) => `${a.animationName}:${a.playState}`),
    };
  }, selector);
const hooks = (page) =>
  page.evaluate((id) => ({
    page: document.documentElement.dataset.yaqmcPage,
    nav: document.documentElement.dataset.yaqmcNav,
    lyrics: document.documentElement.dataset.yaqmcLyrics !== undefined,
    styleNodes: document.querySelectorAll(`style[data-yaqmc-plugin-style="${id}"]`).length,
  }), ID);
const rootVar = (page, field) =>
  page.evaluate((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(), VAR(field));

async function go(page, label) {
  await page.locator(`.sidebar__item[aria-label="${label}"]`).first().click();
  await page.waitForTimeout(60);
}

async function openDetails(page, name) {
  await go(page, 'Plugins');
  await settle(page, 800);
  await page.locator('button.plugin-card__name', { hasText: name }).first().click();
  await page.waitForSelector('.plugin-dialog .plugin-settings', { timeout: 10_000 });
  await page.waitForTimeout(80);
}

/** One rule row of the settings form, by its group summary and row label. */
const row = (page, group, label) =>
  page
    .locator('details.plugin-settings__group', { has: page.locator('summary', { hasText: group }) })
    .locator('.plugin-settings__field', { has: page.locator('label', { hasText: new RegExp(`^${label}$`) }) })
    .first();
async function openGroup(page, group) {
  const details = page.locator('details.plugin-settings__group', { has: page.locator('summary', { hasText: group }) });
  if (!(await details.evaluate((node) => node.open))) await details.locator('summary').click();
}

/** Settings → Language, driven through the real Select; `[settingsNav, comboLabel]` are in the current language. */
async function setLanguage(page, [settingsNav, comboLabel], option) {
  await go(page, settingsNav);
  await settle(page, 400);
  await page.getByRole('combobox', { name: comboLabel }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await settle(page, 300);
}

// ── Phase A: real host, real install, real settings UI ───────────────────
let { app, page } = await launch();
try {
  report.host = await page.evaluate(() => ({ userAgent: navigator.userAgent, url: location.href }));
  await settle(page, 4000);
  await go(page, 'Settings');
  const stock = { hooks: await hooks(page), main: await anim(page, 'main[data-yaqmc="page"]') };
  report.states.stock = stock;
  check('host hooks: page, direction and page container are exposed', stock.hooks.page === 'settings' && stock.hooks.nav === 'forward' && stock.main, stock);

  const { permissions } = await invoke(page, 'plugin_inspect_path', { path: pkg });
  const record = await runtime(page, 'installPlugin', pkg, { enable: true, grant: permissions });
  report.installed = { id: record.id, version: record.version, enabled: record.enabled, sha256: record.packageSha256, permissions };
  await settle(page, 2500);
  const enabled = await hooks(page);
  check('install: enabled with only style.register', record.enabled && JSON.stringify(permissions) === '["style.register"]', report.installed);
  check('install: stylesheet + settings variables are in the document', enabled.styleNodes === 2, enabled);
  check('install: global default exposed to CSS', (await rootVar(page, 'all')) === 'fade' && (await rootVar(page, 'all-ms')) === '220');

  await go(page, 'Home');
  const home = await anim(page, 'main[data-yaqmc="page"]');
  check('navigate: page plays the global Fade in for 220ms', home.name === 'yqm-fade' && home.duration === '0.22s', home);
  await page.locator('button[aria-label="Go back"]').click();
  await page.waitForTimeout(60);
  const back = { hooks: await hooks(page), main: await anim(page, 'main[data-yaqmc="page"]') };
  check('back: direction is back and geometry is mirrored', back.hooks.nav === 'back' && back.main.slide === '-48px 0', back);

  // Settings form through the real UI.
  const removed = await page.evaluateHandle((id) => {
    const log = { removed: 0 };
    new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.removedNodes)
          if (node.nodeType === 1 && node.getAttribute('data-yaqmc-plugin-style') === id) log.removed += 1;
    }).observe(document.head, { childList: true });
    return log;
  }, ID);
  await openDetails(page, 'Motion');
  const dialog = await anim(page, '.plugin-dialog[role="dialog"]');
  check('dialog: plugin details dialog fades in', dialog.name === 'yqm-fade', dialog);
  await shot(page, 'settings-desktop-default');

  const every = row(page, 'Global default', 'Every transition');
  await every.locator('select').selectOption('slide');
  await settle(page, 900);
  const afterSlide = await settings(page);
  check('settings: a change is saved and applied immediately', afterSlide.all === 'slide' && (await rootVar(page, 'all')) === 'slide', afterSlide);
  check('settings: a change re-syncs styles in place (no style node removed)', (await removed.evaluate((log) => log.removed)) === 0);

  await openGroup(page, 'By interaction');
  const menus = row(page, 'By interaction', 'Menus');
  const menuSource = (await menus.locator('.plugin-settings__source').textContent()).trim();
  check('source: an inheriting rule names where its value comes from', menuSource === 'Inherited: Slide from Global default › Every transition', menuSource);
  await menus.locator('select').selectOption('scale');
  await settle(page, 600);
  await openGroup(page, 'Page: Lyrics');
  const lyricsMenu = row(page, 'Page: Lyrics', 'Menus');
  const lyricsMenuSource = (await lyricsMenu.locator('.plugin-settings__source').textContent()).trim();
  check('source: page rule inherits the interaction rule before the global one', lyricsMenuSource === 'Inherited: Fade and scale from By interaction › Menus', lyricsMenuSource);

  const close = row(page, 'Page: Lyrics', 'Close lyrics');
  await close.locator('select').selectOption('none');
  await settle(page, 600);
  const closeState = {
    value: (await settings(page))['lyrics-back'],
    source: (await close.locator('.plugin-settings__source').textContent()).trim(),
    reset: await close.getByRole('button', { name: /^Reset .* to inherit$/ }).isEnabled(),
  };
  check('none vs inherit: "None" is stored as an explicit rule with a reset', closeState.value === 'none' && closeState.source.startsWith('Set here') && closeState.reset, closeState);
  await close.getByRole('button', { name: /^Reset .* to inherit$/ }).click();
  await settle(page, 600);
  const resetState = { saved: 'lyrics-back' in (await settings(page)), select: await close.locator('select').inputValue(), css: await rootVar(page, 'lyrics-back') };
  check('reset: the rule returns to inherit (removed, not "none")', !resetState.saved && resetState.select === '' && resetState.css === '', resetState);
  await close.locator('select').selectOption('none');
  await settle(page, 600);

  await row(page, 'Global default', 'Every transition').getByRole('button', { name: /^Replay preview/ }).click();
  await page.waitForTimeout(40);
  const preview = await anim(page, '[data-yaqmc-setting-preview="all"] [data-yaqmc-setting-preview-sample]');
  check('preview: replay plays the effective preset', preview?.name === 'yqm-slide' && preview.running.some((a) => a.endsWith(':running')), preview);
  const lyricsPreview = await anim(page, '[data-yaqmc-setting-preview="lyrics-back"] [data-yaqmc-setting-preview-sample]');
  check('preview: a "None" rule previews nothing', lyricsPreview?.name === 'none', lyricsPreview);

  const layout = await page.evaluate(() =>
    [...document.querySelectorAll('.plugin-settings__field')]
      .filter((node) => node.offsetParent)
      .map((node) => ({ control: Math.round(node.querySelector('.plugin-settings__control').getBoundingClientRect().left), columns: getComputedStyle(node).gridTemplateColumns.split(' ').length, template: getComputedStyle(node).gridTemplateColumns, width: Math.round(node.getBoundingClientRect().width) })),
  );
  const lefts = layout.map((item) => item.control);
  check('desktop: every visible row aligns its control in one column (±1px)', layout.length > 10 && Math.max(...lefts) - Math.min(...lefts) <= 1 && layout.every((item) => item.columns === 3), { rows: layout.length, lefts: [...new Set(lefts)], samples: [...new Map(layout.map((item) => [item.control, item])).values()] });
  await shot(page, 'settings-desktop-rules');
  await page.setViewportSize({ width: 390, height: 844 });
  await settle(page, 500);
  const mobile = await page.evaluate(() =>
    [...document.querySelectorAll('.plugin-settings__field')]
      .filter((node) => node.offsetParent)
      .map((node) => ({ columns: getComputedStyle(node).gridTemplateColumns.split(' ').length, control: node.querySelector('select, input').getBoundingClientRect().height })),
  );
  check('mobile: rules are one column with 44px controls', mobile.length > 10 && mobile.every((item) => item.columns === 1 && item.control >= 44), mobile.slice(0, 3));
  await shot(page, 'settings-mobile-rules');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.keyboard.press('Escape');
  await settle(page, 400);

  // Settings text follows the app language; the saved rules do not change.
  const savedBefore = JSON.stringify(await settings(page));
  const localized = {};
  for (const [option, ui, nav, group, rowLabel, source] of [
    ['简体中文', ['Settings', 'Application language'], '插件', '按交互类型', '标签页切换', '继承：滑动，来自 全局默认 › 所有过渡'],
    ['繁體中文', ['设置', '应用语言'], '外掛', '依互動類型', '分頁切換', '繼承：滑動，來自 全域預設 › 所有過渡'],
  ]) {
    await setLanguage(page, ui, option);
    await go(page, nav);
    await settle(page, 800);
    await page.locator('button.plugin-card__name', { hasText: 'Motion' }).first().click();
    await page.waitForSelector('.plugin-dialog .plugin-settings', { timeout: 10_000 });
    await openGroup(page, group);
    const target = row(page, group, rowLabel);
    localized[option] = {
      source: (await target.locator('.plugin-settings__source').textContent()).trim(),
      options: await target.locator('select option').allTextContents(),
    };
    if (option === '简体中文') await shot(page, 'settings-zh-CN');
    await page.keyboard.press('Escape');
    await settle(page, 300);
    check(`i18n: ${option} labels, presets and source line`, localized[option].source === source && localized[option].options.includes(option === '简体中文' ? '柔和弹簧' : '柔和彈簧'), localized[option]);
  }
  await setLanguage(page, ['設定', '應用語言'], 'English');
  check('i18n: switching languages never rewrites saved rules', JSON.stringify(await settings(page)) === savedBefore);

  // Interactions on real host surfaces.
  await go(page, 'Settings');
  await settle(page, 500);
  const toggles = page.locator('main [role="switch"]');
  if (await toggles.count()) {
    const toggle = toggles.first();
    await toggle.click();
    await page.waitForTimeout(30);
    const first = await toggle.evaluate((el) => getComputedStyle(el).animationName);
    await toggle.click();
    await page.waitForTimeout(30);
    const second = await toggle.evaluate((el) => getComputedStyle(el).animationName);
    check('toggle: switching either way replays the toggle animation', /^yqm-slide(-b)?$/.test(first) && /^yqm-slide(-b)?$/.test(second) && first !== second, [first, second]);
  } else check('toggle: a switch exists on Settings', false);
  const trigger = page.locator('main .ui-select__trigger').first();
  if (await trigger.count()) {
    await trigger.click();
    await page.waitForTimeout(40);
    const listbox = await anim(page, '[role="listbox"]');
    // Host behavior kept: focus stays on the trigger (aria-activedescendant) or moves into the list.
    const focusInside = await page.evaluate(() => !!document.activeElement?.closest('[role="listbox"], .ui-select__trigger, [aria-haspopup="listbox"]'));
    check('menu: dropdown uses the interaction rule (scale) and keeps focus', listbox?.name === 'yqm-scale' && focusInside, { listbox, focusInside });
    await shot(page, 'menu-select-open');
    await page.keyboard.press('Escape');
  }
  const pressTarget = page.locator('.sidebar__item[aria-label="Home"]');
  const box = await pressTarget.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(30);
  const pressed = await anim(page, '.sidebar__item[aria-label="Home"]');
  await page.mouse.up();
  check('press: holding a button plays press feedback', pressed.name === 'yqm-slide', pressed);
  await go(page, 'Plugins');
  await settle(page, 500);
  const tabs = page.locator('main [role="tab"]');
  if ((await tabs.count()) > 1) {
    await tabs.nth(1).click();
    await page.waitForTimeout(40);
    const panel = await anim(page, 'main [role="tabpanel"] > *');
    check('tab: the newly shown panel content animates', panel?.name === 'yqm-slide', panel);
    await tabs.nth(0).click();
  }

  // Reduced motion wins over every rule.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await go(page, 'Home');
  const reduced = await anim(page, 'main[data-yaqmc="page"]');
  check('reduced motion: no plugin animation runs', !reduced.name.startsWith('yqm-') && reduced.running.every((a) => !a.startsWith('yqm-')), reduced);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // Disable restores the stock behavior; enable brings the rules back with saved values.
  await runtime(page, 'setPluginEnabled', ID, false, []);
  await settle(page, 1500);
  await go(page, 'Settings');
  const off = { hooks: await hooks(page), main: await anim(page, 'main[data-yaqmc="page"]') };
  check('disable: no plugin styles; the stock page animation is back', off.hooks.styleNodes === 0 && off.main.name === stock.main.name && off.main.duration === stock.main.duration, off);
  await runtime(page, 'setPluginEnabled', ID, true, permissions);
  await settle(page, 2000);
  await go(page, 'Home');
  const on = await anim(page, 'main[data-yaqmc="page"]');
  check('re-enable: saved rules apply again', on.name === 'yqm-slide', on);

  // Settings of an existing plugin keep working and keep their values in the same form.
  if (example) {
    const { permissions: exPermissions } = await invoke(page, 'plugin_inspect_path', { path: example });
    const exRecord = await runtime(page, 'installPlugin', example, { enable: false, grant: exPermissions });
    const schema = exRecord.settingsSchema;
    const field = schema.fields.find((item) => item.type === 'text' || item.type === 'select' || item.type === 'boolean');
    await openDetails(page, exRecord.name);
    const plain = await page.locator('.plugin-dialog label.settings-row').count();
    const ruleRows = await page.locator('.plugin-dialog .plugin-settings__field').count();
    let value;
    if (field.type === 'boolean') {
      await page.locator('.plugin-dialog label.settings-row', { hasText: field.label ?? field.id }).locator('input').click();
      value = (await invoke(page, 'plugin_settings_get', { id: exRecord.id }))[field.id];
    } else if (field.type === 'select') {
      const option = field.options.map((item) => (typeof item === 'string' ? item : item.value)).at(-1);
      await page.locator('.plugin-dialog label.settings-row', { hasText: field.label ?? field.id }).locator('select').selectOption(option);
      await settle(page, 400);
      value = (await invoke(page, 'plugin_settings_get', { id: exRecord.id }))[field.id];
    } else {
      const input = page.locator('.plugin-dialog label.settings-row', { hasText: field.label ?? field.id }).locator('input');
      await input.fill('motion-check');
      await input.blur();
      await settle(page, 400);
      value = (await invoke(page, 'plugin_settings_get', { id: exRecord.id }))[field.id];
    }
    report.example = { id: exRecord.id, field: field.id, value, plain, ruleRows };
    check('existing plugin: settings render in the classic layout and save', plain >= schema.fields.length && ruleRows === 0 && value !== undefined, report.example);
    await shot(page, 'existing-plugin-settings');
    await page.keyboard.press('Escape');
  }
} finally {
  await app.close();
}

// ── Restart: saved values persist ────────────────────────────────────────
({ app, page } = await launch());
try {
  await settle(page, 4000);
  const saved = await settings(page);
  report.states.restart = { saved, css: { all: await rootVar(page, 'all'), menu: await rootVar(page, 'i-menu'), close: await rootVar(page, 'lyrics-back') } };
  check('restart: rules persist and apply without opening settings', saved.all === 'slide' && report.states.restart.css.all === 'slide' && report.states.restart.css.menu === 'scale' && report.states.restart.css.close === 'none', report.states.restart);
  if (report.example) {
    const exSaved = await invoke(page, 'plugin_settings_get', { id: report.example.id });
    check('restart: the existing plugin kept its saved value', JSON.stringify(exSaved[report.example.field]) === JSON.stringify(report.example.value), exSaved);
  }
  await go(page, 'Settings');
  const cold = await anim(page, 'main[data-yaqmc="page"]');
  check('restart: navigation uses the saved global Slide', cold.name === 'yqm-slide', cold);
} finally {
  await app.close();
}

// ── Phase B: content surfaces (lyrics, track lists, queue) ───────────────
// Core's QQ Music client cannot reach its catalog on this machine, so content screens use the host's
// offline fake catalog (no plugin host there). The packaged stylesheet and the settings variables are
// inserted exactly as applyStyleSheets does, using the host's own pluginSettingVariables().
({ app, page } = await launch());
try {
  await page.goto('http://127.0.0.1:1420/?provider=fake');
  await page.waitForSelector('.app-shell[data-provider-id="fake"]', { timeout: 60_000 });
  const css = readFileSync(path.join(root, 'build', ID, 'styles/motion.css'), 'utf8');
  await page.evaluate(async ([id, sheet]) => {
    const rt = await import('/src/application/plugin-runtime.ts');
    window.__motionSet = (values) => {
      let node = document.querySelector('style[data-qa-settings]');
      if (!node) {
        node = document.createElement('style');
        node.dataset.qaSettings = '';
        node.setAttribute('data-yaqmc-plugin-style', id);
        document.head.append(node);
      }
      const vars = Object.entries(rt.pluginSettingVariables(id, values)).map(([k, v]) => `${k}: ${v};`);
      node.textContent = `@layer yaqmc-plugin-style.dev-motion-yaqmc { :root { ${vars.join(' ')} } }`;
    };
    const node = document.createElement('style');
    node.setAttribute('data-yaqmc-plugin-style', id);
    node.textContent = `@layer yaqmc-plugin-style.dev-motion-yaqmc {\n${sheet}\n}`;
    document.head.append(node);
  }, [ID, css]);
  const setRules = (values) => page.evaluate((v) => window.__motionSet(v), values);
  const player = () =>
    page.evaluate(async () => {
      const { usePlayerStore } = await import('/src/application/player-store.ts');
      const { useLyricsStageStore } = await import('/src/application/lyrics-stage-machine.ts');
      const state = usePlayerStore.getState();
      return { positionMs: state.positionMs, isPlaying: state.isPlaying, lyricsOpen: state.lyricsOpen, stage: useLyricsStageStore.getState().stage };
    });

  // The example from the request: lyrics close off, its menus still fade in.
  await setRules({ all: 'fade', 'all-ms': 220, 'lyrics-back': 'none' });
  await page.locator('main').getByText('Sun Room', { exact: true }).first().click().catch(() => undefined);
  await page.waitForSelector('.detail-hero', { timeout: 10_000 }).catch(() => undefined);
  await page.waitForTimeout(40);
  const rowsAnim = await anim(page, '[role="rowgroup"] > [role="row"]');
  check('list: track rows animate in with the list rule', rowsAnim?.name === 'yqm-fade', rowsAnim);
  await page.locator('.detail-hero__actions .button').first().click();
  await settle(page, 2500);
  await page.locator('button[aria-label="Show queue"]').first().click();
  await page.waitForTimeout(40);
  const queue = await anim(page, '[data-yaqmc="queue"]');
  check('drawer: queue panel uses the drawer rule', queue?.name === 'yqm-fade', queue);
  const queueRow = await anim(page, '[data-yaqmc="queue"] [role="list"] > [role="listitem"]');
  check('list: queue rows animate with the list rule', queueRow?.name === 'yqm-fade', queueRow);
  await shot(page, 'fake-queue-drawer');
  await page.locator('button[aria-label="Show queue"]').first().click();
  await settle(page, 400);

  const before = await player();
  await page.locator('button[aria-label="Open lyrics page"]').first().click();
  await page.waitForSelector('[data-yaqmc="lyrics-stage"][data-stage-armed]', { timeout: 5000 }).catch(() => undefined);
  const opening = await anim(page, '[data-yaqmc="lyrics-stage"]');
  await page.waitForFunction(() => document.querySelector('[data-yaqmc="lyrics-stage"]')?.dataset.stage === 'open', null, { timeout: 5000 }).catch(() => undefined);
  check('lyrics open: the sheet plays the inherited Fade in', opening?.name === 'yqm-fade' && opening.direction === 'normal', opening);
  await shot(page, 'fake-lyrics-open');
  const more = page.locator('[data-yaqmc="lyrics-stage"] button[aria-label^="More actions for"]').first();
  if (await more.count()) {
    await more.click();
    await page.waitForTimeout(40);
    const menu = await anim(page, '[role="menu"]');
    const focus = await page.evaluate(() => !!document.activeElement?.closest('[role="menu"]'));
    check('lyrics menu: still fades in while the close rule is None, focus moves into it', menu?.name === 'yqm-fade' && focus, { menu, focus });
    await shot(page, 'fake-lyrics-menu');
    await page.keyboard.press('Escape');
    await settle(page, 300);
  } else check('lyrics menu: the lyrics page has a menu button', false);
  const mid = await player();
  const closeLyrics = async () => {
    // Lyrics controls auto-hide; a pointer move over the stage reveals them, as for a user.
    await page.mouse.move(640, 300);
    await page.mouse.move(650, 320);
    await page.locator('[data-yaqmc="lyrics-stage"] button[aria-label="Collapse lyrics page"]').first().click({ timeout: 5000 });
  };
  const closeStarted = Date.now();
  await closeLyrics();
  await page.waitForFunction(() => !document.querySelector('[data-yaqmc="lyrics-stage"]'), null, { timeout: 5000 });
  const closeMs = Date.now() - closeStarted;
  const after = await player();
  check('lyrics close: "None" closes at once (no 500ms host slide)', closeMs < 200, { closeMs });
  check('playback: position keeps advancing across the lyrics transitions', after.isPlaying === before.isPlaying && after.positionMs >= mid.positionMs && mid.positionMs >= before.positionMs, { before, mid, after });

  await setRules({ all: 'fade', 'all-ms': 220 });
  await page.locator('button[aria-label="Open lyrics page"]').first().click();
  await page.waitForFunction(() => document.querySelector('[data-yaqmc="lyrics-stage"]')?.dataset.stage === 'open', null, { timeout: 5000 });
  await closeLyrics();
  await page.waitForTimeout(40);
  const exiting = await anim(page, '[data-yaqmc="lyrics-stage"]');
  check('lyrics close: inheriting Back plays the open transition reversed', exiting?.name === 'yqm-fade' && exiting.direction === 'reverse', exiting);
  await page.waitForFunction(() => !document.querySelector('[data-yaqmc="lyrics-stage"]'), null, { timeout: 5000 });
} finally {
  await app.close();
}

writeFileSync(path.join(out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
const failed = report.checks.filter((c) => !c.ok);
console.log(`\n${report.checks.length - failed.length}/${report.checks.length} checks passed; evidence in ${out}`);
process.exitCode = failed.length ? 1 : 0;
