export const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR']

export const PACKS = [
  { id: 'scarlet', name: '红魔乡', category: 'main', work: '东方红魔乡', mark: '紅', description: '红雾升起，循着月光翻阅红魔馆的符卡。' },
  { id: 'dream', name: '妖妖梦', category: 'main', work: '东方妖妖梦', mark: '桜', description: '从雪中的初遇，到幽冥与境界深处。' },
  { id: 'night', name: '永夜抄', category: 'main', work: '东方永夜抄', mark: '月', description: '在停滞的长夜里，收录来自迷途竹林和永远亭的符卡。' },
  { id: 'photo', name: '文花帖', category: 'side', work: '东方文花帖 · 东方文花帖DS', mark: '文', description: '收集两部《文花帖》中记录下来的弹幕场景。' },
  { id: 'duel', name: '非想天则', category: 'fight', work: '东方非想天则', mark: '雷', description: '收录对战中使用的符卡，以及故事模式的专属符卡。' },
  { id: 'book', name: '书中见闻', category: 'print', work: '东方儚月抄 · 东方智灵奇传', mark: '書', description: '翻阅官方漫画里出现的符卡，循着话数找到它们的出处。' },
]

export const CATEGORIES = { all: '全部', main: '正作', side: '摄影', fight: '格斗', print: '出版物' }
export const EXCHANGE_COST = { N: 8, R: 15, SR: 30, SSR: 55, UR: 140 }
export const ECHO_VALUE = { N: 1, R: 2, SR: 4, SSR: 8, UR: 16 }
const BASE_WEIGHTS = { N: 44, R: 32, SR: 17, SSR: 6.5 }

export function packOdds(cards) {
  const tiers = new Set(cards.map(card => card.rarity))
  const normalWeight = Object.entries(BASE_WEIGHTS).reduce((total, [tier, weight]) =>
    total + (tiers.has(tier) ? weight : 0), 0)
  const ur = tiers.has('UR') ? (normalWeight ? 0.5 : 100) : 0
  return Object.fromEntries(RARITIES.map(tier => [
    tier, tier === 'UR' ? ur : tiers.has(tier) && normalWeight
      ? BASE_WEIGHTS[tier] * (100 - ur) / normalWeight : 0,
  ]))
}

export function drawCards(cards, count = 3, random = Math.random) {
  if (!cards.length) throw new Error('Empty pack')
  const odds = packOdds(cards)
  return Array.from({ length: count }, () => {
    const roll = random() * 100
    let boundary = 0
    const tier = RARITIES.find(rarity => {
      boundary += odds[rarity]
      return roll < boundary
    }) ?? RARITIES.findLast(rarity => odds[rarity] > 0)
    const choices = cards.filter(card => card.rarity === tier)
    return choices[Math.floor(random() * choices.length)]
  })
}

export function emptySave() {
  return { owned: {}, echoes: 0, packsOpened: 0, pending: null, packId: 'scarlet' }
}

export function normalizeSave(input, cardsById) {
  const save = emptySave()
  if (!input || typeof input !== 'object') return save
  const entries = Object.entries(input.owned ?? {})
  save.owned = Object.fromEntries(entries.filter(([id, count]) =>
    cardsById.has(id) && Number.isSafeInteger(count) && count > 0))
  for (const field of ['echoes', 'packsOpened']) {
    if (Number.isSafeInteger(input[field]) && input[field] >= 0) save[field] = input[field]
  }
  if (PACKS.some(pack => pack.id === input.packId)) save.packId = input.packId
  const pending = input.pending
  if (pending && PACKS.some(pack => pack.id === pending.packId) && Array.isArray(pending.results)
      && pending.results.length === 3 && pending.results.every(result => result
        && cardsById.get(result.id)?.packId === pending.packId && save.owned[result.id] > 0)) {
    save.pending = {
      packId: pending.packId,
      results: pending.results.map(result => ({
        id: result.id, isNew: result.isNew === true, revealed: result.revealed === true,
      })),
    }
  }
  return save
}

export function openPack(save, packId, cards, random = Math.random) {
  if (save.pending?.results.some(result => !result.revealed)) return save
  const drawn = drawCards(cards, 3, random)
  const owned = { ...save.owned }
  let echoes = save.echoes
  const results = drawn.map(card => {
    const wasOwned = owned[card.id] ?? 0
    owned[card.id] = wasOwned + 1
    if (wasOwned) echoes += ECHO_VALUE[card.rarity]
    return { id: card.id, isNew: !wasOwned, revealed: false }
  })
  return { ...save, owned, echoes, packsOpened: save.packsOpened + 1, pending: { packId, results } }
}

export function revealCards(save, index) {
  if (!save.pending) return save
  const results = save.pending.results.map((result, i) =>
    index === undefined || index === i ? { ...result, revealed: true } : result)
  return { ...save, pending: { ...save.pending, results } }
}

export function redeemCard(save, card) {
  const cost = EXCHANGE_COST[card.rarity]
  if (save.owned[card.id] || save.echoes < cost) return save
  return { ...save, echoes: save.echoes - cost, owned: { ...save.owned, [card.id]: 1 } }
}
