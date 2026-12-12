import { $, html, icon, notify, showInfo, safeURL, sound } from './ui.js'
import { RARITIES, PACKS, BONUS_CHARACTERS, EXCHANGE_COST, ECHO_VALUE, characterUnlocked, toggleFavorite, redeemCard } from './game.js'
import { cardFace, bindCards, downloadCard } from './cards.js'

const pageSize = 18
const option = (value, text) => `<option value="${html(value)}">${html(text)}</option>`
const groups = sources => {
  const rows = new Map()
  for (const s of sources) {
    const key = s.workId + '/' + (s.stage || '')
    if (!rows.has(key)) rows.set(key, { ...s, entries:new Set() })
    const entry = [s.context, s.number || s.scene].filter(a => a && a !== '/').join(' · ')
    if (entry) rows.get(key).entries.add(entry)
  }
  return [...rows.values()]
}
const spellTags = c => [...c.tags, ...c.customTags]
const joined = values => values.filter(Boolean).join(' ').toLowerCase()

export function createArchive({read, update, cardsById, pools, works}) {
  const cards = [...cardsById.values()]
  const worksById = new Map(works.map(w => [w.id,w.name]))
  const characters = new Map()
  const people = new Map()
  const searchIndex = new Map()
  let page = 0, peopleMode = false
  for (const c of cards) {
    for (const name of c.characters) {
      if (!characters.has(name)) characters.set(name, [])
      characters.get(name).push(c)
    }
    searchIndex.set(c.id, joined([c.name,c.originalName,...c.characters,...spellTags(c),...c.sources.map(s=>s.work)]))
  }
  function person(name, sources, ownedCount = 0) {
    const id = 'ch:' + name
    people.set(id, {id,name,rarity:'CH',characters:[name],works:sources.map(s=>s.workId),sources,
      wiki:'https://thwiki.cc/' + encodeURIComponent(name), spellCount:characters.get(name)?.length ?? 0, ownedCount})
    searchIndex.set(id,joined([name,...sources.map(s => s.work)]))
  }
  for (const [name, spells] of characters) {
    const ids = new Set(spells.flatMap(c=>c.works))
    person(name, works.filter(w => ids.has(w.id)).map(w => ({workId:w.id, work:w.name})))
  }
  for (const {name, workId, work} of BONUS_CHARACTERS) person(name,[{workId,work}])
  function lookup(id) {
    if (!people.has(id)) return cardsById.get(id)
    const c = people.get(id)
    return {...c,ownedCount:characters.get(c.name)?.filter(card => read().owned[card.id]).length ?? 0}
  }
  const packSets = new Map(PACKS.map(p => [p.id, new Set(pools.get(p.id)
    .filter(c=>RARITIES.indexOf(c.rarity)>=RARITIES.indexOf(p.minRarity)).map(c=>c.id))]))
  const tags = [...new Set(cards.flatMap(spellTags))]
  $('archive-pack').innerHTML = option('', '全部卡包')+ PACKS.filter(p=>p.id!=='portrait').map(p=>option(p.id,p.name)).join('')
  $('archive-rarity').innerHTML = option('', '稀有度') + RARITIES.map(r=>option(r,r)).join('')
  $('archive-work').innerHTML = option('', '全部作品') + [...worksById].map(([id,name])=>option(id,name)).join('')
  $('archive-person').innerHTML = option('', '全部角色')+[...characters.keys()].sort((a,b)=>a.localeCompare(b,'zh')).map(n=>option(n,n)).join('')
  $('archive-tag').innerHTML = option('', '标签')+tags.map(n=>option(n,n)).join('')
  function renderArchive() {
    const save = read()
    const unlocked = characterUnlocked(save)
    if (!unlocked) peopleMode = false
    $('archive-tabs').hidden = !unlocked
    for (const btn of $('archive-tabs').children) btn.setAttribute('aria-pressed',String((btn.dataset.tab==='people')===peopleMode))
    for (const id of ['archive-pack','archive-person','archive-rarity','archive-tag','archive-work']) $(id).hidden = peopleMode
    const pool = peopleMode ? [...people.values()] : cards
    const query = $('search').value.trim().toLowerCase()
    const owned = $('owned-only').checked
    const pack = $('archive-pack').value
    const work = $('archive-work').value
    const rarity = $('archive-rarity').value
    const owner = $('archive-person').value
    const tag = $('archive-tag').value
    const filtered = pool.filter(c =>
      (!owned || save.owned[c.id]) && (!$('missing').checked || !save.owned[c.id]) &&
      (!$('foil').checked || save.foils[c.id]) && (!$('favorite').checked || save.favorites[c.id]) &&
      (!query || searchIndex.get(c.id).includes(query)) && (peopleMode ||
      ((!pack || packSets.get(pack).has(c.id)) && (!work || c.works.includes(work)) &&
      (!owner || c.characters.includes(owner)) && (!rarity || c.rarity===rarity) && (!tag || spellTags(c).includes(tag)))))
    const pages = Math.max(1,Math.ceil(filtered.length/pageSize))
    page = Math.max(0,Math.min(page,pages-1))
    $('archive-total').textContent = `已收录 ${pool.filter(c=>save.owned[c.id]).length} / ${pool.length} · 辉光 ${pool.filter(c=>save.foils[c.id]).length} · 已开启 ${save.packsOpened} 包`
    $('matches').textContent = `共 ${filtered.length} 项`
    $('archive-grid').innerHTML = filtered.length ? filtered.slice(page*pageSize,(page+1)*pageSize).map(({id}) => {
      const c=lookup(id), count=save.owned[id], foil=!!save.foils[id]
      return `<button type="button" class="archive-card ${count?'':'unowned'}" data-card="${html(id)}">
        ${cardFace(c,{foil})}<strong>${html(c.name)}</strong>
        <span>${save.favorites[id]?icon('heart'):''} ${foil?'辉光 · ':''}${count?'已收录 ×'+count:'未收录'}</span></button>`
    }).join('') : `<div class="empty">${icon('book')}<h3>${owned?'还没有符合条件的收藏':'未找到匹配的卡片'}</h3>
        <div class="actions"><button class="secondary" data-clear>浏览全图鉴</button><a href="#packs" class="primary">去开包</a></div></div>`
    bindCards($('archive-grid'))
    $('pagination').hidden = pages < 2
    $('page-number').textContent = `${page+1} / ${pages}`
    $('prev-page').disabled = page===0
    $('next-page').disabled = page+1===pages
  }

  function clear() {
    document.querySelectorAll('#archive-view select, #search').forEach(el=>{ el.value='' })
    document.querySelectorAll('.toggles input').forEach(el=>{ el.checked=false })
    page=0
  }

  function showCard(id, foil = !!read().foils[id]) {
    const card = lookup(id)
    const save = read()
    const owned = save.owned[id], cost = EXCHANGE_COST[card.rarity]
    const isPerson = people.has(id)
    const sources = groups(card.sources).map(s=>`<li>
      ${s.url ? `<a href="${safeURL(s.url)}" target="_blank" rel="noopener">${html(s.work)} ↗</a>` : html(s.work)}
      <small>${html([s.stage,...s.entries].filter(Boolean).join(' · '))}</small></li>`).join('')
    showInfo(card.name,`<div class="card-detail">
      <div class="preview">${cardFace(card,{foil,flip:true})}<small>点击卡面翻转</small></div>
      <div class="details">
        <div class="eyebrow">${isPerson?'人物档案':card.rarity+' · 符卡档案'}　${owned?'已收录 ×'+owned:'未收录'}</div>
        <h2>${html(card.name)}</h2>
        ${isPerson ? `<p>${card.spellCount?'名下符卡已收录 '+card.ownedCount+' / '+card.spellCount:'特别访客'}</p>` :
        `<p lang="ja">${html(card.originalName)}</p><h3>${html(card.characters.join(' · '))}</h3>
        <div class="tags">${spellTags(card).map(t=>`<span>${html(t)}</span>`).join('')}</div>
        ${card.comment?`<blockquote>${html(card.manualComment||card.officialCommentFull||card.comment)}
          ${!card.manualComment?`<cite>${html(card.officialCommentSource)}</cite>`:''}</blockquote>`:''}`}
        <h3>登场记录</h3><ul>${sources}</ul>
        <a class="text" href="${safeURL(card.wiki)}" target="_blank" rel="noopener">THBWiki 条目 ↗</a>
        <div class="actions">
          ${owned?`<button id="heart" class="secondary" aria-pressed="${!!save.favorites[id]}">${icon('heart')}${save.favorites[id]?'已收藏':'收藏'}</button>
            ${save.foils[id]?`<button id="toggle-foil" class="secondary">${foil?'普卡':'辉光'}</button>`:''}
            <button class="secondary" id="share">${icon('download')}保存卡图</button>` :
          !isPerson?`<button class="primary" id="redeem" ${save.echoes<cost?'disabled':''}>兑换 · ${cost} 余响</button>${save.echoes<cost?'还差 '+(cost-save.echoes)+' 余响':''}`:''}
          ${isPerson && card.spellCount && !$('opening').open ? '<button id="see-spells" class="secondary">查看名下符卡</button>':''}
        </div>
      </div></div>`,'detail')
    bindCards($('info'))
    $('toggle-foil')?.addEventListener('click',()=>showCard(id,!foil))
    $('heart')?.addEventListener('click',async()=>{
      await update(s=>toggleFavorite(s,id))
      showCard(id,foil)
    })
    $('share')?.addEventListener('click',async()=>{
      try { await downloadCard(card,{foil}); notify('卡图已导出') }
      catch { notify('卡图导出失败，请检查下载权限。') }
    })
    $('redeem')?.addEventListener('click',async()=>{
      const next = await update(s=>redeemCard(s,card))
      if(next.owned[id]) sound('reward')
      showCard(id,foil)
    })
    $('see-spells')?.addEventListener('click',()=>{
      $('info').close()
      clear()
      peopleMode=false
      $('archive-person').value=card.name
      renderArchive()
    })
  }

  function showExchange() {
    showInfo('余响兑换',`<p class="note">当前持有 ${read().echoes} 余响。重复符卡会保留副本并获得余响，打开图鉴中的未收录符卡即可兑换。</p>
      <dl class="odds-list">${RARITIES.map(r=>`<div><dt>${r}</dt><dd>重复 +${ECHO_VALUE[r]}　兑换 ${EXCHANGE_COST[r]}</dd></div>`).join('')}</dl>
      <div class="actions"><button id="exchange-route" class="primary">浏览未收录符卡</button></div>`)
    $('exchange-route').onclick=()=>{
      $('info').close()
      clear()
      peopleMode=false
      $('missing').checked=true
      location.hash='archive'
      renderArchive()
    }
  }
  $('archive-grid').onclick=e=>{
    const target=e.target.closest('[data-card]')
    if(target) showCard(target.dataset.card)
    if(e.target.closest('[data-clear]')) { clear(); renderArchive() }
  }
  $('archive-tabs').onclick=e=>{
    if (!e.target.closest('[data-tab]')) return
    peopleMode=e.target.dataset.tab==='people'
    clear()
    $('owned-only').checked=true
    renderArchive()
  }
  for (const input of document.querySelectorAll('#archive-view input, #archive-view select')) {
    input.addEventListener(input.id==='search'?'input':'change',()=>{
      if(input.checked && input.id==='owned-only') $('missing').checked=false
      if(input.checked && input.id==='missing') $('owned-only').checked=false
      page=0
      renderArchive()
    })
  }
  for(const [button,delta] of [['prev-page',-1],['next-page',1]]) $(button).onclick=()=>{
    page+=delta
    renderArchive()
    $('archive-view').scrollIntoView()
  }
  function review(isPerson) {
    clear()
    peopleMode=isPerson && characterUnlocked(read())
    $('owned-only').checked=true
    location.hash='archive'
    renderArchive()
  }
  return {lookup,showExchange,showCard,renderArchive,review}
}
