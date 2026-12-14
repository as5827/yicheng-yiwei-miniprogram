/**
 * 把网页版用的 SVG 图标 / 插画导出成小程序能用的 PNG。
 *
 * 为什么要这一步：小程序的 WXML 不支持内联 <svg>，<image> 引 svg 也不稳，
 * 所以这里用无头浏览器把每个 SVG 单独渲染成透明底 PNG，放进 src/static。
 *
 * 用法：
 *   node tools/make-assets.mjs            # 生成待渲染的 html
 *   然后跑 tools/render-assets.ps1        # 用 Edge 截图成 png
 */
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const renderDir = join(root, 'tools/render')

const INK2 = '#57504a'
const CLAY = '#a8402e'

/** 图标：24x24 viewBox，线性描边 */
const ICONS = {
  home: `<path d="M4.2 10.9 12 4.2l7.8 6.7v7.9a1.4 1.4 0 0 1-1.4 1.4h-3.6v-5.4h-5.6v5.4H5.6a1.4 1.4 0 0 1-1.4-1.4v-7.9z"/>`,
  city: `<path d="M3.8 20.2V9.4l5.4-3.1v13.9"/><path d="M14.6 20.2V5.2l5.6 3.6v11.4"/><path d="M3.8 20.2h16.4"/><path d="M6.6 12.2h1.2M6.6 15.4h1.2M17 11.6h1.2M17 14.8h1.2" stroke-width="1.4"/>`,
  ask: `<path d="M4.4 7.6A2.6 2.6 0 0 1 7 5h10a2.6 2.6 0 0 1 2.6 2.6v6.2A2.6 2.6 0 0 1 17 16.4h-6.3L5.9 20v-3.7a2.6 2.6 0 0 1-1.5-2.4V7.6z"/><path d="M9 10.4h6M9 13.1h3.6"/>`,
  me: `<circle cx="12" cy="8.6" r="3.4"/><path d="M4.9 19.8a7.3 7.3 0 0 1 14.2 0"/>`,
  community: `<path d="M6.6 4.4h4.6a2.2 2.2 0 0 1 2.2 2.2v3.5a2.2 2.2 0 0 1-2.2 2.2H9.1l-2.7 2.5v-2.5h.2a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2z"/><path d="M13.2 10.6h4.2a2.2 2.2 0 0 1 2.2 2.2v3.5a2.2 2.2 0 0 1-2.2 2.2h-.2v2.5l-2.7-2.5h-1.3a2.2 2.2 0 0 1-2.2-2.2v-3.5a2.2 2.2 0 0 1 2.2-2.2z"/>`,
  like: `<path d="M12 19.5c-1.1-.8-7.1-4.9-7.1-9.3a4 4 0 0 1 7.1-2.4 4 4 0 0 1 7.1 2.4c0 4.4-6 8.5-7.1 9.3z"/>`,
  comment: `<path d="M4.6 7.4a2.6 2.6 0 0 1 2.6-2.6h9.6a2.6 2.6 0 0 1 2.6 2.6v6.3a2.6 2.6 0 0 1-2.6 2.6h-6L6 20v-3.7h-.4a2.6 2.6 0 0 1-.9-2V7.4z"/><circle cx="9.2" cy="10.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="12" cy="10.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r="0.9" fill="currentColor" stroke="none"/>`,
  pin: `<path d="M12 21s6.6-6.1 6.6-10.6a6.6 6.6 0 1 0-13.2 0C5.4 14.9 12 21 12 21z"/><circle cx="12" cy="10.2" r="2.5"/>`,
  search: `<circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.5 20.5"/>`,
  'chevron-down': `<path d="M6.5 9.8 12 15.2l5.5-5.4"/>`,
  'chevron-right': `<path d="M9.8 6.5 15.2 12l-5.4 5.5"/>`,
  back: `<path d="M15 4.8 7.8 12 15 19.2"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
  mic: `<path d="M12 4.2a2.9 2.9 0 0 1 2.9 2.9v4.6a2.9 2.9 0 0 1-5.8 0V7.1A2.9 2.9 0 0 1 12 4.2z"/><path d="M5.8 11.4a6.2 6.2 0 0 0 12.4 0"/><path d="M12 17.8v2.2"/>`,
  send: `<path d="M20.4 3.6 3.9 10.2l6.4 2.3 2.3 6.4 7.8-15.3z"/><path d="M10.3 12.5 15 7.4"/>`,
  bookmark: `<path d="M7 4.4h10v15.4l-5-3.4-5 3.4V4.4z"/>`,
  share: `<path d="M12 15.2V4.4"/><path d="M7.9 8.4 12 4.3l4.1 4.1"/><path d="M5 13.4v4.4a2.2 2.2 0 0 0 2.2 2.2h9.6a2.2 2.2 0 0 0 2.2-2.2v-4.4"/>`,
  history: `<circle cx="12" cy="12" r="7.8"/><path d="M12 7.9v4.3l2.9 1.7"/>`,
  settings: `<path d="M4.5 8h6M14 8h5.5"/><circle cx="12" cy="8" r="2.1"/><path d="M4.5 16h4M12 16h7.5"/><circle cx="9.9" cy="16" r="2.1"/>`,
  info: `<circle cx="12" cy="12" r="7.9"/><path d="M12 11v5"/><circle cx="12" cy="8.2" r="0.9" fill="currentColor" stroke="none"/>`,
  spark: `<path d="M12 4.5 13.8 10.2 19.5 12 13.8 13.8 12 19.5 10.2 13.8 4.5 12 10.2 10.2z"/>`,
  'book-open': `<path d="M12 6.6C10.4 5.3 8.2 4.7 5.4 4.9v12.2c2.8-.2 5 .4 6.6 1.7 1.6-1.3 3.8-1.9 6.6-1.7V4.9c-2.8-.2-5 .4-6.6 1.7z"/><path d="M12 6.6v12.2"/>`,
  check: `<path d="M5 12.4 10 17.4 19 6.9"/>`
}

/** 插画：100x100 viewBox，线条加粗一点，缩到 240px 才不糊 */
const ILLOS = {
  vessel: `<path d="M42 17h16"/><path d="M45.5 17v9M54.5 17v9"/><path d="M45.5 26C37 33 31 43 31 55c0 14 8.5 26 19 26s19-12 19-26c0-12-6-22-14.5-29"/><path d="M45.5 29c-7 3-10.5 8-11 13M54.5 29c7 3 10.5 8 11 13"/><path d="M36 53l4.5-3.5L45 53l4.5-3.5L54 53l4.5-3.5L63 53"/><path d="M36.5 65l4.5-3.5L45.5 65l4.5-3.5L54.5 65l4.5-3.5L63.5 65"/><circle cx="41" cy="74" r="1.4" fill="currentColor" stroke="none"/><circle cx="50" cy="74" r="1.4" fill="currentColor" stroke="none"/><circle cx="59" cy="74" r="1.4" fill="currentColor" stroke="none"/>`,
  mask: `<path d="M50 16C33 16 26 30 26 46c0 20 11 38 24 38s24-18 24-38c0-16-7-30-24-30z"/><path d="M36 37c4.5-4 10-4 14 0M50 37c4-4 9.5-4 14 0"/><path d="M37.5 47c2.6-3.6 8.4-3.6 11 0-2.6 3.6-8.4 3.6-11 0z"/><path d="M51.5 47c2.6-3.6 8.4-3.6 11 0-2.6 3.6-8.4 3.6-11 0z"/><path d="M50 47v14M46 61h8"/><path d="M43 72c3.6 3.2 10.4 3.2 14 0"/><path d="M50 22v10"/>`,
  mountain: `<path d="M12 80h76"/><path d="M14 80 36 44l14 18 14-26 22 44"/><circle cx="76" cy="28" r="7"/><path d="M62 80V70h13v10M64.5 70v-7h8v7M67 63v-7h3.5v7"/><path d="M58.5 74h19"/>`,
  gate: `<path d="M18 42 50 21l32 21"/><path d="M12 47h76"/><path d="M21 41h58"/><path d="M30 47v30M70 47v30"/><path d="M30 55h40"/><path d="M42 58h16v19H42z"/><path d="M34 77h32M29 83h42"/>`,
  tower: `<path d="M50 42V27M45.5 27h9"/><path d="M43 42h14v8H43z"/><path d="M40 50h20v8H40z"/><path d="M37 58h26v8H37z"/><path d="M34 66h32v8H34z"/><path d="M31 74h38v8H31z"/><path d="M36 50h28M33 58h34M29 66h42"/><circle cx="50" cy="37" r="1.6" fill="currentColor" stroke="none"/>`,
  grain: `<path d="M50 86V40"/><path d="M50 46c-7 0-11-5-10-11 6-1 10 4 10 11z"/><path d="M50 46c7 0 11-5 10-11-6-1-10 4-10 11z"/><path d="M50 60c-7.5 0-12-5.5-11-12 6.5-1 11 4.5 11 12z"/><path d="M50 60c7.5 0 12-5.5 11-12-6.5-1-11 4.5-11 12z"/><path d="M50 74c-8 0-12.5-6-11.5-12.5 7-1 11.5 4.5 11.5 12.5z"/><path d="M50 74c8 0 12.5-6 11.5-12.5-7-1-11.5 4.5-11.5 12.5z"/><path d="M50 40 50 24M43 34l-4-9M57 34l4-9"/>`
}

/** 页面模板：透明底 + 满屏 svg */
function page(inner, viewBox, size, color, strokeWidth) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:0;background:transparent;width:${size}px;height:${size}px;overflow:hidden}
    svg{display:block;width:${size}px;height:${size}px}
  </style></head><body>
  <svg viewBox="${viewBox}" fill="none" stroke="${color}" stroke-width="${strokeWidth}"
       stroke-linecap="round" stroke-linejoin="round">${inner}</svg>
  </body></html>`
}

rmSync(renderDir, { recursive: true, force: true })
mkdirSync(renderDir, { recursive: true })

const jobs = []

// 图标：普通态（ink-2）+ tab 选中态（clay）
for (const [name, inner] of Object.entries(ICONS)) {
  jobs.push({ file: `icon-${name}--ink.html`, html: page(inner, '0 0 24 24', 96, INK2, 1.7), out: `icons/${name}--ink.png` })
}
for (const name of ['home', 'city', 'ask', 'community', 'like', 'me']) {
  jobs.push({
    file: `icon-${name}--clay.html`,
    html: page(ICONS[name], '0 0 24 24', 96, CLAY, 1.9),
    out: `icons/${name}--clay.png`
  })
}

// 白底用的少数图标（比如输入框里赭红按钮上的发送键）
for (const name of ['send']) {
  jobs.push({
    file: `icon-${name}--white.html`,
    html: page(ICONS[name], '0 0 24 24', 96, '#ffffff', 1.9),
    out: `icons/${name}--white.png`
  })
}

// 插画：240px，统一墨色线条；底色由页面用 CSS 铺
for (const [name, inner] of Object.entries(ILLOS)) {
  jobs.push({
    file: `illo-${name}.html`,
    html: page(inner, '0 0 100 100', 240, INK2, 2.2),
    out: `illos/${name}.png`
  })
}

for (const job of jobs) writeFileSync(join(renderDir, job.file), job.html, 'utf8')
writeFileSync(join(renderDir, 'manifest.json'), JSON.stringify(jobs.map((j) => ({ html: j.file, out: j.out })), null, 2), 'utf8')

console.log('生成', jobs.length, '个待渲染页面 ->', renderDir)
