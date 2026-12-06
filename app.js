import {
  PACKS, CATEGORIES, RARITIES, EXCHANGE_COST, ECHO_VALUE,
  normalizeSave, packOdds, openPack, revealCards, redeemCard,
} from './game.js'

const $ = id => document.getElementById(id)
const html = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character])
const packById = new Map(PACKS.map(pack => [pack.id, pack]))
const SAVE_KEY = 'gensou-spellcard-gallery:v1'
const PAGE_SIZE = 24
const opening = $('opening')
const info = $('info')
let allCards = []
let cardsById = new Map()
let cardsByPack = new Map()
let save
let filter = 'all'
let page = 0
let openingTimer
let statusTimer
let unavailableStorage = false

function notify(message) {
  const status = $('status')
  status.textContent = message
  status.hidden = false
  clearTimeout(statusTimer)
  statusTimer = setTimeout(() => { status.hidden = true }, 3800)
}

function persist(next) {
  save = next
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save))
  } catch {
    if (!unavailableStorage) notify('当前浏览器无法写入存档，刷新会丢失本次进度。')
    unavailableStorage = true
  }
  renderCounters()
}

function hasPending() {
  return save.pending?.results.some(result => !result.revealed) ?? false
}

function countOwned(cards) {
  return cards.filter(card => save.owned[card.id]).length
}

function renderCounters() {
  $('balance').textContent = save.echoes
  $('nav-owned').textContent = Object.keys(save.owned).length
}

function packet(pack, size = '') {
  return `<div class="packet ${size}" data-theme="${pack.id}">
    <div class="packet-cap"></div>
    <div class="packet-body">
      <span class="packet-corner one"></span><span class="packet-corner two"></span>
      <div class="packet-brand">幻 想 符 卡 册</div>
      <div class="packet-emblem"><span>${pack.mark}</span></div>
      <b>${pack.name}</b>
      <span class="packet-foot">符卡包 · 3 张</span>
    </div>
  </div>`
}

function renderHero() {
  const pack = packById.get(save.packId)
  const cards = cardsByPack.get(pack.id)
  const count = countOwned(cards)
  $('hero').dataset.theme = pack.id
  $('hero-category').textContent = CATEGORIES[pack.category] + '符卡包'
  $('hero-title').textContent = pack.name
  $('hero-description').textContent = pack.description
  $('hero-pack').innerHTML = packet(pack, 'packet-large')
  $('hero-progress').innerHTML = `<strong>${count}</strong> / ${cards.length} 张已收录`
  $('hero-meter').max = cards.length
  $('hero-meter').value = count
  $('draw').innerHTML = hasPending()
    ? '继续翻卡 <span aria-hidden="true">↗</span>'
    : '撕开卡包 <span aria-hidden="true">↗</span>'
  $('draw-note').textContent = hasPending()
    ? `还有一包${packById.get(save.pending.packId).name}待翻开`
    : '每包 3 张符卡 · 免费开启'
}

function renderPacks({ renderFilters = false } = {}) {
  if (renderFilters) $('pack-filters').innerHTML = Object.entries(CATEGORIES).map(([id, label]) =>
    `<button type="button" data-category="${id}" aria-pressed="${id === filter}">${label}</button>`).join('')
  $('pack-list').innerHTML = PACKS.filter(pack => filter === 'all' || pack.category === filter).map(pack => {
    const cards = cardsByPack.get(pack.id)
    return `<button class="pack-tile" type="button" data-pack="${pack.id}" data-theme="${pack.id}" aria-pressed="${pack.id === save.packId}">
      <div class="tile-cover" aria-hidden="true"><span class="tile-orbit"></span><span class="tile-motif">${pack.mark}</span><i>✦</i></div>
      <div class="tile-text"><b>${pack.name}</b><small>${CATEGORIES[pack.category]} · ${countOwned(cards)} / ${cards.length} 已收录</small></div>
      <span class="tile-arrow" aria-hidden="true">↗</span>
    </button>`
  }).join('')
}

function renderRoute() {
  if (!save) return
  const archive = location.hash === '#archive'
  $('pack-view').hidden = archive
  $('archive-view').hidden = !archive
  $('nav-packs').setAttribute('aria-current', archive ? 'false' : 'page')
  $('nav-archive').setAttribute('aria-current', archive ? 'page' : 'false')
  if (archive) renderArchive()
  else {
    renderHero()
    renderPacks()
  }
}

function badge(rarity) {
  return `<span class="rarity" data-rarity="${rarity}">${rarity}</span>`
}

function spellPattern(card, mark) {
  const seed = Number.parseInt(card.id.split('-')[1].slice(0, 8), 16)
  const points = 8 + seed % 5
  const rotation = seed % 45
  const spokes = Array.from({ length: points }, (_, i) => {
    const angle = rotation + i * 360 / points
    const radius = (seed >>> (i % 20) & 1) ? '.48' : '.61'
    return `<em style="--angle:${angle.toFixed(2)}deg;--radius:${radius}"></em>`
  }).join('')
  return `<div class="card-symbol" aria-hidden="true"><i></i>${spokes}<b>${mark}</b></div>`
}

function cardFace(card, extra = '') {
  const pack = packById.get(card.packId)
  return `<div class="card-face" data-theme="${pack.id}" data-rarity="${card.rarity}">
    <div class="card-top">${badge(card.rarity)}${extra || `<span>${card.edition ?? pack.name}</span>`}</div>
    ${spellPattern(card, pack.mark)}
    <div class="card-words"><strong>${html(card.name)}</strong><small>${html(card.characters.join(' · '))}</small></div>
    <div class="card-edge" aria-hidden="true"></div>
  </div>`
}

function archiveCard(card) {
  const count = save.owned[card.id] ?? 0
  return `<button type="button" class="archive-card ${count ? '' : 'unowned'}" data-card="${card.id}"
    aria-label="${html(card.name)}，${card.rarity}，${count ? `已入册 ${count} 张` : '未收录'}">
    ${cardFace(card, `<span>${count ? `×${count}` : '未收录'}${card.edition ? ' · 典藏' : ''}</span>`)}
  </button>`
}

function renderArchive() {
  const query = $('search').value.trim().toLocaleLowerCase()
  const pack = $('archive-pack').value
  const rarity = $('archive-rarity').value
  const onlyOwned = $('owned-only').checked
  const matches = allCards.filter(card =>
    (!onlyOwned || save.owned[card.id]) && (!pack || card.packId === pack) &&
    (!rarity || card.rarity === rarity) && (!query ||
      [card.name, card.originalName, ...card.characters, card.sources[0].work].some(
        value => value.toLocaleLowerCase().includes(query))))
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
  page = Math.min(page, pages - 1)
  $('archive-total').textContent = `已收录 ${Object.keys(save.owned).length} / ${allCards.length} 张 · 已开启 ${save.packsOpened} 包`
  $('archive-grid').innerHTML = matches.length
    ? matches.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(archiveCard).join('')
    : '<div class="empty"><b>这里还没有符卡</b><p>试试更换筛选条件，或开一包收录新卡。</p><a class="secondary" href="#packs">去开卡包</a></div>'
  $('pagination').hidden = pages === 1
  $('prev-page').disabled = page === 0
  $('next-page').disabled = page + 1 === pages
  $('page-number').textContent = `${page + 1} / ${pages}`
}

function showInfo(markup) {
  $('info-body').innerHTML = markup
  if (!info.open) info.showModal()
}

function sourceUrl(url) {
  try {
    const target = new URL(url)
    if (target.protocol === 'https:' && target.hostname === 'thwiki.cc') return html(target.href)
  } catch {}
  return 'https://thwiki.cc/符卡列表'
}

function showCard(card) {
  const owned = save.owned[card.id] ?? 0
  const cost = EXCHANGE_COST[card.rarity]
  const sourceRows = card.sources.map(source => {
    const entries = [...new Set([source.stage, source.context, source.number || source.scene]
      .filter(value => value && value !== '/'))]
    return `<li><a href="${sourceUrl(source.url)}" target="_blank" rel="noopener">${html(source.work)} ↗</a>
      <span>${html(entries.join(' · '))}</span></li>`
  })
  showInfo(`<div class="card-detail"><div class="detail-preview">${cardFace(card)}</div><div>
    <p class="detail-label">${card.edition ?? '符卡档案'}</p>
    <h2>${html(card.name)}</h2>
    <p class="original-name" lang="ja">${html(card.originalName)}</p>
    <dl><dt>使用者</dt><dd>${html(card.characters.join(' · '))}</dd>
    <dt>收藏</dt><dd>${owned ? `已入册 ×${owned}` : '未收录'}</dd></dl>
    <h3>出现场合</h3><ul class="source-list">${sourceRows.join('')}</ul>
    <a class="text-button" href="${sourceUrl(card.wiki)}" target="_blank" rel="noopener">THBWiki 符卡条目 ↗</a>
    ${owned ? '' : `<button type="button" class="primary redeem" id="redeem" ${save.echoes < cost ? 'disabled' : ''}>兑换 · ${cost} 余响</button>`}
    ${!owned && save.echoes < cost ? `<p class="missing-echoes">还差 ${cost - save.echoes} 余响</p>` : ''}
    </div></div>`)
  $('redeem')?.addEventListener('click', () => {
    const next = redeemCard(save, card)
    if (next === save) return
    persist(next)
    if (location.hash === '#archive') renderArchive()
    else renderHero()
    showCard(card)
    $('close-info').focus()
  })
}

function showOdds() {
  const pack = packById.get(save.packId)
  const odds = packOdds(cardsByPack.get(pack.id))
  showInfo(`<h2>${pack.name} · 掉率</h2><p>每张独立抽取。一包共 3 张。</p>
    <dl class="odds-list">${RARITIES.map(tier => `<div><dt>${badge(tier)}</dt>
    <dd>${Number(odds[tier].toFixed(2))}%</dd></div>`).join('')}</dl>
    <p class="detail-note">抽到同一张卡会保留副本，并获得相应稀有度的余响。</p>`)
}

function showExchange() {
  showInfo(`<h2>余响兑换</h2><p>开到重复符卡时会获得余响。打开图鉴里还未收录的卡，可以兑换指定卡片。</p>
    <dl class="odds-list">${RARITIES.map(tier => `<div><dt>${badge(tier)}</dt>
    <dd>重复 +${ECHO_VALUE[tier]} · 兑换 ${EXCHANGE_COST[tier]}</dd></div>`).join('')}</dl>`)
}

function showOpening(animate, packId = save.packId) {
  if (!hasPending()) persist(openPack(save, packId, cardsByPack.get(packId)))
  if (!opening.open) opening.showModal()
  renderHero()
  const pack = packById.get(save.pending.packId)
  $('opening').dataset.theme = pack.id
  $('opening-title').textContent = `${pack.name}符卡包`
  clearTimeout(openingTimer)
  if (!animate) {
    renderReveal()
    return
  }
  $('opening-caption').textContent = '正在撕开卡包'
  $('opening-stage').className = 'opening-stage tearing-stage'
  $('opening-stage').innerHTML = `<div class="tear-glow"></div><div class="tear-sparks" aria-hidden="true">${Array.from({ length: 12 }, (_, i) =>
    `<i style="--ray:${i * 30}deg; --delay:${i % 4 * 31}ms"></i>`).join('')}</div><div class="tearing-packet">${packet(pack, 'packet-large')}</div>`
  for (const id of ['reveal-all', 'open-again', 'review-archive']) $(id).hidden = true
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  openingTimer = setTimeout(() => { if (opening.open) renderReveal() }, reduced ? 0 : 870)
}

function renderReveal() {
  $('opening-stage').className = 'opening-stage reveal-stage'
  $('opening-stage').innerHTML = save.pending.results.map((result, index) => {
    const card = cardsById.get(result.id)
    return `<button type="button" class="reveal-slot" data-index="${index}" data-rarity="${card.rarity}" style="--slot:${index}">
      <span class="flip"><span class="card-back"><b>符</b><i>✧</i></span>
      ${cardFace(card, `<span>${result.isNew ? '新收录' : `余响 +${ECHO_VALUE[card.rarity]}`}</span>`)}
      </span></button>`
  }).join('')
  syncReveal()
  $('opening-stage').querySelector('.reveal-slot')?.focus()
}

function syncReveal() {
  const results = save.pending.results
  for (const button of $('opening-stage').querySelectorAll('.reveal-slot')) {
    const result = results[Number(button.dataset.index)]
    const card = cardsById.get(result.id)
    button.classList.toggle('revealed', result.revealed)
    button.setAttribute('aria-label', result.revealed ? `${card.rarity} ${card.name}，查看详情` : `翻开第 ${Number(button.dataset.index) + 1} 张符卡`)
    button.querySelector('.card-face').setAttribute('aria-hidden', String(!result.revealed))
  }
  const shown = results.filter(result => result.revealed).length
  const complete = shown === results.length
  const added = results.filter(result => result.isNew).length
  const echoes = results.filter(result => !result.isNew).reduce((total, result) =>
    total + ECHO_VALUE[cardsById.get(result.id).rarity], 0)
  $('opening-caption').textContent = complete
    ? `开包完成 · 新收录 ${added} 张 · 余响 +${echoes}`
    : `点击翻卡 · ${shown} / ${results.length}`
  $('reveal-all').hidden = complete
  $('open-again').hidden = !complete
  $('review-archive').hidden = !complete
}

function bind() {
  window.addEventListener('hashchange', () => { renderRoute(); window.scrollTo(0, 0) })
  $('draw').addEventListener('click', () => showOpening(!hasPending()))
  $('show-odds').addEventListener('click', showOdds)
  $('show-exchange').addEventListener('click', showExchange)
  $('pack-filters').addEventListener('click', event => {
    const button = event.target.closest('[data-category]')
    if (!button) return
    filter = button.dataset.category
    for (const tab of $('pack-filters').querySelectorAll('button')) {
      tab.setAttribute('aria-pressed', String(tab === button))
    }
    renderPacks()
  })
  $('pack-list').addEventListener('click', event => {
    const button = event.target.closest('[data-pack]')
    if (!button) return
    persist({ ...save, packId: button.dataset.pack })
    renderHero()
    for (const tile of $('pack-list').querySelectorAll('button')) {
      tile.setAttribute('aria-pressed', String(tile === button))
    }
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    $('hero').scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'instant' : 'smooth' })
  })
  for (const id of ['search', 'archive-pack', 'archive-rarity', 'owned-only']) {
    $(id).addEventListener(id === 'search' ? 'input' : 'change', () => { page = 0; renderArchive() })
  }
  $('prev-page').addEventListener('click', () => { page--; renderArchive(); $('archive-grid').scrollIntoView({ block: 'start' }) })
  $('next-page').addEventListener('click', () => { page++; renderArchive(); $('archive-grid').scrollIntoView({ block: 'start' }) })
  $('archive-grid').addEventListener('click', event => {
    const button = event.target.closest('[data-card]')
    if (button) showCard(cardsById.get(button.dataset.card))
  })
  $('close-info').addEventListener('click', () => info.close())
  $('close-opening').addEventListener('click', () => opening.close())
  opening.addEventListener('close', () => { clearTimeout(openingTimer); renderRoute() })
  for (const dialog of [opening, info]) {
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() })
  }
  $('opening-stage').addEventListener('click', event => {
    const button = event.target.closest('[data-index]')
    if (!button) return
    const index = Number(button.dataset.index)
    const result = save.pending.results[index]
    if (result.revealed) showCard(cardsById.get(result.id))
    else {
      persist(revealCards(save, index))
      syncReveal()
    }
  })
  $('reveal-all').addEventListener('click', () => {
    persist(revealCards(save))
    syncReveal()
    $('open-again').focus()
  })
  $('open-again').addEventListener('click', () => showOpening(true, save.pending.packId))
  $('review-archive').addEventListener('click', () => { opening.close(); location.hash = 'archive' })
}

async function init() {
  const response = await fetch('./spells.json')
  if (!response.ok) throw new Error('符卡数据没有加载成功')
  allCards = await response.json()
  cardsById = new Map(allCards.map(card => [card.id, card]))
  cardsByPack = new Map(PACKS.map(pack => [pack.id, allCards.filter(card => card.packId === pack.id)]))
  try {
    save = normalizeSave(JSON.parse(localStorage.getItem(SAVE_KEY)), cardsById)
  } catch {
    save = normalizeSave(null, cardsById)
  }
  $('archive-pack').innerHTML = '<option value="">所有卡包</option>' + PACKS.map(pack => `<option value="${pack.id}">${pack.name}</option>`).join('')
  $('archive-rarity').innerHTML = '<option value="">所有稀有度</option>' + RARITIES.map(tier => `<option>${tier}</option>`).join('')
  renderCounters()
  renderPacks({ renderFilters: true })
  renderRoute()
  bind()
  $('draw').disabled = false
  $('show-odds').disabled = false
}

init().catch(error => {
  console.error(error)
  $('hero-title').textContent = '符卡加载失败'
  $('hero-description').textContent = '请刷新页面重试。'
})
