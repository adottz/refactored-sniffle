// Builds dist/index.html: one self-contained page (engine, registry, sample career, styles)
// that runs from a file, a local server or as a published artifact.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const out = await build({
  entryPoints: [join(root, 'src/ui/main.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020', 'safari15'],
  minify: true,
  legalComments: 'none',
  write: false,
  charset: 'utf8',
});
const js = out.outputFiles[0].text
  // Keep the script safe inside an inline <script>: no closing tag or comment opener in strings.
  .replace(/<\/script/gi, '<\\/script')
  .replace(/<!--/g, '<\\!--');
const css = await readFile(join(root, 'src/ui/styles.css'), 'utf8');
const tpl = await readFile(join(root, 'src/ui/index.html'), 'utf8');
const html = tpl.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
await mkdir(join(root, 'dist'), { recursive: true });
await writeFile(join(root, 'dist/index.html'), html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
