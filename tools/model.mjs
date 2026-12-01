// The one rule table behind both the settings schema and the generated CSS, so the inheritance the
// settings form shows is exactly the fallback chain the styles resolve.
//
// Priority (first set value wins): page × interaction → page → interaction → global.
// "Back / close" additionally inherits "Open / navigate" at the same level, so by default it plays the
// forward transition mirrored (pages) or reversed (the lyrics sheet).

export const PLUGIN_ID = 'dev.motion.yaqmc';
/** Host namespace: `--yaqmc-setting-<cssIdent(pluginId)>--<field>` (src/application/plugin-runtime.ts). */
export const SETTING_PREFIX = `--yaqmc-setting-${PLUGIN_ID.replace(/[^a-z0-9-]+/gi, '-')}--`;
export const DEFAULT_PRESET = 'fade';
export const DEFAULT_MS = 220;
export const MAX_MS = 2000;

export const PRESETS = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade in' },
  { value: 'slide', label: 'Slide' },
  { value: 'rise', label: 'Rise' },
  { value: 'scale', label: 'Fade and scale' },
  { value: 'zoom', label: 'Zoom settle' },
  { value: 'spring', label: 'Soft spring' },
];

/** zh-CN / zh-TW for every English phrase the settings use; `{}` marks where a translated part goes. */
const ZH = {
  None: ['无', '無'],
  'Fade in': ['淡入', '淡入'],
  Slide: ['滑动', '滑動'],
  Rise: ['上浮', '上浮'],
  'Fade and scale': ['淡入缩放', '淡入縮放'],
  'Zoom settle': ['缩放回落', '縮放回落'],
  'Soft spring': ['柔和弹簧', '柔和彈簧'],
  'Open / navigate': ['打开 / 导航', '打開 / 導覽'],
  'Back / close': ['返回 / 关闭', '返回 / 關閉'],
  'Tab switch': ['标签页切换', '分頁切換'],
  Menus: ['菜单', '選單'],
  Dialogs: ['对话框', '對話框'],
  Drawers: ['抽屉', '抽屜'],
  'List changes': ['列表变化', '清單變化'],
  'Button press': ['按钮按下', '按鈕按下'],
  'Switches and toggles': ['开关与切换', '開關與切換'],
  Home: ['首页', '首頁'],
  Explore: ['发现', '發現'],
  Search: ['搜索', '搜尋'],
  Library: ['音乐库', '音樂庫'],
  'Song, album, artist and playlist': ['歌曲、专辑、歌手和歌单', '歌曲、專輯、歌手和歌單'],
  Settings: ['设置', '設定'],
  'Plugins and plugin pages': ['插件和插件页面', '外掛和外掛頁面'],
  Statistics: ['统计', '統計'],
  Lyrics: ['歌词', '歌詞'],
  'Every transition': ['所有过渡', '所有過渡'],
  'Whole page': ['整个页面', '整個頁面'],
  'Open lyrics': ['打开歌词', '打開歌詞'],
  'Close lyrics': ['关闭歌词', '關閉歌詞'],
  'Global default': ['全局默认', '全域預設'],
  'By interaction': ['按交互类型', '依互動類型'],
  'Page: {}': ['页面：{}', '頁面：{}'],
  '{} · duration (ms)': ['{} · 时长（毫秒）', '{} · 時長（毫秒）'],
  'Applies wherever no page or interaction rule is set. Reduced motion turns every transition off.': [
    '未设置页面或交互规则时使用。开启“减少动态效果”时关闭所有过渡。',
    '未設定頁面或互動規則時使用。開啟「減少動態效果」時關閉所有過渡。',
  ],
  'Inherit uses the global default. Back / close inherits Open / navigate and plays it reversed.': [
    '“继承”使用全局默认。“返回 / 关闭”继承“打开 / 导航”并反向播放。',
    '「繼承」使用全域預設。「返回 / 關閉」繼承「打開 / 導覽」並反向播放。',
  ],
  'The first row applies to everything on this page; the rows below override single interactions.': [
    '第一行作用于本页的所有过渡；下面各行覆盖单个交互。',
    '第一列套用於本頁的所有過渡；下方各列覆寫單一互動。',
  ],
};
export const LOCALES = ['zh-CN', 'zh-TW'];

const SPRING = 'linear(0, 0.13 6%, 0.46 15%, 0.83 27%, 1.03 40%, 1.06 48%, 1.035 58%, 1.004 74%, 1)';
const EASE_IN = 'cubic-bezier(0.2, 0, 0, 1)';

/**
 * Geometry each preset reads on the animated element: [slide, rise, scale, zoom, spring scale,
 * spring shift, start opacity]. `back` mirrors `navigate`.
 */
const GEOMETRY = {
  navigate: ['48px 0', '0 20px', 0.96, 1.04, 0.92, '0 12px', 0],
  back: ['-48px 0', '0 -20px', 1.04, 0.96, 1.06, '0 -12px', 0],
  sheet: ['0 100%', '0 64px', 0.92, 1.06, 0.9, '0 48px', 0],
  tab: ['24px 0', '0 10px', 0.98, 1.02, 0.96, '0 6px', 0],
  menu: ['12px 0', '0 -8px', 0.94, 1.04, 0.9, '0 -6px', 0],
  dialog: ['32px 0', '0 20px', 0.94, 1.05, 0.9, '0 14px', 0],
  drawer: ['64px 0', '0 32px', 0.96, 1.03, 0.94, '24px 0', 0],
  list: ['16px 0', '0 8px', 0.98, 1.02, 0.96, '0 6px', 0],
  press: ['2px 0', '0 2px', 0.92, 1.06, 0.88, '0 0', 0.6],
  toggle: ['4px 0', '0 3px', 0.8, 1.15, 0.75, '0 0', 0.5],
};

/** Interactions, the stable host hooks they animate, and their geometry. */
export const INTERACTIONS = [
  { id: 'navigate', label: 'Open / navigate', geometry: 'navigate' },
  { id: 'back', label: 'Back / close', geometry: 'back', inherits: 'navigate' },
  { id: 'tab', label: 'Tab switch', geometry: 'tab', selector: '[role="tabpanel"] > *' },
  { id: 'menu', label: 'Menus', geometry: 'menu', selector: ':is([role="menu"], [role="listbox"])' },
  {
    id: 'dialog',
    label: 'Dialogs',
    geometry: 'dialog',
    selector: ':is([role="dialog"], [role="alertdialog"], dialog[open])',
  },
  { id: 'drawer', label: 'Drawers', geometry: 'drawer', selector: '[data-yaqmc="queue"]' },
  {
    id: 'list',
    label: 'List changes',
    geometry: 'list',
    selector: ':is([role="rowgroup"] > [role="row"], [role="list"] > [role="listitem"], :is(ul, ol):not([role]) > li)',
  },
  {
    id: 'press',
    label: 'Button press',
    geometry: 'press',
    selector: ':is(button, [role="button"], summary):not(:disabled, [aria-disabled="true"]):active',
  },
  {
    id: 'toggle',
    label: 'Switches and toggles',
    geometry: 'toggle',
    on: ':is([role="switch"][aria-checked="true"], input:is([type="checkbox"], [type="radio"]):checked, [aria-pressed="true"])',
    off: ':is([role="switch"][aria-checked="false"], input:is([type="checkbox"], [type="radio"]):not(:checked), [aria-pressed="false"])',
  },
];

/** Page rules. `routes` are host `route.page` values (html[data-yaqmc-page]); lyrics is the sheet. */
export const PAGES = [
  { id: 'home', label: 'Home', routes: ['home'] },
  { id: 'explore', label: 'Explore', routes: ['explore'] },
  { id: 'search', label: 'Search', routes: ['search'] },
  {
    id: 'library',
    label: 'Library',
    routes: ['library', 'favorites', 'account-playlists', 'account-playlist', 'account-recent', 'media-library'],
  },
  { id: 'detail', label: 'Song, album, artist and playlist', routes: ['song', 'album', 'artist', 'playlist', 'mv', 'area'] },
  { id: 'settings', label: 'Settings', routes: ['settings'] },
  { id: 'plugins', label: 'Plugins and plugin pages', routes: ['plugins', 'plugin-page'] },
  { id: 'statistics', label: 'Statistics', routes: ['statistics'] },
  { id: 'lyrics', label: 'Lyrics', lyrics: true },
];

const interaction = (id) => INTERACTIONS.find((item) => item.id === id);
const preset = (ms) => (ms ? '-ms' : '');

/** Preset field ids, most specific first, deciding (page, interaction); `page`/`int` may be null. */
export function chain(page, int) {
  const back = int && interaction(int).inherits;
  return [
    ...(page && int ? [`${page}-${int}`, ...(back ? [`${page}-${back}`] : [])] : []),
    ...(page ? [`p-${page}`] : []),
    ...(int ? [`i-${int}`, ...(back ? [`i-${back}`] : [])] : []),
    'all',
  ];
}

/** `var(--a, var(--b, …, default))` for a chain of field ids. */
export function cssChain(ids, ms) {
  const fallback = ms ? DEFAULT_MS : DEFAULT_PRESET;
  return ids.reduceRight((inner, id) => `var(${SETTING_PREFIX}${id}${preset(ms)}, ${inner})`, String(fallback));
}

export function settingsSchema() {
  const i18n = Object.fromEntries(LOCALES.map((locale) => [locale, {}]));
  /** English text built by `compose(word)`, recorded with its translations (host keys i18n by the English). */
  const say = (compose) => {
    const [en, ...translated] = [-1, ...LOCALES.keys()].map((i) =>
      compose((phrase) => (i < 0 ? phrase : ZH[phrase][i])),
    );
    LOCALES.forEach((locale, i) => (i18n[locale][en] = translated[i]));
    return en;
  };
  const fill = (template, part) => (word) => word(template).replace('{}', word(part));
  for (const option of PRESETS) say((word) => word(option.label));
  const groups = [
    {
      id: 'global',
      label: say((word) => word('Global default')),
      description: say((word) =>
        word('Applies wherever no page or interaction rule is set. Reduced motion turns every transition off.'),
      ),
    },
    {
      id: 'interactions',
      label: say((word) => word('By interaction')),
      description: say((word) =>
        word('Inherit uses the global default. Back / close inherits Open / navigate and plays it reversed.'),
      ),
    },
    ...PAGES.map((page) => ({
      id: `page-${page.id}`,
      label: say(fill('Page: {}', page.label)),
      description: say((word) =>
        word('The first row applies to everything on this page; the rows below override single interactions.'),
      ),
      collapsed: true,
    })),
  ];
  const fields = [];
  const rule = (id, label, group, inherits, extra = {}) => {
    fields.push({
      id,
      type: 'select',
      label: say((word) => word(label)),
      group,
      options: PRESETS,
      preview: true,
      ...(inherits.length ? { inherits } : { default: DEFAULT_PRESET }),
      ...extra,
    });
    fields.push({
      id: `${id}-ms`,
      type: 'number',
      label: say(fill('{} · duration (ms)', label)),
      group,
      min: 0,
      max: MAX_MS,
      step: 10,
      ...(inherits.length ? { inherits: inherits.map((item) => `${item}-ms`) } : { default: DEFAULT_MS }),
    });
  };
  rule('all', 'Every transition', 'global', []);
  for (const int of INTERACTIONS) rule(`i-${int.id}`, int.label, 'interactions', chain(null, int.id).slice(1));
  for (const page of PAGES) {
    rule(`p-${page.id}`, 'Whole page', `page-${page.id}`, chain(page.id, null).slice(1));
    for (const int of INTERACTIONS) {
      const label = page.lyrics && int.id === 'navigate' ? 'Open lyrics' : page.lyrics && int.id === 'back' ? 'Close lyrics' : int.label;
      rule(`${page.id}-${int.id}`, label, `page-${page.id}`, chain(page.id, int.id).slice(1));
    }
  }
  return { cssVariables: true, groups, fields, i18n };
}

const declarations = (page) =>
  INTERACTIONS.map(
    (int) =>
      `  --m-${int.id}: ${cssChain(chain(page, int.id), false)};\n` +
      `  --m-${int.id}-ms: ${cssChain(chain(page, int.id), true)};`,
  ).join('\n');

const pageDeclarations = (page, nav) =>
  `  --m-page: ${cssChain(chain(page, nav), false)};\n  --m-page-ms: ${cssChain(chain(page, nav), true)};`;

const geometry = (name) => {
  const [slide, rise, scale, zoom, springScale, springShift, opacity] = GEOMETRY[name];
  return (
    `--m-slide: ${slide}; --m-rise: ${rise}; --m-scale: ${scale}; --m-zoom: ${zoom}; ` +
    `--m-spring-scale: ${springScale}; --m-spring-shift: ${springShift}; --m-from-opacity: ${opacity};`
  );
};

function keyframes() {
  const body = {
    fade: '',
    slide: 'translate: var(--m-slide);',
    rise: 'translate: var(--m-rise);',
    scale: 'scale: var(--m-scale);',
    zoom: 'scale: var(--m-zoom);',
    spring: 'scale: var(--m-spring-scale); translate: var(--m-spring-shift);',
  };
  return Object.entries(body)
    .flatMap(([name, extra]) =>
      // `-b` twins let a toggle restart its animation when it switches back.
      [name, `${name}-b`].map((key) => `@keyframes yqm-${key} {\n  from { opacity: var(--m-from-opacity, 0); ${extra} }\n}`),
    )
    .join('\n');
}

/** Style-query rules choosing keyframes for `selector` from the custom property `variable`. */
function presetRules(variable, selector, { twin = false, reverse = false } = {}) {
  return PRESETS.map(({ value }) => {
    const body =
      value === 'none'
        ? 'animation-name: none; animation-duration: 0s;'
        : `animation-name: yqm-${value}${twin ? '-b' : ''}; animation-timing-function: ${value === 'spring' ? SPRING : EASE_IN};` +
          (reverse ? ' animation-direction: reverse;' : '');
    return `  @container style(${variable}: ${value}) {\n    ${selector} { ${body} }\n  }`;
  }).join('\n');
}

const timing = (selector, variable, geometryName, extra = '') =>
  `  ${selector} { animation-duration: calc(var(${variable}-ms) * 1ms); animation-delay: 0s; animation-fill-mode: both; animation-iteration-count: 1; ${geometry(geometryName)}${extra} }`;

export function stylesheet() {
  const out = [];
  out.push(`/* Generated by tools/build.mjs from tools/model.mjs: edit those, not this file. */`);
  out.push(`/* Global and interaction rules apply on any route, including ones this plugin does not know. */`);
  out.push(`:root {\n${declarations(null)}\n${pageDeclarations(null, 'navigate')}\n}`);
  out.push(`:root[data-yaqmc-nav="back"] {\n${pageDeclarations(null, 'back')}\n}`);
  for (const page of PAGES.filter((item) => !item.lyrics)) {
    const roots = page.routes.map((route) => `:root[data-yaqmc-page="${route}"]`);
    // Re-declared on the page container so its content keeps the page's rules under the lyrics sheet.
    out.push(`${[...roots, ...roots.map((root) => `${root} [data-yaqmc="page"]`)].join(',\n')} {\n${declarations(page.id)}\n}`);
    out.push(`${roots.join(',\n')} {\n${pageDeclarations(page.id, 'navigate')}\n}`);
    out.push(`${roots.map((root) => `${root}[data-yaqmc-nav="back"]`).join(',\n')} {\n${pageDeclarations(page.id, 'back')}\n}`);
  }
  // Lyrics rules cover the sheet and whatever opens over it (portaled menus and dialogs live in <body>).
  out.push(`:root[data-yaqmc-lyrics] body,\n[data-yaqmc="lyrics-stage"] {\n${declarations('lyrics')}\n}`);

  // Settings previews: each field's own chain with the form's current values (inline on the wrapper).
  const previews = [];
  const previewRule = (field, ids, geometryName, reverse) =>
    previews.push(
      `[data-yaqmc-setting-preview="${field}"] { --m-preview: ${cssChain(ids, false)}; --m-preview-ms: ${cssChain(ids, true)}; ` +
        `--m-preview-direction: ${reverse ? 'reverse' : 'normal'}; ${geometry(geometryName)} }`,
    );
  previewRule('all', chain(null, null), 'navigate', false);
  for (const int of INTERACTIONS) previewRule(`i-${int.id}`, chain(null, int.id), int.geometry, false);
  for (const page of PAGES) {
    previewRule(`p-${page.id}`, chain(page.id, null), page.lyrics ? 'sheet' : 'navigate', false);
    for (const int of INTERACTIONS) {
      const sheet = page.lyrics && (int.id === 'navigate' || int.id === 'back');
      previewRule(`${page.id}-${int.id}`, chain(page.id, int.id), sheet ? 'sheet' : int.geometry, sheet && int.id === 'back');
    }
  }
  out.push(previews.join('\n'));

  out.push(keyframes());
  const motion = [];
  // Pages: the route container remounts per route, so its animation plays once per navigation.
  motion.push(timing('[data-yaqmc="page"]', '--m-page', 'navigate'));
  motion.push(timing(':root[data-yaqmc-nav="back"] [data-yaqmc="page"]', '--m-page', 'back'));
  motion.push(presetRules('--m-page', '[data-yaqmc="page"]'));
  // Lyrics sheet: host waits for whatever animation runs here (0s = immediate).
  motion.push(
    `  [data-yaqmc="lyrics-stage"]:is([data-stage="entering"], [data-stage="exiting"]) { transform: none; ${geometry('sheet')} animation-delay: 0s; animation-fill-mode: both; }`,
  );
  motion.push(`  [data-yaqmc="lyrics-stage"][data-stage="entering"]:not([data-stage-armed]) { opacity: 0; animation: none; }`);
  motion.push(`  [data-yaqmc="lyrics-stage"][data-stage="entering"][data-stage-armed] { animation-duration: calc(var(--m-navigate-ms) * 1ms); }`);
  motion.push(`  [data-yaqmc="lyrics-stage"][data-stage="exiting"] { animation-duration: calc(var(--m-back-ms) * 1ms); }`);
  motion.push(presetRules('--m-navigate', '[data-yaqmc="lyrics-stage"][data-stage="entering"][data-stage-armed]'));
  motion.push(presetRules('--m-back', '[data-yaqmc="lyrics-stage"][data-stage="exiting"]', { reverse: true }));
  for (const int of INTERACTIONS.filter((item) => item.selector)) {
    motion.push(timing(int.selector, `--m-${int.id}`, int.geometry, int.id === 'menu' ? ' transform-origin: top center;' : ''));
    motion.push(presetRules(`--m-${int.id}`, int.selector));
  }
  const toggle = interaction('toggle');
  motion.push(timing(`:is(${toggle.on}, ${toggle.off})`, '--m-toggle', 'toggle'));
  motion.push(presetRules('--m-toggle', toggle.on));
  motion.push(presetRules('--m-toggle', toggle.off, { twin: true }));
  // Previews replay whenever the host remounts the sample (Replay button or a changed value).
  motion.push(
    `  [data-yaqmc-setting-preview-sample] { animation-duration: calc(var(--m-preview-ms) * 1ms); animation-fill-mode: both; animation-direction: var(--m-preview-direction); }`,
  );
  motion.push(presetRules('--m-preview', '[data-yaqmc-setting-preview-sample]'));
  out.push(`@media (prefers-reduced-motion: no-preference) {\n${motion.join('\n')}\n}`);
  return `${out.join('\n\n')}\n`;
}
