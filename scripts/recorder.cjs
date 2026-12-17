// Bundle the encoder locally. The extension never loads executable code from a CDN.
const { buildSync } = require('esbuild');
const { readFileSync } = require('node:fs');
const check = process.argv.includes('--check');
const result = buildSync({
  write: !check,
  entryPoints: ['src/movie.js'],
  outfile: 'extension/recorder.js',
  bundle: true,
  minify: false,
  format: 'iife',
  globalName: 'SplatMovie',
  platform: 'browser',
  target: 'chrome116',
  banner: {
    js: '// Generated from src/movie.js with npm run build. See Mediabunny-LICENSE.txt.\n(() => {\nif (globalThis.__splatRecorder220) return;',
  },
  footer: { js: 'globalThis.__splatRecorder220 = SplatMovie;\n})();' },
});

if (check && !readFileSync('extension/recorder.js').equals(result.outputFiles[0].contents)) {
  throw Error('The bundled recorder differs from the pinned source. Rebuild and review before release.');
}
