// 月虹券。正面、背面及分享图都采用相同的 252 × 470 雕版坐标。
const W = 252, H = 470
const serif = "Georgia, 'Noto Serif CJK SC', 'Songti SC', SimSun, serif"
const japanese = "'Yu Mincho', 'Noto Serif CJK JP', 'Hiragino Mincho ProN', serif"
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[c])

const materials = {
  N:   { paper: ['#fffdf5', '#f6efe1'], ink: '#30221a', muted: '#6d5644', seal: '#976441', metal: '#8b5036' },
  R:   { paper: ['#fcfdff', '#dee8f3', '#eff4f9'], ink: '#1a2d42', muted: '#4a5d75', seal: '#456685', metal: '#9ab0c7' },
  SR:  { paper: ['#faf7ff', '#e8ddf4', '#f6edff'], ink: '#302041', muted: '#63507c', seal: '#79519e', metal: '#ac88da' },
  SSR: { paper: ['#fffaec', '#f8e7bd', '#f3dba6'], ink: '#34220a', muted: '#695023', seal: '#996818', metal: '#dfad50' },
  UR:  { paper: ['#ffd9ea', '#fff3c9', '#d5f7e6', '#d6e4ff', '#ecd9ff'], ink: '#281a34', muted: '#5a4876', seal: '#78438d', metal: '#ba5483' },
  CH:  { paper: ['#100f17', '#24202c', '#100e17'], ink: '#ffe7ac', muted: '#dbbd88', seal: '#d4a65e', metal: '#fff2bf' },
}
const crests = new Map()
const years = new Map()
let unique = 0

// The illustration set is local. Only import basic vector geometry into the page.
const shapes = new Set('svg g path polygon polyline circle line ellipse rect text'.split(' '))
const properties = new Set(('viewBox x y r rx ry width height cx cy x1 x2 y1 y2 points d transform ' +
  'fill fill-rule stroke stroke-width stroke-linecap stroke-linejoin opacity text-anchor font-size font-family font-weight').split(' '))

function safeCrest(svg) {
  if (!svg) return ''
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
  if (root.localName !== 'svg') return ''
  for (const node of [root, ...root.querySelectorAll('*')]) {
    if (!shapes.has(node.tagName)) return ''
    for (const {name, value} of [...node.attributes]) {
      if (!properties.has(name) || (['fill','stroke'].includes(name) && !['none','currentColor','var(--paper)'].includes(value))) {
        node.removeAttribute(name)
      }
    }
  }
  return root.outerHTML
}

export function setCrests(catalog, works = []) {
  crests.clear()
  years.clear()
  for (const [name, entry] of Object.entries(catalog ?? {})) crests.set(name, safeCrest(entry.svg))
  for (const work of works) if (work.year) years.set(work.id, work.year)
}

function crest(name, x, y, size, m, opaque = false) {
  const mark = crests.get(name) || `<svg viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="45" stroke="currentColor" stroke-width="3" fill="none"/>
    <text x="50" y="71" font-size="59" font-weight="700" fill="currentColor">${escape(Array.from(name || '月')[0])}</text>
  </svg>`
  return `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})" color="${m.seal}">
    ${opaque ? `<circle cx="50" cy="50" r="45" fill="${m.paper[1]}"/>` : ''}
    ${mark.replace('<svg ', '<svg width="100" height="100" ').replaceAll('var(--paper)', m.paper[1])}
  </g>`
}

// Deterministic series patterns adapted from docs/prototypes/moonbow-note-edge-cases.html.
function rng(seed) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    const t = (h >>> 0) + 0x6D2B79F5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const f = n => Math.round(n * 10) / 10
function guillocheSpec(seed){
  const R = rng(seed + ':m5');
  return {
    bandStyle:   Math.floor(R() * 4),
    cornerStyle: Math.floor(R() * 4),
    haloStyle:   Math.floor(R() * 4),
    frameDouble: R() > 0.45,
    fr:          0.075 + R() * 0.065,
    amp:         3.6 + R() * 2.2,
    strands:     5 + Math.floor(R() * 4),
    cornerK:     4 + Math.floor(R() * 5),
    medalK:      6 + Math.floor(R() * 9),
    medalHarm:   2 + Math.floor(R() * 3),
    medalPh:     R() * Math.PI * 2,
    dotCount:    32 + Math.floor(R() * 24)
  };
}

// The patterned borders use layered parametric curves. Print each as a
// continuous path so archive thumbnails have only a few SVG elements.
function rosette(cx, cy, rx, ry, amp, k, strands, width, harm = 2, basePhase = 0) {
  let path = ''
  const samples = rx < 16 ? 96 : 180
  for (let j = 0; j < strands; j++) {
    const phase = basePhase + j * 2 * Math.PI / strands / k
    for (let i = 0; i < samples; i++) {
      const t = i / samples * Math.PI * 2
      const radius = 1 + amp * Math.sin(k * t + phase) + amp * .42 * Math.sin((harm * k + 1) * t - phase * 1.6)
      path += (i ? 'L' : 'M') + f(cx + rx * radius * Math.cos(t)) + ' ' + f(cy + ry * radius * Math.sin(t))
    }
    path += 'Z'
  }
  return `<path d="${path}" fill="none" stroke="currentColor" stroke-width="${width}"/>`
}

function band(x0, x1, y, amp, frequency, strands, vertical, style) {
  const point = (x, yy) => vertical ? f(yy) + ' ' + x : x + ' ' + f(yy)
  const layers = [strands, Math.max(4, strands - 1), 4, strands][style]
  let path = '', beads = ''
  for (let i = 0; i < layers; i++) {
    const phase = i * Math.PI / layers * (style === 1 || style === 2 ? 1 : 2)
    let mirror = ''
    for (let x = x0; x <= x1; x += 2) {
      const t = x * frequency
      let dy
      switch (style) {
        case 0: dy = Math.sin(t + phase) * Math.cos((t + phase) * .5); break
        case 1: dy = 2 / Math.PI * Math.asin(Math.sin(t * 1.1 + phase)); break
        case 2: dy = Math.abs(Math.sin(t * .85 + phase)); break
        default: dy = (.38 + .62 * Math.cos(t * .32 + phase * .25)) * Math.sin(t * 1.7 + phase)
      }
      const command = x === x0 ? 'M' : 'L'
      path += command + point(x, y + amp * dy)
      if (style === 1 || style === 2) mirror += command + point(x, y - amp * dy)
    }
    path += mirror
  }
  if (style === 1) path += 'M' + point(x0, y) + 'L' + point(x1, y)
  if (style === 2) {
    const step = Math.round(Math.PI / (frequency * .85))
    for (let x = x0 + 4; x <= x1 - 4; x += step) {
      beads += `<circle cx="${vertical ? y : x}" cy="${vertical ? x : y}" r=".95" fill="currentColor"/>`
    }
  }
  return `<path d="${path}" fill="none" stroke="currentColor" stroke-width=".4"/>${beads}`
}

function cornerOrnament(x,y,style,k){
  if(style===0) return rosette(x,y,11,11,.2,k,6,.36);
  if(style===1){
    // 八芒星环
    const pts=8+((k%2)*4); let s=`<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="currentColor" stroke-width=".45"/><circle cx="${x}" cy="${y}" r="8.2" fill="none" stroke="currentColor" stroke-width=".3"/>`;
    for(let i=0;i<pts;i++){
      const a=i*Math.PI*2/pts;
      s+=`<line x1="${f(x+3.5*Math.cos(a))}" y1="${f(y+3.5*Math.sin(a))}" x2="${f(x+11*Math.cos(a))}" y2="${f(y+11*Math.sin(a))}" stroke="currentColor" stroke-width=".38"/>`;
    }
    return s;
  }
  if(style===2){
    // 菱花十字角
    return `<g transform="translate(${x},${y})" fill="none" stroke="currentColor">
      <polygon points="0,-12 12,0 0,12 -12,0" stroke-width=".5"/>
      <polygon points="0,-8.5 8.5,0 0,8.5 -8.5,0" stroke-width=".36"/>
      <rect x="-6.5" y="-6.5" width="13" height="13" stroke-width=".36"/>
      <circle cx="0" cy="0" r="2.2" fill="currentColor" opacity=".6"/>
    </g>`;
  }
  // 双环同心结
  return `<g transform="translate(${x},${y})" fill="none" stroke="currentColor">
    <circle r="11.5" stroke-width=".5"/><circle r="9" stroke-width=".35" stroke-dasharray="2 1.5"/>
    ${rosette(0,0,7.5,7.5,.24,k+1,4,.35)}
  </g>`;
}

function medal(spec){
  let s = '';
  if(spec.haloStyle===0){
    // 0: 连珠珍珠环
    s += rosette(75,86,58,70,.065,spec.medalK,8,.32,spec.medalHarm,spec.medalPh);
    s += `<ellipse cx="75" cy="86" rx="68" ry="80" fill="none" stroke="currentColor" stroke-width=".45"/>`;
    for(let i=0;i<spec.dotCount;i++){
      const a=i*Math.PI*2/spec.dotCount;
      s += `<circle cx="${f(75+64.5*Math.cos(a))}" cy="${f(86+76.5*Math.sin(a))}" r="1.05" fill="currentColor" opacity=".82"/>`;
    }
  }else if(spec.haloStyle===1){
    // 1: 放射防伪刻度
    s += rosette(75,86,56,67,.08,spec.medalK,8,.32,spec.medalHarm,spec.medalPh);
    const ticks = spec.dotCount + 16;
    for(let i=0;i<ticks;i++){
      const a=i*Math.PI*2/ticks;
      const long = i % 4 === 0;
      const r0 = long ? 61 : 63.5, r1 = 68.5;
      s += `<line x1="${f(75+r0*Math.cos(a))}" y1="${f(86+(r0*1.18)*Math.sin(a))}" x2="${f(75+r1*Math.cos(a))}" y2="${f(86+(r1*1.18)*Math.sin(a))}" stroke="currentColor" stroke-width="${long ? .55 : .3}"/>`;
    }
  }else if(spec.haloStyle===2){
    // 2: 双层交织蕾丝
    s += rosette(75,86,64,76,.075,spec.medalK,8,.32,spec.medalHarm,spec.medalPh);
    s += rosette(75,86,49,59,.105,spec.medalK+3,6,.3,2,spec.medalPh+.6);
  }else{
    // 3: 扇贝波纹环
    let d='';
    const lobes = spec.medalK * 2;
    for(let i=0;i<=180;i++){
      const t=i/180*Math.PI*2;
      const r=1+0.055*Math.abs(Math.sin(lobes*t/2));
      d+=(i?'L':'M')+f(75+65*r*Math.cos(t))+' '+f(86+77*r*Math.sin(t));
    }
    s += `<path d="${d}z" fill="none" stroke="currentColor" stroke-width=".55"/>`;
    s += rosette(75,86,54,65,.09,spec.medalK,8,.32,spec.medalHarm,spec.medalPh);
  }
  s += `<ellipse cx="75" cy="86" rx="40" ry="48" fill="none" stroke="currentColor" stroke-width=".85"/>`;
  s += `<ellipse cx="75" cy="86" rx="37" ry="45" fill="none" stroke="currentColor" stroke-width=".38"/>`;
  return `<g>${s}</g>`;
}

// Keep at most two pages of expensive geometry. The other three edges reuse one
// horizontal and one vertical strip, and all four corners share the same stamp.
const ornaments = new Map()
function ornament(seed) {
  if (!ornaments.has(seed)) {
    if (ornaments.size >= 48) ornaments.delete(ornaments.keys().next().value)
    const spec = guillocheSpec(seed)
    ornaments.set(seed, {
      horizontal: band(26, 226, 47, spec.amp, spec.fr, spec.strands, false, spec.bandStyle),
      vertical: band(55, 415, 16, spec.amp * .75, spec.fr, spec.strands, true, spec.bandStyle),
      corner: cornerOrnament(27, 26, spec.cornerStyle, spec.cornerK),
      halo: medal(spec),
      double: spec.frameDouble,
    })
  }
  return ornaments.get(seed)
}

// Stamp perforations. The same SVG clips work in browser and exported PNG.
function cutout() {
  const side = (total, count, vertical, dir) => {
    const step = total / count
    const seg = (vertical ? 'v' : 'h') + dir * (step / 2 - 3)
    return (seg + 'a3 3 0 0 0 ' + (vertical ? '0 ' + dir * 6 : dir * 6 + ' 0') + seg).repeat(count)
  }
  return 'M0 0' + side(W, 24, false, 1) + side(H, 47, true, 1) +
    side(W, 24, false, -1) + side(H, 47, true, -1) + 'Z'
}
const perforations = cutout()
const gradient = (id, colors) => `<linearGradient id="${id}" x2="65%" y2="100%">
  ${colors.map((color, i) => `<stop offset="${i/(colors.length - 1)}" stop-color="${color}"/>`).join('')}
</linearGradient>`

function plate(seed, id, m, rarity, serial, foil) {
  const art = ornament(seed)
  const ch = rarity === 'CH'
  const grade = ch ? '影' : escape(rarity)
  return `
    <g color="${m.seal}" opacity=".65" fill="none">
      <g id="${id}h">${art.horizontal}</g><use href="#${id}h" transform="translate(0 376)"/>
      <g id="${id}v">${art.vertical}</g><use href="#${id}v" transform="translate(220 0)"/>
      <g id="${id}c" opacity=".55">${art.corner}</g>
      <use href="#${id}c" transform="translate(198 0)"/>
      <use href="#${id}c" transform="translate(0 418)"/>
      <use href="#${id}c" transform="translate(198 418)"/>
      <rect x="10" y="10" width="232" height="450" stroke="currentColor" stroke-width=".7"/>
      ${art.double || ch ? '<rect x="8" y="8" width="236" height="454" stroke="currentColor" stroke-width=".35"/>' : ''}
    </g>
    <g fill="url(#${id}gold)" font-weight="700" font-size="${grade.length === 3 ? 12 : 14}">
      ${[31,449].map(y => `<text x="27" y="${y}">${grade}</text><text x="225" y="${y}">${grade}</text>`).join('')}
    </g>
    <text x="129" y="28" font-weight="700" font-size="12" letter-spacing="6">月虹市場</text>
    <text x="126" y="38" font-size="5" letter-spacing=".86" fill="${m.muted}">MOONBOW MARKET　✦　${ch ? 'CHARACTER' : 'SPELL CARD'}　✦　幻想郷</text>
    <text x="126" y="${foil ? 443 : 448}" font-weight="700" font-size="11" letter-spacing="1.6" fill="${ch ? m.ink : '#a03738'}">№ ${escape(serial)}</text>
    ${foil ? `<text x="127" y="455" fill="${m.muted}" font-size="8" letter-spacing="2">◇ 碎冰 ◇</text>` : ''}`
}

function portrait(card, m, top, height) {
  const names = card.characters
  const positions = names.length === 1 ? [[75,86,70]] :
    names.length === 2 ? [[61,73,46],[89,99,46]] : [[75,67,37],[57,98,37],[93,98,37]]
  return `<g transform="translate(126 ${top}) scale(${height / 172}) translate(-75 0)" color="${m.seal}">
    ${ornament(card.id).halo}
    ${positions.map(([x,y,r], i) => crest(names[i], x, y, r, m, names.length > 1)).join('')}
  </g>`
}

function blindSeal(year, m, id) {
  return `<g transform="translate(126 381)" fill="none" stroke="currentColor" color="${m.seal}" opacity=".35">
    <circle r="28"/><circle r="25.5" stroke-width=".45"/><circle r="16" stroke-width=".5"/>
    <path id="${id}seal" d="M0 -20a20 20 0 1 1 0 40a20 20 0 1 1 0 -40" stroke="none"/>
    <g fill="currentColor" stroke="none">
      <text font-size="5.2" letter-spacing="2.1" text-anchor="start"><textPath href="#${id}seal">月虹市場 · 発行検定 · 月虹市場 · 発行検定 ·</textPath></text>
      <path d="M-5 -11a8 8 0 1 0 11 10a8 8 0 0 1 -11 -10"/>
      <text y="12.5" font-size="5.5" font-weight="700">${escape(year)}</text>
    </g>
    <path d="M-12 6Q0 -2 12 6M-10 7Q0 1 10 7" stroke-width=".5"/>
  </g>`
}

// Wrap Chinese without spaces, keep Latin words together. textLength bounds the
// rare unusually long lines independently of the device's available CJK fonts.
const widthOf = text => Array.from(text).reduce((sum, c) => sum + (c === ' ' ? .32 : c.charCodeAt(0) < 128 ? .59 : 1), 0)
function wrap(text, size, width, limit) {
  const lines = []
  let line = ''
  for (const word of text.match(/[a-zA-Z0-9']+|./gu) ?? []) {
    if (line && widthOf(line + word) * size > width && !/[」』）。，、？！)]/u.test(word)) {
      lines.push(line.trim())
      line = ''
    }
    line += word
  }
  if (line.trim()) lines.push(line.trim())
  if (lines.length > limit) {
    lines.length = limit
    lines[limit - 1] = lines[limit - 1].slice(0, -1) + '…'
  }
  return lines
}

function line(text, y, size, width, attr = '', x = 126) {
  const fit = widthOf(text) * size >= width * .92 ? `textLength="${width}" lengthAdjust="spacingAndGlyphs"` : ''
  return `<text x="${x}" y="${y}" font-size="${size}" ${fit} ${attr}>${escape(text)}</text>`
}

function characterFront(card, m, id) {
  const title = String(card.name)
  const rays = Array.from({ length: 48 }, (_, i) =>
    `<path transform="rotate(${7.5 * i})" d="M0 93v${i % 2 === 0 ? 11 : 6}"/>`).join('')
  const nameSize = Math.min(25, 190 / widthOf(title))
  const first = card.sources[0]?.work || ''
  return `
    <g transform="translate(126 161.5) scale(.89 1)" stroke="${m.seal}" stroke-width=".72" opacity=".78" fill="none">
      <circle r="91"/>
      <circle r="104" stroke-dasharray="1 3"/>
      ${rays}
    </g>
    ${portrait(card, m, 69, 185)}
    <text x="128" y="280" font-size="10" letter-spacing="4" fill="${m.muted}">◆　人物絵巻　◆</text>
    ${line(title, 319, nameSize, 190, `fill="url(#${id}gold)" font-weight="700"`)}
    <path d="M62 342h58l6-4 6 4h58M120 342l6 4 6-4" stroke="${m.seal}" fill="none"/>
    ${line(first, 371, 13, 185)}
    ${line(card.spellCount ? `符卡收录　${card.ownedCount} / ${card.spellCount}` : '人物档案', 397, 11, 180, `fill="${m.muted}"`)}`
}

function spellFront(card, m, id, year) {
  const [, main, translated] = card.name.match(/^(.+?)[（(]([^（）()]+)[）)]$/u) || ['', card.name, '']
  const original = card.originalName && card.originalName !== main ? card.originalName : ''
  const titleSize = widthOf(main) > 19 ? 14 : widthOf(main) > 11 ? 16 : 18
  const title = wrap(main, titleSize, 190, 3)
  const jp = wrap(original, 10, 190, 2)
  const user = card.characters.join(' / ')
  const quote = card.comment && `「${card.comment}」`
  const source = !card.manualComment && card.officialCommentSource
  const quoteLines = quote ? wrap(quote, 10.5, 190, 4) : []
  const bottom = quote ? 406 - (source ? 16 : 0) - (quoteLines.length - 1) * 16 - 12 : 351
  const midHeight = title.length * (titleSize + 4) + (translated ? 16 : 0) + jp.length * 14 + 30
  const medalHeight = Math.min(175, bottom - midHeight - 76)
  let cursor = 59 + medalHeight + (bottom - 59 - medalHeight - midHeight) / 2
  const print = (s, size, height, attrs) => line(s, (cursor += height), size, 194, attrs)
  const muted = `fill="${m.muted}"`
  return `
    ${portrait(card, m, 60, medalHeight)}
    ${title.map(s => print(s, titleSize, titleSize + 4, 'font-weight="700"')).join('')}
    ${translated ? print(translated, 11, 16, muted) : ''}
    ${jp.map(s => print(s, 10, 14, `${muted} font-family="${japanese}" lang="ja"`)).join('')}
    ${line(user, cursor + 26, card.characters.length > 1 ? 11.5 : 13, 165, 'font-weight="700"')}
    <path d="M26 ${cursor + 21}h14m172 0h14" stroke="${m.seal}" stroke-width=".75"/>
    ${quote ? quoteLines.map((s,i) => line(s, bottom + 12 + i * 16, 10.5, 192, muted)).join('') : blindSeal(year, m, id)}
    ${quote && source ? line(`—— ${source}`, 406, 9.5, 184, muted) : ''}`
}

function timeline(sources) {
  const groups = new Map()
  for (const s of sources) {
    const key = s.workId + '|' + (s.stage ?? '')
    if (!groups.has(key)) groups.set(key, { ...s, contexts: new Set() })
    if (s.context && s.context !== '/') groups.get(key).contexts.add(s.context)
  }
  return [...groups.values()]
}

function archive(card, m, year) {
  const person = card.rarity === 'CH'
  const groups = timeline(card.sources)
  const rows = groups.slice(0, person ? 6 : 3)
  const attr = 'text-anchor="start"'
  const sub = attr + ` fill="${m.muted}"`
  const heading = person ? '人物档案' : '符卡档案'
  const tags = person ? '' : [...card.tags, ...card.customTags].slice(0, 4).join('  ·  ')
  const names = person ? ['登场作品'] : wrap(card.name, 14, 196, 3)
  const original = card.originalName && card.originalName !== card.name ? wrap(card.originalName, 10, 191, 2) : []
  const footnote = person ? (card.spellCount ? `已收录符卡　${card.ownedCount} / ${card.spellCount}` : '无符卡记录') :
    card.comment || '月虹市場　·　発行検定'
  let y = 125
  const body = names.map(s => line(s, (y += 18), person ? 17 : 14, 196, attr + ' font-weight="700"', 30)).join('') +
    original.map(s => line(s, (y += 14), 10, 192, `${sub} font-family="${japanese}" lang="ja"`, 30)).join('')
  y += 13
  const rowMarkup = rows.map((g, i) => {
    const detail = [g.stage, [...g.contexts].join(' / ')].filter(Boolean).join(' · ')
    y += 19
    return `<circle cx="32" cy="${y - 4}" r="2.7" fill="${i ? m.muted : m.seal}"/>` +
      line(`${g.work}　${String(g.workId).toUpperCase()}`, y, 11.5, 176, attr + ' font-weight="600"', 43) +
      (detail ? line(detail, (y += 13), 9.5, 176, sub, 43) : '')
  }).join('')
  const additional = groups.length - rows.length
  const more = additional > 0 ? line(`另有 ${additional} 处登场`, (y += 17), 10, 172, sub, 43) : ''
  const tagLine = tags ? line(tags, (y += 20), 10, 190, sub, 30) : ''
  const quote = wrap(footnote, 10.5, 190, Math.max(1, Math.min(3, Math.floor((408 - y) / 15))))
  return `
    ${crest(card.characters[0], 50, 96, 44, m)}
    ${line(heading, 90, 10, 138, sub + ' letter-spacing="2"', 81)}
    ${line(person ? card.name : card.characters.join(' / '), 110, 12, 142, attr + ' font-weight="700"', 81)}
    ${body}
    ${rowMarkup}${more}${tagLine}
    ${quote.map((s, i) => line(s, 386 - (quote.length - i - 1) * 15, 10.5, 192, attr, 30)).join('')}
    <path d="M30 397H222" stroke="${m.seal}" stroke-width=".5"/>
    ${line(person || card.manualComment ? '月虹市場' : card.officialCommentSource || 'THBWiki', 411, 9, 146, sub, 30)}
    ${line(String(year), 411, 9, 40, 'text-anchor="end"', 222)}`
}

// Static positions and reflection normals. Only foil tickets allocate a canvas.
const ICE_FACETS = (() => {
  let seed = 29;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rows = 15, cols = 8, pts = [];
  for (let y = 0; y <= rows; y++) {
    pts[y] = [];
    for (let x = 0; x <= cols; x++) {
      pts[y][x] = [
        x * 252 / cols + (x && x < cols ? (rand() - 0.5) * 24 : 0),
        y * 470 / rows + (y && y < rows ? (rand() - 0.5) * 25 : 0)
      ];
    }
  }
  const list = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x], d = pts[y + 1][x + 1];
      for (const p of (rand() > 0.5 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]])) {
        list.push({ p, nx: (rand() - 0.5) * 1.9, ny: (rand() - 0.5) * 1.9, rough: 0.035 + rand() * 0.065 });
      }
    }
  }
  return list;
})();

function renderCrackedIce(canvas, x, y, dpr = Math.min(window.devicePixelRatio || 1, 2)) {
  if (canvas.width !== Math.floor(W * dpr)) { canvas.width = W * dpr; canvas.height = H * dpr; }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  const lx = 126 + x * 170, ly = 235 + y * 280;
  const beam = (px, py) => Math.exp(-Math.pow((px - lx) * 0.006 + (py - ly) * 0.002, 2) * 3);
  for (const fc of ICE_FACETS) {
    const px = (fc.p[0][0] + fc.p[1][0] + fc.p[2][0]) / 3;
    const py = (fc.p[0][1] + fc.p[1][1] + fc.p[2][1]) / 3;
    const dot = (x - fc.nx) ** 2 + (y - fc.ny) ** 2;
    const spec = Math.exp(-dot / fc.rough) * (0.3 + beam(px, py) * 0.7);
    c.beginPath();
    c.moveTo(fc.p[0][0], fc.p[0][1]); c.lineTo(fc.p[1][0], fc.p[1][1]); c.lineTo(fc.p[2][0], fc.p[2][1]);
    c.closePath();
    c.fillStyle = `rgba(${spec > 0.16 ? '255,255,255' : '66,81,103'},${spec > 0.16 ? spec * 0.84 : 0.014})`;
    c.fill();
    c.strokeStyle = `rgba(${spec > 0.27 ? '255,255,255' : '65,79,97'},${0.045 + spec * 0.7})`;
    c.lineWidth = spec > 0.5 ? 0.7 : 0.3;
    c.stroke();
    if (spec > 0.65) {
      c.beginPath(); c.moveTo(fc.p[0][0], fc.p[0][1]); c.lineTo(fc.p[1][0], fc.p[1][1]);
      c.strokeStyle = `rgba(255,255,255,${spec})`; c.lineWidth = 0.9; c.stroke();
    }
  }
}

function serialFor(card) {
  if (card.rarity === 'CH') return 'CH ' + String(Math.floor(rng(card.id)() * 1e8)).padStart(8, '0')
  return card.id.replace(/^sp-/, '').toUpperCase().replace(/(.{4})(?=.)/g, '$1 ')
}

function artwork(card, foil, back, exporting = false) {
  const special = card.rarity === 'CH'
  const m = Object.hasOwn(materials, card.rarity) ? materials[card.rarity] : materials.N
  const id = 'ticket' + ++unique
  const year = years.get(card.works[0]) ?? String(card.works[0] ?? '').toUpperCase()
  const serial = serialFor(card)
  const platePath = special ? 'M0 0H252V470H0Z' : perforations
  const start = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 252 470"
    width="252" height="470" font-family="${serif}" text-anchor="middle" fill="${m.ink}">`
  const paper = `<defs>
    ${gradient(id + 'paper', m.paper)}
    <clipPath id="${id}cut"><path d="${platePath}"/></clipPath>
    <filter id="${id}fiber" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <pattern id="${id}grain" width="84" height="94" patternUnits="userSpaceOnUse">
      <rect width="84" height="94" filter="url(#${id}fiber)"/>
    </pattern>
  </defs>
  <g clip-path="url(#${id}cut)">
    <rect width="252" height="470" fill="url(#${id}paper)"/>
    <rect width="252" height="470" fill="url(#${id}grain)" opacity=".14"/>
    ${foil ? `<rect width="252" height="470" fill="none" stroke="white" stroke-width="5"/>` : ''}
  </g>`
  let ice = ''
  if (foil && exporting) {
    const canvas = document.createElement('canvas')
    renderCrackedIce(canvas, -.14, -.12, 4)
    ice = `<image href="${canvas.toDataURL()}" width="252" height="470" clip-path="url(#${id}cut)"/>`
  } else if (foil) {
    ice = `</svg><canvas class="ticket-ice"></canvas>${start}`
  }
  const contents = back ? archive(card, m, year) :
    special ? characterFront(card, m, id) : spellFront(card, m, id, year)
  return `${start}${paper}${ice}
    <defs>${gradient(id + 'gold', [m.seal, m.metal, m.seal, m.metal, m.seal])}</defs>
    ${plate(card.id, id, m, card.rarity, serial, foil)}
    ${contents}
  </svg>`
}

export function cardFace(card, { foil = false, flip = false } = {}) {
  const attrs = flip ? 'tabindex="0" role="button" aria-pressed="false"' : 'role="img"'
  const label = [card.rarity === 'CH' ? '人物' : card.rarity, card.name, foil && '碎冰', flip && '点击翻面'].filter(Boolean).join('，')
  return `<span class="ticket" data-r="${escape(card.rarity)}" ${attrs} aria-label="${escape(label)}">
    <span class="ticket-tilt" aria-hidden="true"><span class="ticket-spin">
      <span class="ticket-print">${artwork(card, foil, false)}</span>
      ${flip ? `<span class="ticket-print ticket-reverse">${artwork(card, foil, true)}</span>` : ''}
    </span></span>
  </span>`
}

function bindOne(ticket) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const ice = ticket.querySelectorAll('.ticket-ice')
  const restX = -.14, restY = -.12
  let x = restX, y = restY, targetX = x, targetY = y, frame = 0
  const paint = () => {
    frame = 0
    if (!ticket.isConnected) return
    x += (targetX - x) * .24
    y += (targetY - y) * .24
    for (const canvas of ice) renderCrackedIce(canvas, x, y)
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > .002) frame = requestAnimationFrame(paint)
  }
  const aim = (newX, newY) => {
    targetX = newX
    targetY = newY
    if (ice.length && !frame) frame = requestAnimationFrame(paint)
  }
  if (ice.length) paint()
  ticket.addEventListener('pointermove', event => {
    if (reduced.matches) return
    const rect = ticket.getBoundingClientRect()
    const dx = (event.clientX - rect.left) / rect.width - .5
    const dy = (event.clientY - rect.top) / rect.height - .5
    ticket.classList.add('ticket-live')
    ticket.style.setProperty('--ticket-x', 50 + dx * 100 + '%')
    ticket.style.setProperty('--ticket-y', 50 + dy * 100 + '%')
    ticket.style.setProperty('--ticket-rx', -dy * 15 + 'deg')
    ticket.style.setProperty('--ticket-ry', dx * 18 + 'deg')
    aim(dx * 2, dy * 2)
  })
  ticket.addEventListener('pointerleave', () => {
    ticket.classList.remove('ticket-live')
    aim(restX, restY)
  })
  if (!ticket.hasAttribute('aria-pressed')) return
  const turn = () => {
    ticket.setAttribute('aria-pressed', String(ticket.getAttribute('aria-pressed') !== 'true'))
  }
  ticket.addEventListener('click', turn)
  ticket.addEventListener('keydown', event => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      turn()
    }
  })
}

const bound = new WeakSet()
export function bindCards(container) {
  for (const card of container.querySelectorAll('.ticket')) {
    if (!bound.has(card)) {
      bound.add(card)
      bindOne(card)
    }
  }
}

export async function downloadCard(card, { foil = false } = {}) {
  const source = artwork(card, foil, false, true)
  const image = new Image()
  const url = URL.createObjectURL(new Blob([source], {type: 'image/svg+xml'}))
  const canvas = document.createElement('canvas')
  canvas.width = W * 4
  canvas.height = H * 4
  try {
    image.src = url
    await image.decode()
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  } finally {
    URL.revokeObjectURL(url)
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('图片生成失败')
  const link = document.createElement('a')
  link.download = card.name.replace(/[\\/:*?"<>|]/g, '_') + (foil ? '-碎冰' : '') + '.png'
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
