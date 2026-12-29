'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const BRAND_DIR = path.join(ROOT, 'assets', 'brand');
const MANIFEST_PATH = path.join(BRAND_DIR, 'brand-assets-source.json');

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function readBrandAssets() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  if (manifest.schema !== 'genialidade-iceh-brand-assets-manifest.v1' ||
      manifest.payloadSchema !== 'genialidade-iceh-brand-assets.v2' ||
      !Array.isArray(manifest.parts) || manifest.parts.length !== 7) {
    throw new Error('Manifesto da identidade visual ICEH inválido.');
  }

  const chunks = manifest.parts.map((name) => {
    if (typeof name !== 'string' || path.basename(name) !== name ||
        !/^brand-assets-source\.part[0-6]$/.test(name)) {
      throw new Error('Nome de fragmento de identidade visual não autorizado.');
    }
    return fs.readFileSync(path.join(BRAND_DIR, name));
  });
  const payload = Buffer.concat(chunks);
  if (payload.length !== manifest.payloadBytes ||
      sha256(payload) !== manifest.payloadSha256) {
    throw new Error('Integridade da fonte visual ICEH divergente (tamanho/SHA-256).');
  }

  const data = JSON.parse(payload.toString('utf8'));
  if (data.schema !== manifest.payloadSchema ||
      typeof data.icon512 !== 'string' ||
      !/^[A-Za-z0-9+/]+=*$/.test(data.icon512)) {
    throw new Error('Payload da identidade visual ICEH ausente ou inválido.');
  }

  const image = Buffer.from(data.icon512, 'base64');
  if (image.length !== manifest.imageBytes ||
      sha256(image) !== manifest.imageSha256 ||
      image.subarray(0, 4).toString('ascii') !== 'RIFF' ||
      image.subarray(8, 12).toString('ascii') !== 'WEBP') {
    throw new Error('Ícone oficial ICEH inválido ou com SHA-256 divergente.');
  }
  return data;
}

function createPwa192Icon(icon512Base64) {
  if (typeof icon512Base64 !== 'string' ||
      !/^[A-Za-z0-9+/]+=*$/.test(icon512Base64)) {
    throw new Error('Base64 da imagem oficial ICEH inválida para o ícone PWA 192.');
  }
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">',
    '<image href="data:image/webp;base64,' + icon512Base64 + '" width="192" height="192" preserveAspectRatio="xMidYMid meet"/>',
    '</svg>',
    ''
  ].join('\\n');
}

function prepareWebAssets() {
  const data = readBrandAssets();
  const output = path.join(ROOT, 'www');
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, 'icon-512.webp'), Buffer.from(data.icon512, 'base64'));
  fs.writeFileSync(path.join(output, 'icon-192.svg'), createPwa192Icon(data.icon512), 'utf8');
  return ['icon-192.svg', 'icon-512.webp'];
}

if (require.main === module) {
  if (process.argv[2] !== '--web') {
    console.error('Uso: node scripts/prepare-iceh-brand-assets.js --web');
    process.exitCode = 2;
  } else {
    const files = prepareWebAssets();
    console.log(`Identidade visual ICEH verificada e preparada para o PWA: ${files.join(', ')}`);
  }
}

module.exports = { readBrandAssets, createPwa192Icon, prepareWebAssets };
