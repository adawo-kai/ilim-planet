// Собирает index.html (русский), ky/index.html и en/index.html из src/content.js: текст есть в HTML и без JavaScript.
import { writeFileSync, mkdirSync } from 'node:fs';
import { T, LANGS } from '../src/content.js';
const e = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const SITE = 'https://planeta-ilima.vercel.app';
const IMG = [, 'jaw', 'mugalim', 'meyman', 'studio', 'aalam'];
const page = (l) => { const t = T[l], url = SITE + LANGS[l][0];
return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(t.title)}</title>
<meta name="description" content="${e(t.desc)}">
<meta name="theme-color" content="#138a8c">
<meta property="og:type" content="website"><meta property="og:title" content="${e(t.title)}"><meta property="og:description" content="${e(t.desc)}">
<meta property="og:image" content="${SITE}/og.jpg"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">${Object.entries(LANGS).map(([k, v]) => `<link rel="alternate" hreflang="${k}" href="${SITE}${v[0]}">`).join('')}<link rel="alternate" hreflang="x-default" href="${SITE}/">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/src/style.css">
</head>
<body class="loading">
<a class="skip" href="#s1">${e(t.skip)}</a>
<div class="poster" aria-hidden="true"></div>
<canvas id="gl" aria-hidden="true"></canvas>
<div class="loader" role="status"><span>${e(t.load)}</span><i><b id="bar"></b></i></div>
<header>
  <a class="logo" href="#s0">${l === 'en' ? 'Ilim' : 'Илим'}</a>
  <div class="tools"><button id="snd" type="button" aria-pressed="false" aria-label="${e(t.soundOn)}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="on" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="off" d="m16 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>${Object.entries(LANGS).filter(([k]) => k !== l).map(([k, v]) => `<a class="lang" href="${v[0]}" hreflang="${k}" lang="${k}" aria-label="${v[1]}, ${v[2]}">${v[1]}</a>`).join('')}</div>
</header>
<main>
${t.stops.map((s, i) => `<section class="stop${i ? '' : ' hero'}" id="s${i}" data-i="${i}"><div class="pin"><div class="card" tabindex="-1">${IMG[i] ? `
  <picture><source media="(max-width: 820px), (max-aspect-ratio: 1/1)" srcset="/thumbs/${IMG[i]}-s.webp" width="740" height="246"><img class="shot" src="/thumbs/${IMG[i]}.webp" width="740" height="416" alt="${e(t.shot + ' ' + s.h)}" loading="lazy" decoding="async"></picture>` : ''}
  <h${i ? 2 : 1}>${e(s.h)}</h${i ? 2 : 1}>
  <p>${e(s.p)}</p>
  ${i ? '' : '<p id="dared" hidden></p>'}<div class="acts${i ? '' : ' first'}">${s.a.map(([n, h], k) => `<a class="btn${k ? ' alt' : ''}" href="${h}" target="_blank" rel="noopener">${e(n)}</a>`).join('')}${i ? '' : `<button class="btn ridebtn" type="button">${e(t.ride)}</button><button class="btn alt namebtn" type="button">${e(t.nameBtn)}</button><span id="nameact" hidden><button class="btn alt" id="namecard" type="button">${e(t.card)}</button><button class="btn alt" id="namelink" type="button">${e(t.share)}</button></span><span class="scrollhint">${e(t.scroll)}</span>`}${i === 7 ? `<button class="btn alt ridebtn" type="button">${e(t.ride)}</button>` : ''}</div>
</div></div></section>`).join('\n')}
</main>
<nav class="dots" aria-label="${e(t.map)}">${t.stops.map((s, i) => `<a href="#s${i}" data-i="${i}"><span>${e(s.name)}</span></a>`).join('')}</nav>
<p id="next" aria-hidden="true" hidden></p>
<div class="ride" hidden>
  <button id="exit" class="btn" type="button">${e(t.back)}</button>
  <p id="score" aria-live="polite"><span>${e(t.found)}: <b>0</b>/7</span> <span id="clock" aria-hidden="true"></span> <svg id="arrow" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2.5 20 21l-8-4.6L4 21z" fill="#c21f2c"/></svg></p>
  <div id="joy" hidden><i></i></div>
  <div class="foot"><a id="near" class="btn" target="_blank" rel="noopener" hidden></a><div id="end" role="status" hidden><button id="endx" type="button" aria-label="${e(t.hide)}">×</button><p><strong id="endt"></strong> <span id="endb"></span></p><p id="endh"></p><div class="acts"><button id="dare" class="btn" type="button">${e(t.dare)}</button><button id="again" class="btn alt" type="button">${e(t.again)}</button></div></div><p id="hint"></p></div>
</div>
<dialog id="namedlg" aria-labelledby="nameh"><form id="nameform" method="dialog">
  <h2 id="nameh">${e(t.nameTitle)}</h2>
  <p>${e(t.nameText)}</p>
  <label for="nameinp">${e(t.nameLabel)}</label>
  <input id="nameinp" name="n" type="text" maxlength="24" autocomplete="given-name" autocapitalize="characters" spellcheck="false" aria-describedby="namemsg" required>
  <p id="namemsg" role="alert"></p>
  <div class="acts"><button class="btn" type="submit">${e(t.nameGo)}</button><button class="btn alt" type="button" onclick="this.closest('dialog').close()">${e(t.close)}</button></div>
</form></dialog>
<script type="module" src="/src/main.js"></script>
</body>
</html>
`; };
mkdirSync('en', { recursive: true }); mkdirSync('ky', { recursive: true });
writeFileSync('index.html', page('ru')); writeFileSync('en/index.html', page('en')); writeFileSync('ky/index.html', page('ky'));
