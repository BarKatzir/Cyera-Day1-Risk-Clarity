import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distAssetsDir = path.join(rootDir, 'dist', 'assets');

if (!fs.existsSync(distAssetsDir)) {
  throw new Error('Missing dist/assets directory. Run "vite build" before running build-standalone.mjs.');
}

const cssFiles = fs
  .readdirSync(distAssetsDir)
  .filter((name) => name.endsWith('.css'))
  .sort();

if (cssFiles.length === 0) {
  throw new Error('No compiled CSS bundle found in dist/assets.');
}

const compiledCss = cssFiles
  .map((name) => fs.readFileSync(path.join(distAssetsDir, name), 'utf8'))
  .join('\n')
  .replace(/<\/style/gi, '<\\/style');

const bundleResult = await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  loader: {
    '.css': 'empty',
    '.jpg': 'dataurl',
    '.jpeg': 'dataurl',
    '.png': 'dataurl',
    '.webp': 'dataurl',
  },
  alias: {
    '@': rootDir,
  },
});

const jsOutput = bundleResult.outputFiles[0]?.text;
if (!jsOutput) {
  throw new Error('esbuild produced no JavaScript output.');
}

const safeJs = jsOutput.replace(/<\/script/gi, '<\\/script');

const templateHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const htmlWithoutEntry = templateHtml.replace(
  /<script\s+type="module"\s+src="\/src\/main\.tsx"\s*><\/script>\s*/i,
  ''
);

const htmlWithStyles = htmlWithoutEntry.replace(
  '</head>',
  () => `    <style>\n${compiledCss}\n    </style>\n  </head>`
);

const standaloneHtml = htmlWithStyles.replace(
  '</body>',
  () => `    <script>\n${safeJs}\n    </script>\n  </body>`
);

const outFile = path.join(rootDir, 'public', 'cyera-day1-prototype.html');
fs.writeFileSync(outFile, standaloneHtml, 'utf8');
const kb = (Buffer.byteLength(standaloneHtml, 'utf8') / 1024).toFixed(1);
console.log(`Built standalone HTML: ${path.relative(rootDir, outFile)} (${kb} KB)`);
