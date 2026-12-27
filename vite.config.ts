import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// Copies the install files and lists every built asset in the service worker, so offline works.
const pwa = (): Plugin => ({
  name: 'darkroom-pwa',
  transformIndexHtml: () => [
    { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' }, injectTo: 'head' },
    { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './icon-192.png' }, injectTo: 'head' },
  ],
  generateBundle(_, bundle) {
    const files = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
    for (const f of files) this.emitFile({ type: 'asset', fileName: f, source: readFileSync(f) });
    const assets = Object.keys(bundle).filter((f) => f.startsWith('assets/'));
    const version = 'darkroom-' + assets.join('').replace(/\W/g, '').slice(-24);
    const sw = readFileSync('sw.template.js', 'utf8')
      .replace("'darkroom-v2'", JSON.stringify(version))
      .replace(/SHELL=\[[^\]]*\]/, 'SHELL=' + JSON.stringify(['./', ...files, ...assets]));
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
  },
});

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [pwa()],
  // The manifest and icons keep their fixed names.
  build: { assetsInlineLimit: 0 },
});
