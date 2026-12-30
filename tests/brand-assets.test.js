'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readBrandAssets, createPwa192Icon } = require('../scripts/prepare-iceh-brand-assets.js');

const root = path.resolve(__dirname, '..');

test('fonte oficial ICEH é reconstruída integralmente e validada por SHA-256', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/brand/brand-assets-source.json'), 'utf8'));
  const data = readBrandAssets();
  const bytes = Buffer.from(data.icon512, 'base64');
  assert.equal(manifest.schema, 'genialidade-iceh-brand-assets-manifest.v1');
  assert.equal(manifest.parts.length, 7);
  assert.equal(manifest.payloadBytes, 27414);
  assert.equal(bytes.length, 20516);
  assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
  assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),
    '90d50c6b16f83d879f9897158638e6fed452b691d7768f5d2f18e028ad5e56ed');
});

test('PWA usa a imagem oficial como ícone e tela de abertura', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(manifest.icons.some(icon => icon.src === './icon-192.svg' && icon.sizes === '192x192' && icon.type === 'image/svg+xml'));
  assert.ok(manifest.icons.some(icon => icon.src === './icon-512.webp' && icon.sizes === '512x512' && icon.type === 'image/webp'));
  assert.match(html, /appSplash/);
  assert.match(html, /icon-512\.webp/);
  assert.match(sw, /\.\/icon-192\.svg/);
  assert.match(sw, /\.\/icon-512\.webp/);
  const data = readBrandAssets();
  const icon192 = createPwa192Icon(data.icon512);
  assert.match(icon192, /width="192" height="192"/);
  assert.ok(icon192.includes('data:image/webp;base64,' + data.icon512));
});

test('pipeline Android prepara ícones adaptativos e splash oficial', () => {
  const script = fs.readFileSync(path.join(root, 'scripts', 'prepare-iceh-brand-assets.py'), 'utf8');
  assert.match(script, /mipmap-anydpi-v26/);
  assert.match(script, /mipmap\.glob\("ic_launcher\*\.png"\)/);
  assert.match(script, /generated_png\.unlink\(\)/);
  assert.match(script, /ic_launcher_foreground/);
  assert.match(script, /drawable.*splash\.webp/);
  assert.match(script, /expected_size/);
});
