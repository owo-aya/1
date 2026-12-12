import {
  PACKS, RARITIES, CATEGORIES, cardInPack, normalizeSave, packOdds, specialOdds,
  openPack, revealCards, achievements, market, characterUnlocked,
} from './game.js'
import { $, html, icon, packet, ornament, notify, showInfo, preference, remember, sound } from './ui.js'
import { landscape } from './scenery.js'
import { createStore } from './store.js'
import { createArchive } from './archive.js'
import { createMarket } from './market.js'
import { showSettings } from './settings.js'
import { setCrests, cardFace, bindCards } from './cards.js'

const packs = new Map(PACKS.map(p=>[p.id,p]))
const routes = ['packs','archive','market','trophies']
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const opening = $('opening')
const info = $('info')
let store, archive, trade, cardsById, pools, selected
let spinning = false, running = false, nextDraw, revealTimer, activeDraw
const read = () => store.read()
const normalize = input => normalizeSave(input,cardsById)
const route = () => routes.find(r=>location.hash==='#'+r) ?? 'packs'
const pending = s => s.pending?.results.some(r=>!r.revealed)
const available = () => PACKS.filter(p => read().inventory[p.id] && (p.id!=='portrait' || characterUnlocked(read())))
const count = id => read().inventory[id] ?? 0
const current = () => packs.get(pending(read()) ? read().pending.packId : selected)
const hasCards = p => pools.get(p.id).some(c=>RARITIES.indexOf(c.rarity)>=RARITIES.indexOf(p.minRarity))

async function update(reducer) {
  const next = await store.update(reducer)
  render()
  return next
}

function warn(message) {
  const el=document.createElement('p')
  el.textContent=message
  $('warnings').append(el)
}

function render() {
  const save=read()
  const view=route()
  for(const name of routes) {
    $(name==='packs'?'pack-view':name+'-view').hidden = name!==view
    if(name===view) $('nav-'+name).setAttribute('aria-current','page')
    else $('nav-'+name).removeAttribute('aria-current')
  }
  $('balance').textContent=save.echoes
  $('show-exchange').setAttribute('aria-label',`余响兑换，持有 ${save.echoes} 余响`)
  $('level').setAttribute('aria-label',`等级 ${save.level}，${save.chests} 个宝箱待领`)
  $('level').innerHTML=`Lv. ${save.level} ${save.chests?`<b>${icon('box')} ${save.chests}</b>`:''}<progress value="${save.xp}" max="10" aria-label="等级经验"></progress>`
  $('nav-trophies').classList.toggle('dot',achievements(save,cardsById).some(t=>t.ready))
  refreshNotice()
  $('record').textContent=`已开启 ${save.packsOpened} 包 · 收录 ${Object.keys(save.owned).filter(id=>cardsById.has(id)).length} / ${cardsById.size}`
  if(view==='packs') renderHome()
  if(view==='archive') archive.renderArchive()
  if(view==='market') trade.renderMarket()
  if(view==='trophies') trade.renderTrophies()
}

function refreshNotice() {
  const {freeAt,goldAvailable,slots}=market(read())
  $('nav-market').classList.toggle('dot',freeAt<=Date.now() || !!goldAvailable || slots.some(s=>!s.claimed))
}

function renderHome() {
  const held=available()
  const wait=pending(read())
  if(!count(selected) && !wait) selected=held[0]?.id ?? 'base'
  const pack=current()
  const empty=!held.length && !wait
  const ok=hasCards(pack)
  $('hero-title').textContent=empty?'卡包已开完':pack.name
  const hero=$('hero-pack')
  if (hero.dataset.active!==pack.id) {
    hero.innerHTML=packet(pack)
    hero.dataset.active=pack.id
  }
  $('hero-pack').disabled=!ok || empty
  $('show-odds').disabled=!ok || empty
  $('draw').disabled=!ok && !empty
  $('draw').textContent=empty?'前往集市':wait?'继续翻卡':ok?'开启卡包':'卡池为空'
  $('draw-note').textContent=empty?'到集市领取免费补给':wait?'本包尚未翻完':`每包 ${pack.count} 张　·　剩余 ${count(pack.id)} 包`
  $('auto').hidden=empty || wait || !(pack.id==='base'? read().level>=20 && count(pack.id)>1 : count(pack.id)>=10)
  $('before').disabled=$('after').disabled=held.length<2 || !!wait
  $('total').textContent=held.reduce((sum,p)=>sum+count(p.id),0)
  // Keep the foil prints (and keyboard focus) when switching packs or
  // flipping a card. The inventory only changes on an actual draw or claim.
  const tray=$('pack-list')
  const inventory=held.map(p=>p.id+':'+count(p.id)).join(',')
  if (tray.dataset.inventory!==inventory) {
    tray.innerHTML=held.map(p=>`<button class="pack-tile" data-pack="${p.id}" aria-label="${html(p.name)}，剩余 ${count(p.id)} 包">${packet(p)}
      <b>×${count(p.id)}</b><span>${html(p.name)}</span></button>`).join('') ||
      '<a class="secondary" href="#market">去集市补充卡包</a>'
    tray.dataset.inventory=inventory
  }
  for (const item of tray.querySelectorAll('[data-pack]')) {
    item.setAttribute('aria-pressed',String(item.dataset.pack===pack.id))
  }
  const tile=tray.querySelector('[aria-pressed=true]')
  if (tile) {
    if(tile.offsetLeft-tray.offsetLeft < tray.scrollLeft || tile.offsetLeft-tray.offsetLeft+tile.offsetWidth > tray.scrollLeft+tray.clientWidth)
      tray.scrollLeft=tile.offsetLeft-tray.offsetLeft+(tile.offsetWidth-tray.clientWidth)/2
  }
}

function choose(id) {
  if (pending(read())) {
    notify('请先翻完上次的卡包')
    return
  }
  if (!count(id)) return
  selected=id
  remember('pack',id)
  renderHome()
  if(!reduced.matches) $('hero-pack').animate([{opacity:.2,translate:'15px 0'},{opacity:1,translate:'0'}],{duration:300})
}

function shift(delta) {
  if(pending(read())) return
  const held=available()
  if(held.length>1) choose(held[(held.findIndex(p=>p.id===selected)+delta+held.length)%held.length].id)
}

function showOdds(pack, fromCatalog=false) {
  const source=pools.get(pack.id)
  const rates=packOdds(source,pack.id,read())
  const extras=specialOdds(read(),pack.id)
  const percent=n=>Number(n.toFixed(4))+'%'
  const size=source.filter(c=> RARITIES.indexOf(c.rarity)>=RARITIES.indexOf(pack.minRarity)).length
  showInfo(pack.name+' · 掉率',`<p>${html(pack.description)} 当前卡池含 ${size} 种符卡。</p>
    <dl class="odds-list">${RARITIES.map(r=>`<div><dt>${r}</dt><dd>${percent(rates[r])}</dd></div>`).join('')}</dl>
    <p>辉光品相 ${percent(extras.foil)}${characterUnlocked(read())?'　人物 '+percent(extras.character):''}</p>
    <p class="note">显示当前等级下一次抽到符卡时的各档概率。同档等权，辉光独立判定。首次获得 R、SR 之前有新手加成，累计 500 抽未自然获得 UR 时在含 UR 的卡池触发首张保底。</p>
    ${fromCatalog?`<div class="actions"><button id="catalog-back" class="secondary">返回列表</button>
     <button id="catalog-pick" class="primary" ${count(pack.id)?'':'disabled'}>${count(pack.id)?'选用此包':'暂无库存'}</button></div>`:''}`)
  if (fromCatalog) {
    $('catalog-back').onclick=catalog
    $('catalog-pick').onclick=()=>{ info.close(); choose(pack.id) }
  }
}

function catalog() {
  showInfo('全部卡包',`<p class="note">点击查看卡池和掉率，卡包可从集市、成就与等级宝箱获得。</p><div class="catalog">
    ${PACKS.filter(p=>p.id!=='portrait' || characterUnlocked(read())).map(p=>`<button data-preview="${p.id}">${packet(p)}
      <strong>${html(p.name)}</strong><small>${CATEGORIES[p.category]} · 库存 ${count(p.id)}</small></button>`).join('')}</div>`,'wide')
  info.querySelector('.catalog').onclick=e=>{
    const btn=e.target.closest('[data-preview]')
    if(btn) showOdds(packs.get(btn.dataset.preview),true)
  }
}

function stopAuto() {
  running=false
  clearTimeout(nextDraw)
  $('stop-auto').hidden=true
}

async function draw(id=current().id) {
  if(spinning) return
  if(!pending(read()) && !count(id)) {
    stopAuto()
    opening.close()
    location.hash='market'
    return
  }
  spinning=true
  try {
    clearTimeout(revealTimer)
    let fresh=false
    const save=await update(s=>{
      const result=openPack(s,id,pools.get(id))
      fresh=result!==s
      return result
    })
    if(!fresh && !pending(save)) {
      stopAuto()
      notify('卡包库存已更新')
      return
    }
    const pack=packs.get(save.pending.packId)
    activeDraw=save.packsOpened
    if(!opening.open) opening.showModal()
    $('opening-title').textContent=pack.name
    $('opening-caption').textContent='正在开启'
    opening.scrollTop=0
    $('reveal-all').hidden=$('open-again').hidden=$('review-archive').hidden=true
    $('stop-auto').hidden=!running
    if(fresh) sound('tear')
    if(fresh && !reduced.matches) {
      $('opening-stage').innerHTML=`<div class="tear">${packet(pack)}</div>`
      revealTimer=setTimeout(present,620)
    } else present()
  } finally { spinning=false }
}

function present() {
  if(!opening.open || activeDraw!==read().packsOpened) return
  const {results}=read().pending
  const stage=$('opening-stage')
  stage.dataset.size=results.length
  stage.innerHTML=results.map((r,i)=>`<button type="button" class="reveal-slot" data-index="${i}" style="--i:${i}">
    <span class="flip"><span class="card-back" aria-hidden="true"><span>${icon('star')}</span></span>
      <span class="card-front"></span></span><span class="outcome"></span></button>`).join('')
  syncReveal()
  stage.querySelector('.reveal-slot:not(.revealed)')?.focus({preventScroll:true})
  if(running) nextDraw=setTimeout(()=>{ if(running) reveal() },650)
}

// Reload can interrupt an asynchronous lock acquisition between a tap and
// the save. Record only the reveal intent in this tab, never a second copy
// of the rewards. Reapplying it to the same opening is idempotent.
const revealKey='moonbow:reveal'
const openingId=s=>s.pending && JSON.stringify([s.packsOpened,s.pending.packId,s.pending.results.map(r=>r.id)])

async function commitReveal({openingId:target,index}) {
  const next=await store.update(s=>{
    if(!pending(s) || openingId(s)!==target) return s
    if(index!==undefined && (!Number.isInteger(index) || !s.pending.results[index] || s.pending.results[index].revealed)) return s
    return revealCards(s,index)
  })
  try { sessionStorage.removeItem(revealKey) } catch {}
  return next
}

async function resumeReveal() {
  let intent
  try { intent=JSON.parse(sessionStorage.getItem(revealKey)) } catch {}
  if(intent?.openingId) await commitReveal(intent)
}

function syncReveal() {
  const {results,packId}=read().pending
  let shown=0
  for(const button of $('opening-stage').querySelectorAll('.reveal-slot')) {
    const i=Number(button.dataset.index), r=results[i]
    button.setAttribute('aria-label','翻开第 '+(i+1)+' 张')
    if(!r.revealed) continue
    shown++
    const card=archive.lookup(r.id)
    button.setAttribute('aria-label',card.name+'，查看详情')
    if(button.classList.contains('revealed')) continue
    button.querySelector('.card-front').innerHTML=cardFace(card,{foil:r.foil})
    bindCards(button)
    button.dataset.rarity=card.rarity
    button.classList.add('revealed')
    button.querySelector('.outcome').textContent=(r.isNew?'新收录':r.newFoil?'辉光收录':'余响 +'+r.echoes)+(r.foil?' ✧':'')
  }
  const complete=shown===results.length
  const again=count(packId)>0
  $('reveal-all').hidden=complete
  $('open-again').hidden=$('review-archive').hidden=!complete
  $('open-again').textContent=again?'再开一包':'返回开包页'
  $('opening-caption').textContent=complete?
    `新收录 ${results.filter(r=>r.isNew).length} 张 · 余响 +${results.reduce((n,r)=>n+r.echoes,0)} · 经验 +${results.reduce((n,r)=>n+r.xp,0)}`:
    `点击翻卡 · ${shown} / ${results.length}`
}

async function reveal(index) {
  if (spinning || !opening.open) return
  spinning=true
  try {
    const intent={openingId:openingId(read()),index}
    try { sessionStorage.setItem(revealKey,JSON.stringify(intent)) } catch {}
    const save=await commitReveal(intent)
    render()
    if (!opening.open || intent.openingId!==openingId(save)) return
    syncReveal()
    const {results,packId}=save.pending
    const rank=r=>r.id.startsWith('ch:')?5:RARITIES.indexOf(cardsById.get(r.id).rarity)
    sound('reveal',Math.max(...(index===undefined?results:[results[index]]).map(r=>r.foil?5:rank(r))))
    if(!pending(save) && running) {
      if(!count(packId) || results.some(r=>r.isNew || r.foil || rank(r)>=3)) stopAuto()
      else nextDraw=setTimeout(()=>{if(running) draw(packId)},1400)
    }
  } finally { spinning=false }
}

function audioLabel() {
  const muted=preference('mute','0')==='1'
  $('sound').innerHTML=icon(muted?'mute':'sound')
  const title=muted?'打开音效':'关闭音效'
  $('sound').title=title
  $('sound').setAttribute('aria-label',title)
}

function bind() {
  window.addEventListener('hashchange',()=>{
    info.close(); opening.close()
    render()
    window.scrollTo(0,0)
  })
  $('draw').onclick=()=>draw()
  $('auto').onclick=()=>{ running=true; draw() }
  $('before').onclick=()=>shift(-1)
  $('after').onclick=()=>shift(1)
  const hero=$('hero-pack')
  let startX, swiped=false
  hero.onpointerdown=e=>{
    if(!e.isPrimary) return
    startX=e.clientX
    swiped=false
    hero.setPointerCapture(e.pointerId)
  }
  hero.onpointerup=e=>{
    if(!e.isPrimary || startX===undefined) return
    swiped=Math.abs(e.clientX-startX)>40
    if(swiped) shift(e.clientX<startX?1:-1)
    startX=undefined
  }
  hero.onpointercancel=()=>{ startX=undefined }
  hero.onclick=e=>{ if(!swiped || e.detail===0) draw() }
  $('pack-list').onclick=e=>{
    const btn=e.target.closest('[data-pack]')
    if (btn) choose(btn.dataset.pack)
  }
  $('show-odds').onclick=()=>showOdds(current())
  $('all-packs').onclick=catalog
  $('show-exchange').onclick=archive.showExchange
  $('to-inventory').onclick=()=>{location.hash='packs'}
  $('chests').onclick=$('level').onclick=()=>trade.showLevel()
  $('settings').onclick=()=>showSettings({read,normalize,update})
  $('sound').onclick=()=>{
    remember('mute',preference('mute','0')==='1'?'0':'1')
    audioLabel()
    sound('reward')
  }
  $('close-info').onclick=()=>info.close()
  $('close-opening').onclick=()=>opening.close()
  for(const dialog of [opening,info]) dialog.addEventListener('click',e=>{ if(e.target===dialog) dialog.close() })
  opening.addEventListener('close',()=>{
    clearTimeout(revealTimer)
    stopAuto()
    $('opening-stage').replaceChildren()
    render()
  })
  $('opening-stage').onclick=e=>{
    const button=e.target.closest('[data-index]')
    if (!button) return
    stopAuto()
    const index=Number(button.dataset.index)
    const r=read().pending.results[index]
    if(r.revealed) archive.showCard(r.id,r.foil)
    else reveal(index)
  }
  $('stop-auto').onclick=stopAuto
  $('reveal-all').onclick=()=>{stopAuto(); reveal()}
  $('open-again').onclick=()=>{
    stopAuto()
    const id=read().pending.packId
    if(count(id)) draw(id)
    else opening.close()
  }
  $('review-archive').onclick=()=>{
    opening.close()
    archive.review(read().pending.results.some(r=>r.id.startsWith('ch:')))
  }
  setInterval(()=>{if(!document.hidden) {trade.tick();refreshNotice()}},1000)
}

async function json(file) {
  const response=await fetch('./'+file+'.json')
  if(!response.ok) throw new Error('读取 '+file+' 失败')
  return response.json()
}

async function init() {
  document.querySelectorAll('[data-icon]').forEach(el=>{el.outerHTML=icon(el.dataset.icon)})
  document.querySelector('.landscape').innerHTML=landscape()
  document.querySelector('.orbit').innerHTML=ornament()
  document.querySelector('.breeze').innerHTML=Array.from({length:15},(_,i)=>
    `<i style="left:${(i*29)%114}%;animation-delay:-${(i*17)%12}s;animation-duration:${10+i%6}s"></i>`).join('')
  audioLabel()
  const [cards,crests,works]=await Promise.all([json('spells'),json('crests'),json('works')])
  if(!cards.length) throw new Error('没有符卡数据')
  setCrests(crests,works)
  cardsById=new Map(cards.map(c=>[c.id,c]))
  pools=new Map(PACKS.map(p=>[p.id,cards.filter(c=>cardInPack(c,p.id))]))
  store=createStore({normalize,onWarning:warn,onChange:()=>{
    if(opening.open) {
      info.close()
      opening.close()
      notify('另一页面更新了存档，已同步进度')
    }
    render()
  }})
  selected=preference('pack',read().packId)
  const goPack=id=>{choose(id);location.hash='packs'}
  archive=createArchive({read,update,cardsById,pools,works})
  trade=createMarket({read,update,goPack,cardsById})
  await resumeReveal()
  bind()
  render()
}

init().catch(error=>{
  console.error(error)
  $('hero-title').textContent='加载失败'
  $('draw-note').textContent='请刷新页面重试'
  warn('无法加载月虹市场，请检查数据文件与网络连接。')
})
