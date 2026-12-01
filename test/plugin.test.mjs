import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build, importantize } from '../tools/build.mjs';
import { INTERACTIONS, PAGES, SETTING_PREFIX, chain, cssChain, settingsSchema, stylesheet } from '../tools/model.mjs';

const schema = settingsSchema();
const byId = new Map(schema.fields.map((field) => [field.id, field]));

/** The settings form's rule (host PluginSettingsForm.resolveSetting): own value, inherit chain, default. */
function formValue(id, values) {
  const field = byId.get(id);
  const ids = [id, ...(field.inherits ?? [])];
  const set = ids.find((candidate) => values[candidate] !== undefined);
  return set ? values[set] : byId.get(ids.find((candidate) => byId.get(candidate).default !== undefined)).default;
}

/** Evaluates a `var(--x, fallback)` chain the way CSS does for the host's setting variables. */
function cssValue(expression, values) {
  const match = /^var\(([^,]+), (.*)\)$/.exec(expression);
  if (!match) return /^\d+$/.test(expression) ? Number(expression) : expression;
  const name = match[1].slice(SETTING_PREFIX.length);
  return values[name] !== undefined ? values[name] : cssValue(match[2], values);
}

test('schema stays inside host limits and every rule inherits along the priority order', () => {
  assert.ok(schema.fields.length <= 256, `${schema.fields.length} fields`);
  assert.equal(schema.fields.length, 2 * (1 + INTERACTIONS.length + PAGES.length * (1 + INTERACTIONS.length)));
  for (const field of schema.fields) {
    assert.match(field.id, /^[A-Za-z0-9_-]{1,40}$/);
    assert.ok(schema.groups.some((group) => group.id === field.group), field.id);
    for (const parent of field.inherits ?? []) assert.ok(byId.has(parent), `${field.id} -> ${parent}`);
    assert.equal(field.id === 'all' || field.id === 'all-ms', field.inherits === undefined, field.id);
  }
  assert.deepEqual(byId.get('lyrics-back').inherits, ['lyrics-navigate', 'p-lyrics', 'i-back', 'i-navigate', 'all']);
  assert.deepEqual(byId.get('home-menu-ms').inherits, ['p-home-ms', 'i-menu-ms', 'all-ms']);
  assert.ok(byId.get('lyrics-menu').options.some((option) => option.value === 'none'));
});

test('CSS fallback chains resolve exactly like the settings form shows', () => {
  const css = stylesheet();
  const samples = [
    {},
    { all: 'slide', 'all-ms': 300 },
    { 'i-menu': 'scale', 'p-lyrics': 'rise', 'lyrics-back': 'none' },
    { 'i-back': 'none', 'lyrics-navigate': 'spring', 'p-home-ms': 90 },
    { 'i-navigate': 'zoom', 'detail-back': 'fade', 'i-list-ms': 0 },
  ];
  for (const page of [null, ...PAGES.map((item) => item.id)]) {
    for (const int of INTERACTIONS) {
      for (const ms of [false, true]) {
        const expression = cssChain(chain(page, int.id), ms);
        assert.ok(css.includes(`--m-${int.id}${ms ? '-ms' : ''}: ${expression};`), `${page}/${int.id}`);
        const field = `${page ? `${page}-${int.id}` : `i-${int.id}`}${ms ? '-ms' : ''}`;
        for (const values of samples) assert.equal(cssValue(expression, values), formValue(field, values), field);
      }
    }
  }
});

test('lyrics close can be off while its menus keep fading in', () => {
  const values = { all: 'fade', 'lyrics-back': 'none' };
  assert.equal(cssValue(cssChain(chain('lyrics', 'back'), false), values), 'none');
  assert.equal(cssValue(cssChain(chain('lyrics', 'navigate'), false), values), 'fade');
  assert.equal(cssValue(cssChain(chain('lyrics', 'menu'), false), values), 'fade');
  // "none" also zeroes the duration, so the host settles the lyrics sheet at once.
  assert.match(stylesheet(), /@container style\(--m-back: none\) \{\n\s+\[data-yaqmc="lyrics-stage"\]\[data-stage="exiting"\] \{ animation-name: none; animation-duration: 0s; \}/);
});

test('every animation is gated on reduced motion and the package stays inside host rules', async () => {
  const css = stylesheet();
  const gate = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  assert.ok(gate > 0);
  for (const property of ['animation-name', 'animation-duration']) {
    assert.ok(!css.slice(0, gate).includes(`${property}:`), `${property} outside the reduced-motion gate`);
  }
  const { manifest, files } = await build();
  assert.deepEqual(manifest.permissions, ['style.register']);
  assert.deepEqual(manifest.entrypoints, { styles: ['styles/motion.css'] });
  assert.equal(manifest.settingsSchema.cssVariables, true);
  assert.deepEqual(files.map((file) => file.name), ['manifest.json', 'styles/motion.css', 'LICENSE']);
  const packed = files.find((file) => file.name === 'styles/motion.css').bytes.toString();
  assert.ok(!/@import|url\(/i.test(packed));
  assert.ok(!/@keyframes[^{]+\{[^}]*!important/.test(packed), 'keyframes never carry !important');
});

test('importantize promotes declarations but never keyframes', () => {
  const css = importantize(`
    .a { color: red; --x: var(--y, fade) }
    @container style(--x: fade) { .b { animation-name: k } }
    @keyframes k { from { opacity: 0 } }
  `);
  assert.match(css, /--x: var\(--y, fade\) !important;/);
  assert.match(css, /@container style\(--x: fade\)\{\.b\{animation-name: k !important;\}/);
  assert.match(css, /@keyframes k\{from\{opacity: 0;\}/);
});

test('every visible setting text has zh-CN and zh-TW translations keyed by its English', () => {
  const texts = [
    ...schema.groups.flatMap((group) => [group.label, group.description]),
    ...schema.fields.flatMap((field) => [field.label, ...(field.options ?? []).map((option) => option.label)]),
  ];
  for (const locale of ['zh-CN', 'zh-TW']) {
    for (const text of texts) assert.match(schema.i18n[locale][text] ?? '', /\p{Script=Han}/u, `${locale}: ${text}`);
  }
  assert.equal(schema.i18n['zh-TW']['Close lyrics · duration (ms)'], '關閉歌詞 · 時長（毫秒）');
});
