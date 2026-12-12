export const $ = id => document.getElementById(id)
export const html = s => String(s ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[ch])

const paths = {
  pack: 'M5 3h14v18H5zM5 6h14M5 18h14M12 8l1.4 2.5L16 12l-2.6 1.4L12 16l-1.4-2.6L8 12l2.6-1.5z',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15M5 9l4 1m-4 3 4 1m10-5-4 1m4 3-4 1',
  shop: 'M4 11v10h16V11M5 3h14l3 6c0 4-5 4-5 0 0 4-5 4-5 0 0 4-5 4-5 0 0 4-5 4-5 0zM7 9l1-6m4 6V3m5 6-1-6M9 21v-6h6v6',
  trophy:'M6 3h12v5q0 8-6 8T6 8zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-4 0h8M10 7h4',
  stack:'M8 6h12v15H8zM4 17V3h12m-2 7 1.2 2.3L17 13.5l-1.8 1.1L14 17l-1.1-2.4-2-1.1 2-1.2z',
  crystal:'M12 1 3 10l9 13 9-13zM3 10h18M12 1 8 10l4 13 4-13z',
  left:'m15 5-7 7 7 7', right:'m9 5 7 7-7 7',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 17v-6h-1m1-4v.3',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  sound:'M11 4 6 8H2v8h4l5 4zM15 8q4 4 0 8m3-11q7 7 0 14',
  mute:'M11 4 6 8H2v8h4l5 4zM16 9l6 6m0-6-6 6',
  gear:'m10 2-.6 2.2-2 .9-2.2-.7L3 7.7l1.6 1.8v4.7L3 16.3l2.2 3.3 2.2-.7 2 .9L10 22h4l.6-2.2 2-.9 2.2.7 2.2-3.3-1.6-2.1V9.5L21 7.7l-2.2-3.3-2.2.7-2-.9L14 2ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  close:'M5 5l14 14M5 19 19 5',
  heart:'M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6Z',
  box:'M2 10V8q0-4 4-4h12q4 0 4 4v2M3 10v10h18V10M2 10h8v4h4v-4h8M7 4v6m10-6v6',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  check:'m4 12 5 5L20 6',
  star:'M12 1c1 8 4 10 10 11-7 1-9 3-10 11C11 15 8 13 2 12 8 11 11 9 12 1Z',
}
export const icon = name => `<svg aria-hidden="true" class="icon ic-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="${paths[name]}"/></svg>`

// Each sheet has three columns and two rows. A rare work pack uses the
// same artwork as its regular edition with a different crimp and frame.
const sheets = {
  sleeves: ['th06','th07','th08','photo','duel','book'],
  flowers: ['th09','th10','th11','th12','th13','th14'],
  skies: ['th15','th16','th17','th18','th19','th20'],
  prizes: ['foil','gold','super','rare','fighting','portrait'],
}
const covers = new Map(Object.entries(sheets).flatMap(([file, list]) =>
  list.map((id, index) => [id, {file, index}])))
const variants = {extra:'super',hard:'fighting',stage6:'th17',finale:'th20',mega:'rare',side:'photo'}

export function packet(pack) {
  const key = variants[pack.id] ?? (pack.workIds.length===1 && pack.category==='main' ? pack.workIds[0] : pack.id)
  const {file,index} = covers.get(key) ?? {file:'cover',index:-1}
  const title = pack.id === 'base' ? '月虹符卡' : pack.name
  return `<span aria-hidden="true" class="packet tier-${pack.tier}" style="--x:${index%3*50}%;--y:${index>2?100:0}%">
    <span class="wrapper ${index===-1?'torii':''}" style="background-image:url('./art/${file}.webp')"></span>
    <span class="pack-frame"></span><span class="package-name" style="--letters:${Math.max(title.length,4)}">${html(title)}<small>TOUHOU SPELL CARD</small></span>
    <span class="crimp"></span><span class="crimp bottom"></span>
  </span>`
}

export function ornament() {
  const ticks = Array.from({length:96}, (_,i) => `<path transform="rotate(${i*3.75})" d="M0 172v${i%4 ? 3 : 7}"/>`)
  const stars = Array.from({length:8}, (_,i) => `<g transform="rotate(${i*45}) translate(0 -168)"><path fill="#fcf0cf" d="M0-7 4 0 0 7-4 0Z"/><circle r="2" fill="currentColor" stroke="none"/></g>`)
  return `<svg viewBox="-204 -204 408 408" stroke="currentColor" fill="none" stroke-width=".85">
    <circle r="168"/><circle r="180"/><circle r="159" stroke-dasharray="1 4" stroke-width="1.6"/>
    <path opacity=".7" d="M-168 0 0-168 168 0 0 168Z M-119-119H119V119H-119Z"/>
    ${ticks.join('')}${stars.join('')}</svg>`
}

let toastTimer
export function notify(message) {
  const status = $('status')
  status.textContent = message
  status.hidden = false
  status.showPopover?.()
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { status.hidePopover?.(); status.hidden = true }, 3100)
}

export function showInfo(title, markup, type = '') {
  const info = $('info')
  info.className = type
  $('info-body').innerHTML = `<h2 id="info-title">${html(title)}</h2>` + markup
  if (!info.open) info.showModal()
  info.scrollTop = 0
}

export function safeURL(url) {
  try {
    const parsed = new URL(url)
    if (parsed.origin === 'https://thwiki.cc') return html(parsed.href)
  } catch {}
  return 'https://thwiki.cc/符卡列表'
}

export function preference(key, fallback) {
  try { return localStorage.getItem('moonbow:' + key) ?? fallback } catch { return fallback }
}
export function remember(key, value) {
  try { localStorage.setItem('moonbow:' + key, value) } catch {}
}

let audio
export function sound(kind, high = 0) {
  if (preference('mute', '0') === '1' || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const t = audio.currentTime
    if (kind === 'tear') {
      const buffer = audio.createBuffer(1, audio.sampleRate*.36, audio.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i=0; i<samples.length; i++) samples[i]=(Math.random()-.5)*.2*(1-i/samples.length)**2*(.5+.5*Math.cos(i/73))
      const source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(audio.destination)
      source.start()
      return
    }
    const notes = kind === 'reward' ? [587,740,880,1175] : [440,659,880,1109,1318,1760].slice(0,1+high)
    notes.forEach((hz,i) => {
      const osc = audio.createOscillator(), gain = audio.createGain()
      const start = t+i*.075
      osc.frequency.value = hz
      gain.gain.setValueAtTime(.0001,start)
      gain.gain.exponentialRampToValueAtTime(.085,start+.015)
      gain.gain.exponentialRampToValueAtTime(.0001,start+.8)
      osc.connect(gain).connect(audio.destination)
      osc.start(start); osc.stop(start+.81)
    })
  } catch { /* Audio is optional on restricted browsers. */ }
}
