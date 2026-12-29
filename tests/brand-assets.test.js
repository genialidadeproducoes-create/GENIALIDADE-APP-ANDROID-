'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readBrandAssets } = require('../scripts/prepare-iceh-brand-assets.js');

const root = path.resolve(__dirname, '..');

test('identidade oficial ICEH contém três imagens WebP válidas', () => {
  const data = readBrandAssets();
  for (const key of ['icon192', 'icon512', 'splash']) {
    const bytes = Buffer.from(data[key], 'base64');
    assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
    assert.ok(bytes.length > 1000, `recurso muito pequeno: ${key}`);
  }
});

test('PWA declara ícones e splash com os nomes produzidos pelo build', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  for (const item of manifest.icons) {
    assert.match(item.src, /^\.\/icon-(192|512)\.webp$/);
  }
  assert.match(html, /splash-screen\.webp/);
  assert.match(html, /icon-192\.webp/);
  assert.match(sw, /\.\/icon-192\.webp/);
  assert.match(sw, /\.\/icon-512\.webp/);
  assert.match(sw, /\.\/splash-screen\.webp/);
});

test('pipeline Android prepara os ícones adaptativos e a tela de abertura', () => {
  const script = fs.readFileSync(path.join(root, 'scripts', 'prepare-iceh-brand-assets.py'), 'utf8');
  assert.match(script, /mipmap-anydpi-v26/);
  assert.match(script, /ic_launcher_foreground/);
  assert.match(script, /drawable.*splash\.webp/);
});
