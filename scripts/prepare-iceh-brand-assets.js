'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = path.join(ROOT, 'assets', 'brand', 'brand-assets-source.json');

function readBrandAssets() {
  const data = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  if (data.schema !== 'genialidade-iceh-brand-assets.v1') {
    throw new Error('Esquema de identidade visual ICEH desconhecido.');
  }
  for (const key of ['icon192', 'icon512', 'splash']) {
    if (typeof data[key] !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(data[key])) {
      throw new Error(`Payload de identidade visual ausente ou inválido: ${key}`);
    }
    const bytes = Buffer.from(data[key], 'base64');
    if (bytes.subarray(0, 4).toString('ascii') !== 'RIFF' ||
        bytes.subarray(8, 12).toString('ascii') !== 'WEBP') {
      throw new Error(`O recurso ${key} não contém uma imagem WebP válida.`);
    }
  }
  return data;
}

function prepareWebAssets() {
  const data = readBrandAssets();
  const output = path.join(ROOT, 'www');
  fs.mkdirSync(output, { recursive: true });
  const assets = [
    ['icon192', 'icon-192.webp'],
    ['icon512', 'icon-512.webp'],
    ['splash', 'splash-screen.webp'],
  ];
  for (const [key, filename] of assets) {
    fs.writeFileSync(path.join(output, filename), Buffer.from(data[key], 'base64'));
  }
  return assets.map(([, filename]) => filename);
}

if (require.main === module) {
  if (process.argv[2] !== '--web') {
    console.error('Uso: node scripts/prepare-iceh-brand-assets.js --web');
    process.exitCode = 2;
  } else {
    const files = prepareWebAssets();
    console.log(`Identidade visual ICEH preparada para o PWA: ${files.join(', ')}`);
  }
}

module.exports = { readBrandAssets, prepareWebAssets };
