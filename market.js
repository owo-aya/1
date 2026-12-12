import {
  PACKS, market, claimSlot, claimFree, claimGold, openChest, achievements, claimAchievement,
} from './game.js'
import { $, html, icon, notify, packet, showInfo, sound } from './ui.js'

const packs = new Map(PACKS.map(pack => [pack.id, pack]))
const tierNames = { normal: '作品', blue: '稀有', purple: '超稀有', gold: '黄金' }
const medals = ['铜', '银', '金', '虹']
const symbols = {
  packs: 'pack', market: 'shop', kinds: 'stack', spells: 'book', ur: 'star', foils: 'crystal',
  works: 'book', level: 'trophy', doubles: 'star', dry: 'box', hearts: 'heart', bonds: 'heart',
}

function countdown(until, now) {
  const seconds = Math.max(0, Math.ceil((until - now) / 1000))
  const pad = n => String(n).padStart(2, '0')
  return pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60)
}

export function createMarket({ read, update, goPack, cardsById }) {
  let shelf
  let claiming = false

  function tick() {
    if ($('market-view').hidden || !shelf) return
    const now = Date.now()
    if (now >= shelf.refreshAt) {
      renderMarket()
      return
    }
    $('refresh').textContent = countdown(shelf.refreshAt, now) + ' 后刷新'
    const free = $('free-packs')
    const waiting = now < shelf.freeAt
    free.disabled = waiting
    free.textContent = waiting ? countdown(shelf.freeAt, now) : '免费领取'
  }

  function renderMarket() {
    const save = read()
    shelf = market(save)
    const { slots, goldAvailable } = shelf
    const toGold = 10 - save.level % 10
    $('supply').innerHTML = `
      <article class="supply">
        ${packet(packs.get('base'))}
        <div><h3>月虹符卡包 ×5</h3><p>每 5 分钟可领一次</p></div>
        <button class="primary" id="free-packs">免费领取</button>
      </article>
      <article class="supply">
        ${packet(packs.get('gold'))}
        <div><h3>随机金包 ×1</h3><p>${goldAvailable ? '可领取 ' + goldAvailable + ' 包' : '每 10 级可领一次'}</p></div>
        <button class="primary" id="gold-pack" ${goldAvailable ? '' : 'disabled'}>
          ${goldAvailable ? '免费领取' : '还差 ' + toGold + ' 级'}
        </button>
      </article>`
    $('slots').innerHTML = slots.map(({ packId, claimed }, index) => {
      const pack = packs.get(packId)
      return `<article class="slot${claimed ? ' claimed' : ''}" data-tier="${pack.tier}">
        <button class="slot-preview" data-preview="${packId}" aria-label="查看${html(pack.name)}详情">${packet(pack)}</button>
        <h3>${html(pack.name)}</h3><p>${tierNames[pack.tier]} · ${pack.count} 张</p>
        <button class="primary" data-slot="${index}" ${claimed ? 'disabled' : ''}>${claimed ? '已领取' : '免费领取'}</button>
      </article>`
    }).join('')
    tick()
  }

  function renderTrophies() {
    const save = read()
    const tracks = achievements(save, cardsById)
    const gained = tracks.reduce((total, t) => total + t.step, 0)
    const ready = tracks.filter(t => t.ready).length
    $('achieved').textContent = '奖章 ' + gained + ' / ' + tracks.length * 4 + (ready ? ' · ' + ready + ' 项待领' : '')
    $('chests').innerHTML = icon('box') + ' 等级宝箱 ×' + save.chests
    $('trophies').innerHTML = tracks.map(t => {
      const label = t.complete ? '已完成' : t.ready ? '领奖' : medals[t.step] + '章'
      const mark = t.complete ? 'check' : symbols[t.id] || 'trophy'
      return `<article data-step="${t.step}" class="achievement${t.ready ? ' ready' : t.complete ? ' complete' : ''}">
        ${icon(mark)}
        <div>
          <h3>${html(t.name)}</h3>
          <p>${html(t.description)} · ${t.value} / ${t.target}</p>
          <progress aria-label="${html(t.name)}" value="${Math.min(t.value, t.target)}" max="${t.target}"></progress>
          <small>${t.complete ? '' : medals[t.step] + '章 · '}${html(t.reward)}</small>
        </div>
        <button class="secondary" data-achievement="${t.id}" data-step="${t.step}" ${t.ready ? '' : 'disabled'}>${label}</button>
      </article>`
    }).join('')
  }

  function preview(packId) {
    const pack = packs.get(packId)
    const count = read().inventory[packId] || 0
    showInfo(pack.name, `
      <div class="reward-preview">${packet(pack)}</div>
      <p>${html(pack.description)}</p>
      <p>每包 ${pack.count} 张 · 库存 ${count} 包</p>
      ${count ? `<div class="actions"><button class="primary" data-use-pack="${packId}">前往开包</button></div>` : ''}`, 'pack-info')
  }

  function showLevel(reward = null) {
    const save = read()
    const pack = reward && packs.get(reward.packId)
    showInfo(pack ? '获得' + pack.name + ' ×' + reward.count : '收藏家等级 · Lv.' + save.level, `
      ${pack ? `<div class="reward-preview">${packet(pack)}</div>` : `
        <p>等级经验 · ${save.xp} / 10</p>
        <progress aria-label="等级经验" value="${save.xp}" max="10"></progress>
        <p>每升 1 级获得 1 个宝箱。开箱可得 1 包随机卡包。</p>
        <p class="note">基础 60% · 作品 20% · 稀有 10% · 超稀有 5% · 黄金 5%</p>`}
      <p>剩余宝箱 ${save.chests} 个</p>
      <div class="actions">
        ${pack ? `<button class="secondary" data-use-pack="${pack.id}">前往开包</button>` : ''}
        ${!pack || save.chests ? `<button class="primary" id="open-chest" ${save.chests ? '' : 'disabled'}>
          ${icon('box')} ${pack ? '再开一个' : save.chests ? '开启宝箱' : '升级后可领'}
        </button>` : ''}
      </div>`, 'level-info')
  }

  async function claim(reducer, chest = false) {
    if (claiming) return
    claiming = true
    try {
      let changed = false
      const next = await update(current => {
        const result = reducer(current)
        changed = result !== current
        return result
      })
      if (!changed) {
        notify('领取状态已更新，请重新查看。')
        return
      }
      sound('reward')
      const reward = next.lastReward
      if (chest && $('info').open && $('open-chest')) showLevel(reward)
      else notify('获得' + packs.get(reward.packId).name + ' ×' + reward.count)
    } finally {
      claiming = false
    }
  }

  $('market-view').addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    if (button.id === 'free-packs') claim(claimFree)
    if (button.id === 'gold-pack') claim(claimGold)
    if (button.dataset.preview) preview(button.dataset.preview)
    if (button.dataset.slot !== undefined) {
      const index = Number(button.dataset.slot)
      const { refreshAt, slots } = shelf
      claim(save => {
        const now = Date.now()
        return now < refreshAt ? claimSlot(save, index, now, slots[index].packId) : save
      })
    }
  })
  $('trophies').addEventListener('click', event => {
    const button = event.target.closest('[data-achievement]')
    if (!button || button.disabled) return
    const { achievement: id, step } = button.dataset
    claim(save => (save.trophies[id] ?? 0) === Number(step) ? claimAchievement(save, id, cardsById) : save)
  })
  $('info-body').addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    if (button.id === 'open-chest') claim(openChest, true)
    if (button.dataset.usePack) {
      $('info').close()
      goPack(button.dataset.usePack)
    }
  })

  return { renderMarket, renderTrophies, showLevel, tick }
}
