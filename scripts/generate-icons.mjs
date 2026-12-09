import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const publicDir = join(process.cwd(), 'public');
mkdirSync(publicDir, { recursive: true });

function makeIconSvg(size, maskable) {
  const rx = maskable ? 0 : Math.round(size * 0.24);
  const scale = maskable ? 0.72 : 0.88;
  const offset = (size * (1 - scale)) / 2;
  const factor = (size * scale) / 512;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${rx}" fill="#5B4FE0"/>
  <g transform="translate(${offset}, ${offset}) scale(${factor})" fill="none" stroke="#FFFFFF" stroke-width="30" stroke-linecap="round" stroke-linejoin="round">
    <path d="M168 208a88 88 0 0 1 176 0c0 104 44 132 44 132H124s44-28 44-132z"/>
    <path d="M226 388a32 32 0 0 0 60 0"/>
    <path d="M214 248l28 28 58-62" stroke-width="34"/>
  </g>
</svg>`;
}

function makeSplashSvg(width, height) {
  const iconSize = 220;
  const x = Math.round((width - iconSize) / 2);
  const y = Math.round((height - iconSize) / 2 - 60);
  const factor = iconSize / 512;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#F6F5FB"/>
  <g transform="translate(${x}, ${y})">
    <rect width="${iconSize}" height="${iconSize}" rx="56" fill="#5B4FE0"/>
    <g transform="scale(${factor})" fill="none" stroke="#FFFFFF" stroke-width="30" stroke-linecap="round" stroke-linejoin="round">
      <path d="M168 208a88 88 0 0 1 176 0c0 104 44 132 44 132H124s44-28 44-132z"/>
      <path d="M226 388a32 32 0 0 0 60 0"/>
      <path d="M214 248l28 28 58-62" stroke-width="34"/>
    </g>
  </g>
</svg>`;
}

function renderPng(svg, fileName) {
  const resvg = new Resvg(svg, { fitTo: { mode: 'original' } });
  const pngBuffer = resvg.render().asPng();
  writeFileSync(join(publicDir, fileName), pngBuffer);
  console.log(`Generated public/${fileName} (${pngBuffer.length} bytes)`);
}

renderPng(makeIconSvg(192, false), 'pwa-192x192.png');
renderPng(makeIconSvg(512, false), 'pwa-512x512.png');
renderPng(makeIconSvg(512, true), 'pwa-maskable-512x512.png');
renderPng(makeIconSvg(180, true), 'apple-touch-icon.png');
renderPng(makeIconSvg(1024, true), 'ios-app-icon-1024.png');
renderPng(makeSplashSvg(1170, 2532), 'apple-splash-1170x2532.png');
