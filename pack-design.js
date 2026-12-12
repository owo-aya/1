// Wooden-block prints, drawn directly in the 252 × 384 coordinates of a sleeve.
// Each work keeps its own silhouette in both the regular and rare editions.
const themes = {
  //                 Night sky, sunrise,   distant ridge, foreground, key plate
  shrine: ['#a70c23', '#f5542f', '#df4737', '#a31e25', '#541325'],
  ruby:   ['#481834', '#cc2841', '#bd3544', '#771d37', '#32122c'],
  cherry: ['#942e57', '#f7adc0', '#db7e95', '#ae4465', '#652348'],
  night:  ['#10173c', '#575c9d', '#665f9e', '#353869', '#141936'],
  jade:   ['#0b4552', '#5ab9a1', '#55a398', '#24676e', '#112e42'],
  amber:  ['#8e341e', '#f4ac52', '#d28a3c', '#b85227', '#63222a'],
  moss:   ['#245548', '#b4bc6a', '#87a76d', '#497552', '#12393c'],
  plum:   ['#331a51', '#b06da4', '#8c6098', '#5c386f', '#291b41'],
  ocean:  ['#15376a', '#73bcdf', '#518dc7', '#215292', '#102447'],
  flame:  ['#481329', '#f77c46', '#d35e38', '#a02929', '#31121b'],
  gold:   ['#683712', '#eab655', '#e49837', '#955724', '#432217'],
  pearl:  ['#674480', '#88d8ea', '#589aaf', '#565386', '#2b244d'],
  ink:    ['#191828', '#63506b', '#594561', '#36314f', '#12111e'],
}

const works = {
  base: ['shrine', 'gate'], th06: ['ruby', 'keep'], th07: ['cherry', 'blossom'],
  th08: ['night', 'bamboo'], photo: ['jade', 'lens'], duel: ['amber', 'storm'],
  book: ['moss', 'pages'], th09: ['amber', 'bloom'], th10: ['moss', 'gate'],
  th11: ['flame', 'fire'], th12: ['ocean', 'boat'], th13: ['jade', 'pagoda'],
  th14: ['ruby', 'inverted'], th15: ['night', 'orbit'], th16: ['pearl', 'frost'],
  th17: ['plum', 'horns'], th18: ['jade', 'rainbow'], th19: ['flame', 'fox'],
  th20: ['gold', 'blossom'], side: ['ocean', 'lens'], fighting: ['ruby', 'storm'],
  rare: ['ocean', 'star'], extra: ['night', 'crescent'], stage6: ['ocean', 'ring'],
  hard: ['night', 'storm'], super: ['plum', 'bloom'], mega: ['plum', 'cards'],
  finale: ['plum', 'eclipse'], gold: ['gold', 'crown'], foil: ['pearl', 'prism'],
  portrait: ['ink', 'fan'],
}

const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('')
const path = (d, fill = 'var(--key)') => `<path d="${d}" fill="${fill}"/>`
const group = (transform, contents) => `<g transform="${transform}">${contents}</g>`
const centered = contents => group('translate(126 148)', contents)
const gold = 'var(--leaf)', cream = '#fff4cf', ink = 'var(--key)'
const outline = (d, color = gold, width = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`
const spokes = (n, draw) => repeat(n, i => group(`rotate(${i * 360 / n})`, draw(i)))

function blossom(x, y, r, turn = 0) {
  const petals = spokes(5, () => '<path d="M0-1Q-8-6-3-11L0-9L3-11Q8-6 0-1Z"/>')
  return group(`translate(${x} ${y}) rotate(${turn}) scale(${r / 11})`,
    `<g fill="${cream}" stroke="#ffc68b" stroke-width=".55">${petals}</g><circle r="3.4" fill="#d56457"/><circle r="1.6" fill="${gold}"/>`)
}

function sprig() {
  return path('M-5 38Q19 56 41 47Q31 52 22 53L47 64L72 58L50 68L72 84Q36 65 5 61L24 83L-5 65Z') +
    blossom(22, 70, 14) + blossom(42, 54, 10, 35) + blossom(59, 78, 8, 15) +
    path('M77 64q5-8 11-5q-2 6-11 5M34 97q1-7 6-9q4 8-6 9M12 92q11 1 12 10q-9 0-12-10', cream)
}

const clouds = path('M0 108H51a4 4 0 0 1 0 8H37a3 3 0 0 0 0 6h42a3 3 0 0 1 0 6H0ZM252 83H206a3 3 0 0 0 0 6h15a3 3 0 0 1 0 6h-40a3 3 0 0 0 0 6h71Z', gold) +
  outline('M0 132h55M7 104h26M248 105h-40M241 78h-44M191 78h-6', cream)

const moon = `<circle cx="126" cy="141" r="90" fill="none" stroke="${gold}" stroke-width="1.3"/>
  <circle cx="126" cy="141" r="86" fill="none" stroke="${gold}" stroke-dasharray="1 2.8" stroke-width="1.8"/>
  <circle cx="126" cy="141" r="82" fill="${cream}"/>`

const ridges = path('M0 140 18 151 29 148 59 174 91 163 112 169 143 149 152 151 164 143 200 172 222 149 238 154 252 146V276H0Z', 'var(--ridge)') +
  path('M18 151 48 175 26 160 3 177ZM91 163 109 178 88 169 61 187ZM143 149 122 174 144 156 151 163 164 148 189 178 159 156 154 170 141 165 96 197ZM222 149 185 190 207 174 215 180Z', gold) +
  path('M0 156 19 179 36 176 83 203 114 196 130 189 171 202 204 188 252 153V277H0Z', 'var(--land)') +
  outline('M0 174L18 188 32 185 76 203M177 207 198 198 215 196 252 172M248 182 219 206 190 212M12 205l33 2m-21-5h18', gold, 1.1) +
  path('M0 212Q35 209 76 230Q104 244 147 228Q209 204 252 218V384H0Z')

function gate() {
  const pillar = path('M68 120H84L79 239H60Z') +
    path('M70 120H81L76 228H63Z', '#c51d19') +
    path('M70 120H72L65 221H63ZM62 218H80V221H62Z', gold) +
    path('M59 222H80V236H59ZM55 236H85V242H55Z')
  return pillar + group('translate(252 0) scale(-1 1)', pillar) +
    path('M36 96Q126 114 216 96L208 110Q126 127 44 110Z') +
    path('M46 110Q126 123 206 110L200 120Q126 134 52 120Z', '#c5221b') +
    outline('M47 110Q126 124 205 110', gold, 1.5) +
    path('M46 139H206V150H46ZM117 119H135V144H117Z') +
    path('M50 141H202V147H50Z', '#d22a20') +
    path('M116 118H136V143H116Z', gold) + path('M118 120H134V141H118Z') +
    path('M126 123 130 130 126 137 122 130Z', gold) +
    outline('M80 151Q126 181 172 151', ink, 3.3) +
    outline('M80 150Q126 179 172 150', gold, 1.8) +
    [[91,158],[108,164],[125,166],[142,164],[159,158]].map(([x,y]) =>
      path(`M${x} ${y}l5 3-4 4 3 4-6 6 1-6-3-3 5-4Z`, cream)).join('') +
    path('M96 230H156L216 278H36Z', 'var(--land)') +
    repeat(7, i => outline(`M${96 - i * 7} ${232 + i * 5}h${60 + i * 14}`, gold, 1.4)) +
    sprig() + group('translate(252 290) scale(-1 -.83)', sprig())
}

function keep() {
  const tower = path('M-17 0L-17-57H-27L-8-89L0-123L9-89L27-57H17V0Z') +
    path('M-9-43h5v14h-5ZM4-43h5v14H4ZM-3-80h6v11h-6Z', gold)
  const bat = path('M-18-7Q-7-9-2-3L0-7L2-3Q7-9 18-7Q11-3 11 4Q4 2 0 10Q-4 2-11 4Q-11-3-18-7Z')
  return path('M45 228V182H207V228ZM80 191L126 143L172 191Z') +
    group('translate(71 231) scale(.94)', tower) + group('translate(181 231) scale(.94)', tower) +
    group('translate(126 215) scale(1.21)', tower) +
    group('translate(72 97) rotate(-14) scale(.9)', bat) + group('translate(181 91) rotate(20)', bat) +
    path('M114 235V206Q126 185 138 206V235Z', gold) + outline('M126 197V235', ink, 3)
}

function sakura() {
  const crown = 'M28 170Q11 148 37 136Q30 107 64 104Q58 84 87 82Q105 47 144 77Q180 62 187 97Q226 97 217 123Q248 147 221 162Q176 157 137 150Q84 160 28 170Z'
  return path(crown, 'var(--land)') +
    path('M65 236Q108 220 123 187Q96 158 53 148Q93 147 123 164Q112 131 78 104Q116 124 134 165Q162 156 178 111Q172 140 163 150L208 135Q136 171 144 195Q143 221 198 235Z') +
    [[44,141,14],[61,118,13],[79,94,13],[109,82,16],[144,89,16],[171,91,10],[197,111,16],[211,141,10],[150,123,14],[92,136,11],[121,111,9],[48,192,6],[184,177,8]].map(([x,y,r], i) => blossom(x,y,r,i*12)).join('')
}

function bamboo() {
  const stem = outline('M0 196V0', ink, 8) +
    outline('M-5 54h10M-5 113h10M-5 160h10', gold, 2) +
    path('M0 55Q24 17 57 28Q36 32 0 55M0 55Q28 29 48 57Q34 51 0 55M0 55Q-19 26-28 21Q-14 50 0 55M0 113Q7 77 39 71Q8 94 0 113')
  return group('translate(29 40) rotate(-12)', stem) + group('translate(218 35) scale(-1 1) rotate(-9)', stem) +
    path('M71 225Q69 178 120 185Q117 169 130 160Q109 143 103 108Q127 113 139 157Q136 119 152 100Q167 124 149 159Q170 162 171 184Q165 191 145 192L156 225Z') +
    `<circle cx="152" cy="173" r="3" fill="${gold}"/><circle cx="70" cy="207" r="10" fill="${ink}"/>`
}

function pagoda() {
  const eave = path('M-78 0Q-35 0 0-35Q35 0 78 0L61 12H-61Z') +
    path('M-46 9H46V39H-46Z') + outline('M-45 13H45M-70 4H70', gold, 2) +
    repeat(6,i => path(`M${-34 + i * 13} 17h5v12h-5Z`,gold))
  return path('M126 54L132 118H120Z') + repeat(3, i =>
    group(`translate(126 ${116 + i * 39}) scale(${.6 + i * .24})`,eave))
}

const petals = (n, shape) => spokes(n, () => path(shape))
const storm = path('M148 65L58 169H109L88 235L194 122H140Z') +
  path('M132 104L88 155H125L112 189L166 135H127Z', gold)
const star = spokes(8, i => path(i%2 ? 'M0 0L-9-24L0-47L9-24Z' : 'M0 0L-15-26L0-70L15-26Z')) +
  path('M0-38L8-9L38 0L8 9L0 38L-8 9L-38 0L-8-9Z',gold)

const scenes = {
  gate:gate(), keep:keep(), blossom:sakura(), bamboo:bamboo(),
  pagoda:pagoda(), inverted:group('translate(252 294) rotate(180)', pagoda()),
  storm:storm + path('M71 98L47 162H27ZM190 160L180 220L221 155Z'),
  pages: path('M43 108Q83 103 126 129Q166 103 209 108V219Q165 207 126 233Q85 207 43 219Z') +
    outline('M53 119Q87 117 126 141Q164 117 199 119V204Q163 199 126 221Q89 199 53 204ZM126 141V220', gold, 3) +
    repeat(4,i => outline(`M65 ${137+i*14}q26 0 48 13M139 ${150+i*14}q22-13 48-13`, gold, 2)),
  lens: path('M50 124H91L102 105H150L162 124H202V216H50ZM64 111H83V124H64Z') +
    `<circle cx="126" cy="167" r="33" fill="none" stroke="${gold}" stroke-width="6"/><circle cx="114" cy="154" r="9" fill="${cream}"/>` +
    outline('M54 144H92M160 144H199', gold,3),
  boat: path('M125 58V190H119ZM52 185H212L177 224H86ZM113 75Q93 132 114 174H51Q32 137 113 75ZM134 93Q146 130 134 174H195Q204 132 134 93Z') +
    outline('M83 200H183M94 211H172',gold,2),
  bloom: centered(petals(12,'M0-6Q-30-45 0-70Q30-45 0-6') + `<circle r="25" fill="${gold}"/><circle r="16" fill="${ink}"/>`),
  frost: centered(spokes(6, () => outline('M0 0V-70M-19-58L0-41L19-58M-15-33L0-19L15-33', ink, 7))),
  orbit: centered(`<circle r="40" fill="${ink}"/><ellipse rx="79" ry="23" transform="rotate(-35)" stroke="${ink}" fill="none" stroke-width="6"/>` +
    path('M-54-54L-49-43L-38-38L-49-33L-54-22L-59-33L-70-38L-59-43Z')),
  fan: centered(spokes(13, () => path('M0-4L-12-57L0-67L12-57Z')) + `<circle r="22" fill="${gold}"/>`),
  fire: path('M124 242Q26 222 77 131Q79 157 94 161Q89 122 134 65Q115 121 164 142L175 115Q232 225 124 242Z') +
    path('M126 222Q87 208 119 165Q121 175 138 188L145 164Q171 208 126 222Z',gold),
  fox: path('M76 153L58 83L104 116Q126 109 148 116L194 83L176 153Q202 184 126 225Q50 184 76 153Z') +
    path('M82 153Q104 153 114 173Q95 176 82 153ZM170 153Q148 153 138 173Q157 176 170 153ZM115 189H137L126 200Z',gold),
  rainbow: ['#ba2442','#eb752e','#d5a03c','#469569','#417fa3','#694b9c'].map((c,i) =>
    outline(`M${29+i*11} 202a${97-i*11} ${97-i*11} 0 0 1 ${194-i*22} 0`,c,10)).join(''),
  horns: path('M126 224L99 209L81 177L93 152Q42 133 64 66Q68 120 114 106L126 127L138 106Q184 120 188 66Q210 133 159 152L171 177L153 209Z') +
    path('M95 154L117 165L113 173L101 168ZM157 154L135 165L139 173L151 168ZM126 192L112 182H140Z',gold),
  star:centered(star),
  crescent: path('M127 78A68 68 0 1 0 195 154A55 55 0 0 1 127 78Z') +
    group('translate(147 123) scale(.51)',star),
  ring: centered(petals(6,'M0-69L30-40L0-12L-30-40ZM0-50L-11-40L0-30L11-40Z')),
  cards: centered(repeat(3, i => group(`rotate(${(i-1)*26} 0 60)`,
    `<rect x="-33" y="-55" width="66" height="110" fill="${ink}" stroke="${gold}" stroke-width="3"/>
    <rect x="-25" y="-47" width="50" height="94" fill="none" stroke="${gold}"/>` +
    path('M0-27L16 0L0 27L-16 0Z',gold)))),
  eclipse: centered(spokes(12, () => path('M-6-53L0-75L6-53Z')) +
    `<circle r="49" fill="${ink}"/><circle r="32" fill="${gold}"/><circle r="27" fill="${ink}"/>`),
  crown: path('M72 191L50 99L98 135L126 83L154 135L202 99L180 191ZM72 199H180V212H72Z') +
    path('M126 124L142 158L126 181L110 158ZM78 141L97 160L90 179ZM174 141L155 160L162 179Z',gold),
  prism: path('M51 131L88 90H164L201 131L126 216Z') +
    outline('M51 131H201M88 90L99 131L126 216L153 131L164 90M99 131L126 90L153 131',gold,4) +
    path('M169 163L175 181L194 187L175 193L169 211L163 193L144 187L163 181Z',cream),
}

const glints = [[24,57,4],[62,76,2],[186,60,6],[220,68,2],[24,140,5],[99,48,3],[236,124,6],[55,237,3],[199,201,4]].map(([x,y,r]) =>
  path(`M${x-r} ${y}l${r*.7} ${-r*.3}L${x} ${y-r*1.45}l${r*.3} ${r*1.15}L${x+r} ${y}l${-r*.7} ${r*.3}L${x} ${y+r*1.45}l${-r*.3} ${-r*1.15}Z`, cream)).join('')

const border = outline('M10 33H242V351H10ZM15 51Q27 51 27 38H225Q225 51 237 51V333Q225 333 225 346H27Q27 333 15 333Z',gold,1.4) +
  path('M14 37H24L14 47ZM238 37H228L238 47ZM14 347H24L14 337ZM238 347H228L238 337Z',gold) +
  outline('M15 276H109L115 270H137L143 276H237M19 280H110L116 274H136L142 280H233',gold) +
  path('M126 265L132 272L126 279L120 272Z',gold)

// One path for the 48 lines of foil, including across a full catalog of packs.
const rays = path(repeat(48, i => {
  const angle = Math.PI * i / 24
  const point = (r, t) => `${(126 + r*Math.sin(t)).toFixed(1)} ${(141 + r*Math.cos(t)).toFixed(1)}`
  return `M${point(92,angle)}L${point(166,angle-.01)}L${point(166,angle+.01)}Z`
}), gold)
const goldTrim = outline('M5 27H247V357H5Z',gold,3)

export function packet(pack) {
  const key = pack.category === 'main' && pack.workIds?.length === 1 ? pack.workIds[0] : pack.id
  const [palette, scene] = Object.hasOwn(works, key) ? works[key] : works.base
  const [sky, sunrise, ridge, land, shade] = themes[palette]
  const title = pack.id === 'base' ? '月虹符卡' : pack.name
  const name = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const tier = ['base','normal','blue','purple','gold'].includes(pack.tier) ? pack.tier : 'base'
  const premium = ['blue','purple','gold'].includes(tier)
  return `<span aria-hidden="true" class="packet tier-${tier}"
      style="--sky:${sky};--sunrise:${sunrise};--ridge:${ridge};--land:${land};--key:${shade}">
    <svg class="sleeve-print" viewBox="0 0 252 384" text-anchor="middle" preserveAspectRatio="none">
      <g opacity=".5">${rays}</g>${moon}${clouds}${ridges}${scenes[scene]}${glints}
      ${path('M0 264H252V384H0Z')}${border}${premium ? goldTrim : ''}
      <text x="127" y="317" font-size="${Math.min(34,196/title.length)}" letter-spacing="1.2" font-weight="700" fill="${cream}">${name}</text>
      <text x="127" y="336" font-size="8.5" font-weight="600" letter-spacing="2.6" font-family="Georgia, serif" fill="${gold}">TOUHOU SPELL CARD</text>
    </svg>
    <span class="crimp"></span><span class="crimp bottom"></span>
  </span>`
}
