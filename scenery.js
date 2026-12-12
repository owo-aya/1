// Paper theatre. Each layer has its own sizing rule: the circle stays
// round, while the ridgelines can stretch to fit either side of the stage.
function panel(name, size, body, stretch = false) {
  const aspect = stretch ? 'preserveAspectRatio="none"' : ''
  return `<svg class="${name}" viewBox="0 0 ${size}" ${aspect} focusable="false">${body}</svg>`
}

function settingSun() {
  return panel('sun', '160 160', `
    <defs>
      <linearGradient id="sky-red" x2="0" y2="1">
        <stop stop-color="#e54e41"/><stop offset=".8" stop-color="#f89b5f"/>
      </linearGradient>
    </defs>
    <circle cx="80" cy="80" r="76" fill="url(#sky-red)"/>
    <g fill="none" stroke="#c89042" stroke-width=".7">
      <circle cx="80" cy="80" r="84"/><circle cx="80" cy="80" r="87" stroke-dasharray="1 4"/>
    </g>
    <path d="M-8 84h76m-57 5h76M41 112h143m-169 8h96" stroke="#ffe7bc" stroke-width="2"/>
    <g fill="#473237">
      <defs><path id="tern" d="M-20 -6q15 1 21 6Q8 -8 20 -9Q6 -3 3 4l-4 1Q-5 -1 -20 -6"/></defs>
      <use href="#tern" transform="translate(36 35) scale(.52)"/>
      <use href="#tern" transform="translate(78 19) rotate(-11)"/>
      <use href="#tern" transform="translate(123 -11) scale(.65) rotate(10)"/>
      <use href="#tern" transform="translate(107 42) scale(.57) rotate(7)"/>
      <use href="#tern" transform="translate(164 10) scale(.41)"/>
    </g>`)
}

function clouds(side) {
  return panel('clouds '+side, '540 180', `
    <g fill="#fff0d1" opacity=".94">
      <path d="M-4 83h112a6 6 0 0 0 0-12H77a7 7 0 0 1 0-14h114a8 8 0 0 1 0 16h-32a5 5 0 0 0 0 10h53a6 6 0 0 1 0 12H-4Z"/>
      <rect x="38" y="100" width="188" height="4" rx="2"/>
      <rect x="235" y="100" width="40" height="4" rx="2"/>
      <path d="M317 131a7 7 0 0 1 0-14h62a5 5 0 0 0 0-10h-15a6 6 0 0 1 0-12h113a6 6 0 0 1 0 12h-44a5 5 0 0 0 0 10h98a7 7 0 0 1 0 14Z"/>
    </g>
    <g stroke="#ca8d4c" fill="none" opacity=".85" stroke-linecap="round">
      <path d="M0 79h105m-60-26h133M30 90h155m14 0h23M308 121h185m-166 15h85m12 0h12m-51-36h70"/>
      <path d="M343 8h101a4 4 0 0 1 0 8h-26a3 3 0 0 0 0 6h84m-108 5h59m-80-11h21"/>
    </g>`)
}

// Offset semicircles form the seigaiha border on the near slopes.
function waves() {
  const fan = [4, 9, 14, 19, 23].map(r => `M-${r} 0a${r} ${r} 0 0 1 ${r*2} 0`).join('')
  return `<pattern id="sky-waves" width="48" height="24" patternUnits="userSpaceOnUse">
    <path id="sky-fan" d="M-24 0a24 24 0 0 1 48 0${fan}" fill="#292c3c" stroke="#d7a759" stroke-width=".8"/>
    <use href="#sky-fan" x="48"/>
    <use href="#sky-fan" x="24" y="12"/>
    <use href="#sky-fan" y="24"/>
    <use href="#sky-fan" x="48" y="24"/>
    <use href="#sky-fan" x="24" y="36"/>
  </pattern>`
}

function ridge(side) {
  const west = side === 'west'
  const line = west
    ? 'M-5 117L55 142 96 134 147 168 206 152 280 113 343 136 366 133 438 175 476 182 544 221 600 236'
    : 'M-5 106L75 80 122 117 150 109 201 162 281 182 319 161 371 165 430 136 462 154 518 193 600 234'
  const slope = west
    ? 'M-5 253L61 266 108 306 163 315 214 366 269 378 327 411 449 430 522 458'
    : 'M-5 266L49 311 95 341 112 358 231 361 370 358 398 364 423 387 467 425 572 454'
  const pines = west
    ? [[12,276,1.52],[53,283,1.22],[77,309,.94],[121,323,.91],[148,336,.65],[180,349,.53],[201,374,.7],[254,386,.47],[299,412,.52]]
    : [[20,317,1.8],[57,315,1.04],[80,335,1.35],[108,359,.84],[397,366,.51],[415,388,.65],[449,424,.4]]
  return panel('ridge '+side, '600 450', `
    ${west ? `<defs>
      <linearGradient id="sky-far" x2="0" y2="1">
        <stop stop-color="#b75d5b"/><stop offset=".53" stop-color="#ffdfa9"/>
      </linearGradient>
      <linearGradient id="sky-mid" x2="0" y2="1">
        <stop stop-color="#79455b"/><stop offset=".57" stop-color="#cd8580"/><stop offset=".83" stop-color="#fee0b1"/>
      </linearGradient>
      <linearGradient id="sky-near" x2="0" y2="1">
        <stop stop-color="#3c3c55"/><stop offset=".8" stop-color="#806075"/>
      </linearGradient>
      ${waves()}
      <path id="sky-cedar" d="M0 -108L-6 -82 -3 -85 -11 -68 -5 -71 -15 -51 -9 -54 -21 -37 -12 -41 -25 -20 -12 -24 -28 -5 -2 -11 -2 4H2V-11L27 -6 12 -24 25 -19 11 -41 20 -36 9 -55 15 -51 4 -71 11 -68 3 -85 7 -82Z"/>
    </defs>` : ''}
    <path fill="url(#sky-far)" opacity=".6" d="${line}V451H-5Z"/>
    <path fill="url(#sky-mid)" d="M-5 136L42 179 85 163 183 221 227 239 278 227 323 195 359 215 438 261 519 266 604 300V451H-5Z"/>
    <g fill="#fff0cb" opacity=".55">
      <path d="M159 258h216l-64 5H184zm229-9h51l27 3h-90zm-148 29h287l19 5H282z"/>
      <path d="M8 205h136l76 7H63z"/>
    </g>
    <path fill="url(#sky-near)" d="M-5 181L25 190 133 234 144 253 188 270 249 312 333 320 360 312 445 348 478 371 600 390V451H-5Z"/>
    <path fill="#ffdfae" opacity=".64" d="M258 337h190l71 7H358zm38 14h127l60 7H360zm163 20h68l43 4h-97z"/>
    <g fill="#302f40">
      ${pines.map(([x,y,s])=>`<use href="#sky-cedar" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}
      <path d="${slope}V456H-5Z"/>
    </g>
    <path d="${slope}" fill="none" stroke="#dea558" stroke-width="2"/>
    <path d="M-5 361Q59 329 156 402T406 455H-5Z" fill="url(#sky-waves)" stroke="#ffcb7c" stroke-width="2" opacity=".63"/>
    <path d="M-5 371Q59 339 156 412T406 465" fill="none" stroke="#ffd495" stroke-width="1.5"/>
  `, true)
}

function gate() {
  const pillar = `<g id="sky-post">
    <path d="M65 49h15L71 225H49Z" fill="#bb3021"/>
    <path d="M77 50h5l-9 175h-7Z" fill="#722832"/>
    <path d="M61 47h25v9H61ZM46 215h31v19H46Zm-4 17h39v5H42Z" fill="#352d38"/>
    <path d="M62 54h22M47 215h29M47 220h29" stroke="#edbd66" stroke-width="2"/>
  </g>`
  return panel('gate', '320 240', `
    <g fill="#be3327">
      <path d="M14 24Q160 60 306 24l-8 16Q160 70 22 40Z"/>
      <path d="M32 77H288V88H32Z"/>
      ${pillar}
      <use href="#sky-post" transform="translate(320 0) scale(-1 1)"/>
    </g>
    <path d="M0 8Q160 49 320 8L308 25Q160 62 12 25Z" fill="#2e2b3a"/>
    <path d="M4 8Q160 49 316 8M15 26Q160 62 305 26M31 77H289" stroke="#efb654" stroke-width="2" fill="none"/>
    <path fill="#4e2931" d="M32 87H288V91H32Z"/>
    <rect x="147" y="45" width="26" height="38" fill="#3a2f3a" stroke="#e29f48" stroke-width="3"/>
    <path fill="#ffcd78" d="M160 51l3 9 6 4-6 3-3 9-3-9-6-3 6-4Z"/>
    <path fill="none" d="M77 93q83 42 166 0" stroke="#703633" stroke-width="4"/>
    <path fill="none" d="M77 92q83 42 166 0" stroke="#ecac50" stroke-width="3" stroke-dasharray="4 2"/>
    ${[105,132,160,188,215].map(x=>`<path fill="#fff4cd" d="M${x} ${114-(x-160)**2/330}h6l-6 11h5l-10 13 2-9h-5Z"/>`).join('')}
  `)
}

// A blossom is five rotations of a notched petal around a ring of stamens.
function bough(side) {
  const west = side === 'west'
  const blossoms = [
    [24,112,1.1],[43,85,1.3],[87,77,.78],[57,59,.68],[112,69,.87],
    [141,57,.6],[157,43,1],[178,38,.73],[212,38,.52],[229,20,.74],
    [264,11,.63],[298,16,.43],[342,27,.42],[69,121,.7],[54,135,.51],
    [101,116,.94],[130,131,.61],[159,151,.41],[82,164,.58],[10,164,1],
    [25,152,.44],[187,74,.55],[132,93,.54],[247,58,.49],[305,41,.39],
  ]
  const inks=['#c73840','#fa967d','#fff8dd','#e9504a']
  return panel('bough '+side, '420 204', `
    ${west ? `<defs>
      <g id="sky-blossom">
        ${Array.from({length:5},(_,i)=>`<g transform="rotate(${72*i})">
          <path fill="currentColor" d="M0 0Q-18 -17 -5 -23l5 4 4-4C17 -21 12 -8 0 0"/>
          <path d="M0 0v-12M0 -3l-4 -5" stroke="#9a3739" stroke-width=".8" fill="none"/>
          <circle cy="-11" r="1.2" fill="#f1be62"/>
        </g>`).join('')}
        <circle r="4" fill="#ebaa45"/>
      </g>
    </defs>` : ''}
    <g fill="#432e37">
      <path d="M-2 70L38 77 111 56 142 50 167 24 222 5 268 -10 288 -8 258 4 177 33 154 53 132 65 108 67 70 85 18 87 -2 101Z"/>
      <path d="M53 80l63 14 26-12 28-25-30 31-21 11-40-4 26 16 39 23 35 21-45-20-58-29-26-17-19 42 9-38z"/>
      <path d="M70 98l17 41-10 44 4-43-23-43zM179 31l27 6 42 20 35-2-37 5-40-19-32-6zM228 11l63 2 38 12 49-1-51 5-39-12-64-2Z"/>
      <path d="M14 85l3 48-11 47 5-54-9-44zM193 38l-10 34 28 17-32-15 7-41zM276 15l30 28-36-26Z"/>
    </g>
    <g fill="none" stroke="#c7844c" stroke-width="1.3">
      <path d="M0 83L38 80 110 62 139 55 172 28 230 5M71 99l38 18 30 15"/>
    </g>
    ${blossoms.map(([x,y,s],i)=>`<use href="#sky-blossom" color="${inks[(i+(west?0:1))%4]}" transform="translate(${x} ${y}) rotate(${i*37}) scale(${s})"/>`).join('')}`)
}

export function landscape() {
  return [
    settingSun(), clouds('west'), clouds('east'),
    ridge('west'), ridge('east'), gate(), bough('west'), bough('east'),
  ].join('')
}
