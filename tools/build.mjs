// Builds the installable plugin: build/<id>/ (unpacked, for Developer Mode) and dist/<id>-<version>.yaqmc-plugin.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';
import { PLUGIN_ID, settingsSchema, stylesheet } from './model.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

/**
 * YAQMC wraps plugin CSS in `@layer yaqmc-plugin-style.<id>`, while the app's own CSS is unlayered
 * and its theme tokens are inline on <html>. Only `!important` declarations of a layer beat those,
 * so sources stay clean and every declaration is promoted here (keyframes cannot carry it).
 */
export function importantize(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = []; // true = raw block (@keyframes / @font-face): leave declarations alone
  let out = '';
  let buf = '';
  let depth = 0;
  let quote = '';
  const raw = () => stack.includes(true);
  const flush = () => {
    const text = buf.trim();
    buf = '';
    if (!text) return;
    out += raw() || text.startsWith('@') || /!important$/i.test(text) ? text : `${text} !important`;
    out += ';';
  };
  for (const ch of source) {
    if (quote) {
      buf += ch;
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
    } else if (ch === '(') {
      depth += 1;
      buf += ch;
    } else if (ch === ')') {
      depth -= 1;
      buf += ch;
    } else if (depth > 0) {
      buf += ch;
    } else if (ch === '{') {
      const prelude = buf.trim().replace(/\s+/g, ' ');
      buf = '';
      stack.push(/^@(?:-webkit-)?(?:keyframes|font-face|property)\b/.test(prelude));
      out += `${prelude}{`;
    } else if (ch === '}') {
      flush();
      stack.pop();
      out += '}\n';
    } else if (ch === ';') {
      flush();
    } else {
      buf += ch;
    }
  }
  if (stack.length || depth || quote || buf.trim()) throw new Error('Unbalanced CSS');
  return out;
}

function zipStore(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const crc = crc32(file.bytes);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x21, 12); // 1980-01-01: deterministic archive
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(file.bytes.length, 18);
    local.writeUInt32LE(file.bytes.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, file.bytes);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x21, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(file.bytes.length, 20);
    central.writeUInt32LE(file.bytes.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += local.length + name.length + file.bytes.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

export function manifest() {
  return {
    manifestVersion: 1,
    id: PLUGIN_ID,
    name: 'Motion',
    description:
      'Configurable transitions for pages, the lyrics sheet, tabs, menus, dialogs, drawers, lists, button presses and toggles. ' +
      'Settings: global, per interaction, per page, and per interaction on one page. Honors reduced motion.',
    version: meta.version,
    apiVersion: 2,
    authors: ['Motion for YAQMC'],
    homepage: meta.homepage,
    repository: meta.homepage,
    license: 'MIT',
    engines: { yaqmc: '>=0.1.2' },
    entrypoints: { styles: ['styles/motion.css'] },
    permissions: ['style.register'],
    settingsSchema: settingsSchema(),
  };
}

export async function build() {
  const files = [];
  const data = manifest();
  files.push({ name: 'manifest.json', bytes: Buffer.from(`${JSON.stringify(data, null, 2)}\n`) });
  const css = importantize(stylesheet());
  // Mirrors the host scanner (crates/yaqmc-core/src/plugin/scanner.rs): any hit blocks the style.
  if (/@import|url\(/i.test(css)) throw new Error('motion.css: external resources');
  files.push({ name: 'styles/motion.css', bytes: Buffer.from(css) });
  files.push({ name: 'LICENSE', bytes: await readFile(path.join(root, 'LICENSE')) });

  const unpacked = path.join(root, 'build', data.id);
  await rm(path.join(root, 'build'), { recursive: true, force: true });
  for (const file of files) {
    const target = path.join(unpacked, file.name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.bytes);
  }
  const output = path.join(root, 'dist', `${data.id}-${data.version}.yaqmc-plugin`);
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, zipStore(files));
  return { manifest: data, output, files };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { output, files } = await build();
  process.stdout.write(`Packed ${files.length} files -> ${path.relative(root, output)}\n`);
}
