export const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR']
export const CATEGORIES = { all: '全部', base: '基础', main: '正作', side: '外传', fight: '格斗', print: '出版物', special: '特别' }
export const EXCHANGE_COST = { N: 8, R: 15, SR: 30, SSR: 55, UR: 140 }
export const ECHO_VALUE = { N: 1, R: 2, SR: 4, SSR: 8, UR: 16 }

// Official appearances from the corresponding THBWiki character entries.
export const BONUS_CHARACTERS = [
  { name: '大妖精', workId: 'th06', work: '东方红魔乡' },
  { name: '小恶魔', workId: 'th06', work: '东方红魔乡' },
  { name: '森近霖之助', workId: 'cola', work: '东方香霖堂' },
  { name: '稗田阿求', workId: 'pmiss', work: '东方求闻史纪' },
  { name: '本居小铃', workId: 'fs', work: '东方铃奈庵' },
  { name: '宇佐见莲子', workId: 'gfc', work: '莲台野夜行' },
  { name: '玛艾露贝莉·赫恩', workId: 'gfc', work: '莲台野夜行' },
]
const guests = new Map(BONUS_CHARACTERS.map(person => ['ch:' + person.name, person]))

function guestInPack(id, pack) {
  if (!guests.has(id) || pack.includes) return false
  const { workId } = guests.get(id)
  return !pack.workIds.length || pack.workIds.includes(workId) || (pack.id === 'book' && workId !== 'th06')
}

const works = [
  ['scarlet', '红魔乡', '紅', 'main', ['th06'], '东方红魔乡'],
  ['dream', '妖妖梦', '桜', 'main', ['th07'], '东方妖妖梦'],
  ['night', '永夜抄', '月', 'main', ['th08'], '东方永夜抄'],
  ['photo', '文花帖', '文', 'side', ['th095', 'th125'], '东方文花帖 · 东方文花帖DS'],
  ['duel', '非想天则', '雷', 'fight', ['th123'], '东方非想天则'],
  ['book', '书中见闻', '書', 'print', ['ssib', 'fds'], '东方儚月抄 · 东方智灵奇传'],
  ...[
    ['th09', '花映塚', '花'], ['th10', '风神录', '風'], ['th11', '地灵殿', '地'],
    ['th12', '星莲船', '星'], ['th13', '神灵庙', '神'], ['th14', '辉针城', '針'],
    ['th15', '绀珠传', '珠'], ['th16', '天空璋', '天'], ['th17', '鬼形兽', '鬼'],
    ['th18', '虹龙洞', '虹'], ['th19', '兽王园', '獣'], ['th20', '锦上京', '錦'],
  ].map(([id, name, mark]) => [id, name, mark, 'main', [id], '东方' + name]),
  ['side', '弹幕外传', '弾', 'side', ['th095', 'th125', 'th128', 'th143', 'th165', 'th175', 'th185'], '摄影与弹幕外传'],
  ['fighting', '格斗群像', '闘', 'fight', ['th075', 'th105', 'th123', 'th135', 'th145', 'th155'], '六部格斗作品'],
].map(([id, name, mark, category, workIds, work]) => ({
  id, name, mark, category, workIds, work, tier: 'normal', count: 3, minRarity: 'N',
  description: '收录「' + work + '」中登场的符卡。',
}))

const isExtra = card => card.tags.some(tag => ['Extra', 'Phantasm'].includes(tag))
const isStage6 = card => card.sources.some(source => /^Stage 6[AB]?$/.test(source.stage))
const isHard = card => card.sources.some(source => ['Hard', 'Lunatic'].includes(source.context))
const isFinal = card => card.tags.some(tag => /终符$|^(Last Spell|Last Word|Overdrive)$/.test(tag))

function special(id, name, mark, tier, count, minRarity, description, includes) {
  return { id, name, mark, category: 'special', work: '全部作品', workIds: [], tier, count, minRarity, description, includes }
}

export const PACKS = [
  { ...special('base', '月虹符卡包', '虹', 'base', 3, 'N', '从全部作品中随机抽取 3 张符卡。'), category: 'base' },
  ...works,
  special('rare', '稀有符卡包', '稀', 'blue', 3, 'R', '全部作品，必出 R 或以上符卡。'),
  special('extra', 'Extra 包', '幻', 'blue', 3, 'R', '收录 Extra 与 Phantasm 符卡。', isExtra),
  special('stage6', '六面首领包', '六', 'blue', 3, 'R', '收录各作第六关的符卡。', isStage6),
  special('hard', '高难精选包', '難', 'blue', 3, 'R', '收录 Hard 与 Lunatic 难度的符卡。', isHard),
  ...works.filter(pack => pack.category === 'main').map(pack => ({
    ...pack, id: 'rare-' + pack.workIds[0], name: pack.name + '·稀有', tier: 'blue', minRarity: 'R',
    description: '收录「' + pack.work + '」中 R 或以上的符卡。',
  })),
  special('super', '超稀有符卡包', '極', 'purple', 1, 'SR', '全部作品，必出 SR 或以上符卡。'),
  special('mega', '超大稀有包', '宴', 'purple', 10, 'R', '一次获得 10 张 R 或以上符卡。'),
  special('finale', '终符精选包', '終', 'purple', 1, 'N', '收录终符、Last Spell、Last Word 与 Overdrive。', isFinal),
  special('gold', '黄金符卡包', '金', 'gold', 1, 'SSR', '必出 SSR 或 UR 符卡。'),
  special('foil', '月虹辉光包', '輝', 'gold', 1, 'R', 'R 或以上符卡，辉光概率大幅提高。'),
  special('portrait', '月虹映影包', '影', 'gold', 1, 'SR', 'SR 或以上符卡，人物出现概率大幅提高。'),
]

const byId = new Map(PACKS.map(pack => [pack.id, pack]))
const tiers = ['base', 'normal', 'blue', 'purple', 'gold']
const byTier = new Map(tiers.map(tier => [tier, PACKS.filter(pack => pack.tier === tier)]))
const isCharacter = id => id.startsWith('ch:')
const pick = (items, random) => items[Math.floor(random() * items.length)]
const number = (value, fallback = 0) => Number.isSafeInteger(value) && value >= 0 ? value : fallback

// A work can feature the same spell as other works. Keep every membership,
// even for lower tiers: their owners still count toward the character pool.
export function cardInPack(card, packId) {
  const pack = byId.get(packId)
  return !!pack && !!card && RARITIES.includes(card.rarity)
    && (!pack.workIds.length || pack.workIds.some(work => card.works.includes(work)))
    && (!pack.includes || pack.includes(card))
}

export function emptySave() {
  return {
    owned: {}, foils: {}, favorites: {}, inventory: {
      base: 10, scarlet: 1, dream: 1, night: 1, photo: 1, duel: 1, book: 1,
    },
    level: 1, xp: 0, chests: 0, echoes: 0, packsOpened: 0, draws: 0,
    bestDraw: 0, opened: {}, pending: null, packId: 'base',
    lastReward: null, freeAt: 0, shelfAt: 0, claimedSlots: [], goldClaimed: 0, marketClaims: 0,
    trophies: {}, doubles: 0, dry: 0, longestDry: 0,
  }
}

function counts(input, allowed) {
  return Object.fromEntries(Object.entries(input ?? {}).filter(([key, count]) => allowed(key) && number(count) > 0))
}

const peopleCache = new WeakMap()
function peopleFor(cardsById) {
  if (!peopleCache.has(cardsById)) {
    const people = new Map()
    for (const card of cardsById.values()) {
      if (isCharacter(card.id)) continue
      for (const name of card.characters) {
        const id = 'ch:' + name
        if (!people.has(id)) people.set(id, [])
        people.get(id).push(card)
      }
    }
    peopleCache.set(cardsById, people)
  }
  return peopleCache.get(cardsById)
}

function restorePending(pending, save, cardsById) {
  const pack = byId.get(pending?.packId)
  if (!pack || !Array.isArray(pending.results) || pack.count !== pending.results.length) return null
  const results = []
  const copies = new Map()
  for (const item of pending.results) {
    const id = item?.id
    if (typeof id !== 'string' || !Object.hasOwn(save.owned, id)) return null
    copies.set(id, (copies.get(id) ?? 0) + 1)
    if (copies.get(id) > save.owned[id]) return null
    const person = isCharacter(id)
    const card = cardsById.get(id)
    const pool = person ? peopleFor(cardsById).get(id) : [card]
    if (!guestInPack(id, pack) && !pool?.some(c => cardInPack(c, pack.id))) return null
    if (!person && RARITIES.indexOf(card.rarity) < RARITIES.indexOf(pack.minRarity)) return null
    const foil = item.foil === true && !!save.foils[id]
    const isNew = item.isNew === true
    const value = person ? 32 : ECHO_VALUE[card.rarity]
    results.push({
      id, isNew, revealed: item.revealed === true, foil, newFoil: foil && item.newFoil === true,
      echoes: number(item.echoes, isNew ? 0 : value), xp: number(item.xp),
    })
  }
  return { packId: pack.id, results }
}

export function normalizeSave(input, cardsById) {
  const save = emptySave()
  if (!input || typeof input !== 'object') return save
  for (const field of ['echoes', 'packsOpened', 'chests', 'freeAt', 'shelfAt', 'goldClaimed', 'marketClaims', 'doubles', 'dry', 'longestDry']) {
    save[field] = number(input[field])
  }
  save.level = number(input.level) || 1
  save.xp = number(input.xp) % 10
  save.draws = number(input.draws, save.packsOpened * 3)
  save.owned = counts(input.owned, id => isCharacter(id) ? guests.has(id) || peopleFor(cardsById).has(id) : cardsById.has(id))
  save.foils = counts(input.foils, id => Object.hasOwn(save.owned, id))
  for (const id of Object.keys(save.foils)) save.foils[id] = Math.min(save.foils[id], save.owned[id])
  for (const id of Object.keys(save.owned)) {
    if (input.favorites?.[id] === true) save.favorites[id] = true
    // Only infer a legacy save's best draw once. Exchanging a card does
    // not disable the first naturally drawn UR in the new format.
    if (input.bestDraw === undefined) {
      save.bestDraw = Math.max(save.bestDraw, RARITIES.indexOf(cardsById.get(id)?.rarity))
    }
  }
  if (input.bestDraw !== undefined) save.bestDraw = Math.min(4, number(input.bestDraw))
  if (input.inventory && typeof input.inventory === 'object') save.inventory = counts(input.inventory, id => byId.has(id))
  save.opened = counts(input.opened, id => byId.has(id))
  save.trophies = counts(input.trophies, id => Object.hasOwn(TRACKS, id))
  if (byId.has(input.packId)) save.packId = input.packId
  if (Array.isArray(input.claimedSlots)) {
    save.claimedSlots = [...new Set(input.claimedSlots.filter(n => Number.isInteger(n) && n >= 0 && n < 6))]
  }
  if (byId.has(input.lastReward?.packId)) {
    save.lastReward = { packId: input.lastReward.packId, count: number(input.lastReward.count) }
  }
  save.pending = restorePending(input.pending, save, cardsById)
  return save
}

// An unopened first portrait must not reveal the hidden tab or market tier.
export function characterUnlocked(save) {
  return Object.keys(save.owned).some(id => isCharacter(id)
    && !save.pending?.results.some(item => item.id === id && item.isNew && !item.revealed))
}

function progress(level) {
  return Math.expm1(-0.045 * (level - 1)) / Math.expm1(-0.045 * 99)
}

function curve(level, start, at100, limit) {
  return level <= 100 ? start + (at100 - start) * progress(level)
    : limit - (limit - at100) * Math.exp(-(level - 100) / 80)
}

function weights(level) {
  const initial = [40000, 10000, 400, 20, 1]
  const target = [1000, 500, 100, 10, 1]
  const t = progress(Math.min(100, level))
  if (level <= 100) return initial.map((value, i) => value * (target[i] / value) ** t)
  const high = [0.1, 0.01, 0.001].map((limit, i) => curve(level, 0, target[i + 2] / 1611, limit))
  const low = 1 - high.reduce((sum, w) => sum + w, 0)
  return [low * 2 / 3, low / 3, ...high]
}

export function specialOdds(save, packId = 'base') {
  const { level } = save
  return {
    foil: packId === 'foil' ? curve(level, 20, 40, 50) : curve(level, 0.25, 1, 1.5),
    character: packId === 'portrait' ? curve(level, 8, 16, 20) : curve(level, 0.05, 0.2, 0.4),
  }
}

const dueUR = save => save.draws >= 499 && save.bestDraw < 4

// Percentages conditional on drawing a spell rather than a hidden portrait.
function percentages(tiers, pack, save) {
  const chances = weights(save.level).map((w, i) =>
    tiers.has(RARITIES[i]) && i >= RARITIES.indexOf(pack.minRarity) ? w : 0)
  const total = chances.reduce((a, b) => a + b, 0)
  if (!total) return chances
  const result = chances.map(weight => 100 * weight / total)
  if (result[4] && dueUR(save)) return [0, 0, 0, 0, 100]
  if (result[4] && (pack.id === 'gold' || pack.id === 'finale')) {
    const ur = pack.id === 'gold' ? curve(save.level, 5, 8, 10) : 1
    if (result[4] < 100) {
      const scale = (100 - ur) / (100 - result[4])
      for (let i = 0; i < 4; i++) result[i] *= scale
      result[4] = ur
    }
  }
  const missed = Math.max(0, save.packsOpened - 1)
  if (missed && result[0]) {
    for (const [i, cap, step] of [[2, 50, 2], [1, 80, 20]]) {
      if (save.bestDraw >= i || !result[i]) continue
      const transfer = Math.min(result[0], cap, missed * step)
      result[0] -= transfer
      result[i] += transfer
    }
  }
  return result
}

export function packOdds(cards, packId = 'base', save = emptySave()) {
  const odds = percentages(new Set(cards.map(card => card.rarity)), byId.get(packId), save)
  return Object.fromEntries(RARITIES.map((rarity, i) => [rarity, odds[i]]))
}

function weighted(chances, random) {
  let roll = random() * 100
  let last = -1
  for (let i = 0; i < chances.length; i++) {
    if (!chances[i]) continue
    last = i
    roll -= chances[i]
    if (roll < 0) return i
  }
  return last
}

function buckets(cards) {
  const grouped = new Map()
  for (const card of cards) {
    if (!grouped.has(card.rarity)) grouped.set(card.rarity, [])
    grouped.get(card.rarity).push(card)
  }
  return grouped
}

export function drawCards(cards, count = 3, random = Math.random) {
  const pool = buckets(cards)
  const odds = percentages(pool, byId.get('base'), emptySave())
  if (!odds.some(Boolean)) throw new Error('Empty pack')
  return Array.from({ length: count }, () => pick(pool.get(RARITIES[weighted(odds, random)]), random))
}

function awardXP(save, amount) {
  const total = save.xp + amount
  const levels = Math.floor(total / 10)
  return { ...save, level: save.level + levels, xp: total % 10, chests: save.chests + levels }
}

function drawCharacter(cards, pack, owned, random) {
  const candidates = new Set(cards.flatMap(card => card.characters.map(name => 'ch:' + name)))
  for (const id of guests.keys()) if (guestInPack(id, pack)) candidates.add(id)
  const ids = [...candidates]
  const missing = ids.filter(id => !owned[id])
  return pick(missing.length ? missing : ids, random)
}

export function openPack(save, packId, cards, random = Math.random) {
  const pack = byId.get(packId)
  if (!pack || !save.inventory[packId] || save.pending?.results.some(item => !item.revealed)) return save
  if (packId === 'portrait' && !characterUnlocked(save)) return save
  const pool = buckets(cards)
  if (!percentages(pool, pack, save).some(Boolean)) return save
  const state = { ...save, owned: { ...save.owned }, foils: { ...save.foils } }
  const rates = specialOdds(save, packId)
  let bonus = 0
  let high = 0
  const results = []
  for (let i = 0; i < pack.count; i++) {
    const guarantee = pool.has('UR') && dueUR(state)
    const person = !guarantee && random() >= 1 - rates.character / 100
    let id, value
    if (person) {
      id = drawCharacter(cards, pack, state.owned, random)
      value = 32
    } else {
      const tier = weighted(percentages(pool, pack, state), random)
      const rarity = RARITIES[tier]
      id = pick(pool.get(rarity), random).id
      value = ECHO_VALUE[rarity]
      state.bestDraw = Math.max(state.bestDraw, tier)
      if (tier >= 2) high++
    }
    state.draws++
    const isNew = !state.owned[id]
    const foil = random() >= 1 - rates.foil / 100
    const newFoil = foil && !state.foils[id]
    const echoes = isNew ? 0 : value
    const xp = value * (foil ? 2 : 1) + (isNew || newFoil ? 1 : 0)
    state.owned[id] = (state.owned[id] ?? 0) + 1
    if (foil) state.foils[id] = (state.foils[id] ?? 0) + 1
    state.echoes += echoes
    bonus += xp
    results.push({ id, isNew, foil, newFoil, echoes, xp, revealed: false })
  }
  state.inventory = { ...save.inventory, [packId]: save.inventory[packId] - 1 }
  if (!state.inventory[packId]) delete state.inventory[packId]
  state.packsOpened++
  state.opened = { ...save.opened, [packId]: (save.opened[packId] || 0) + 1 }
  state.pending = { packId, results }
  state.packId = packId
  state.doubles += Number(high >= 2)
  state.dry = high ? 0 : save.dry + 1
  state.longestDry = Math.max(state.dry, save.longestDry)
  return awardXP(state, bonus)
}

export function revealCards(save, index) {
  if (!save.pending) return save
  const results = save.pending.results.map((item, i) =>
    index === undefined || index === i ? { ...item, revealed: true } : item)
  return { ...save, pending: { ...save.pending, results } }
}

export function redeemCard(save, card) {
  const cost = EXCHANGE_COST[card.rarity]
  if (!cost || isCharacter(card.id) || save.owned[card.id] || save.echoes < cost) return save
  return { ...save, echoes: save.echoes - cost, owned: { ...save.owned, [card.id]: 1 } }
}

export function toggleFavorite(save, id) {
  if (!save.owned[id]) return save
  const favorites = { ...save.favorites }
  if (favorites[id]) delete favorites[id]
  else favorites[id] = true
  return { ...save, favorites }
}

// The same fifteen-minute window always produces the same shelf on reload.
// Slot claims are kept by index and cannot transfer to the following window.
const FIVE_MINUTES = 300_000
const SHELF_PERIOD = 3 * FIVE_MINUTES

function choosePack(tier, unlocked, random, displayed) {
  const packs = byTier.get(tier)
  const available = unlocked || tier !== 'gold' ? packs : packs.filter(p => p.id !== 'portrait')
  const fresh = displayed && available.filter(p => !displayed.has(p.id))
  return pick(fresh?.length ? fresh : available, random).id
}

function grant(save, packId, count = 1) {
  const inventory = { ...save.inventory, [packId]: (save.inventory[packId] ?? 0) + count }
  return { ...save, inventory, lastReward: { packId, count } }
}

export function market(save, now = Date.now()) {
  const refreshAt = (Math.floor(now / SHELF_PERIOD) + 1) * SHELF_PERIOD
  // Mix adjacent time windows to avoid long runs of the same first slot.
  let seed = Math.imul(refreshAt / SHELF_PERIOD, 0x9e3779b1)
  const random = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 2 ** 32
  }
  const unlocked = characterUnlocked(save)
  const displayed = new Set()
  const slots = Array.from({ length: 6 }, (_, index) => {
    const tier = tiers[weighted([0, 60, 24, 12, 4], random)]
    const packId = choosePack(tier, unlocked, random, displayed)
    displayed.add(packId)
    return {
      packId,
      claimed: save.shelfAt === refreshAt && save.claimedSlots.includes(index),
    }
  })
  return {
    slots, refreshAt, freeAt: save.freeAt,
    goldAvailable: Math.max(0, Math.floor(save.level / 10) - save.goldClaimed),
  }
}

export function claimSlot(save, index, now = Date.now(), expectedPackId) {
  if (!Number.isInteger(index)) return save
  const { slots, refreshAt } = market(save, now)
  const slot = slots[index]
  if (!slot || slot.claimed || (expectedPackId && expectedPackId !== slot.packId)) return save
  const claimedSlots = save.shelfAt === refreshAt ? [...save.claimedSlots, index] : [index]
  return grant({ ...save, shelfAt: refreshAt, claimedSlots, marketClaims: save.marketClaims + 1 }, slot.packId)
}

export function claimFree(save, now = Date.now()) {
  if (now < save.freeAt) return save
  return grant({ ...save, freeAt: now + FIVE_MINUTES, marketClaims: save.marketClaims + 1 }, 'base', 5)
}

export function claimGold(save, random = Math.random) {
  if (save.goldClaimed >= Math.floor(save.level / 10)) return save
  const packId = choosePack('gold', characterUnlocked(save), random)
  return grant({ ...save, goldClaimed: save.goldClaimed + 1, marketClaims: save.marketClaims + 1 }, packId)
}

export function openChest(save, random = Math.random) {
  if (!save.chests) return save
  const tier = tiers[weighted([60, 20, 10, 5, 5], random)]
  return grant({ ...save, chests: save.chests - 1 }, choosePack(tier, characterUnlocked(save), random))
}

const TRACKS = {
  packs: ['初逢月虹', '累计开启卡包', [1, 20, 100, 500]],
  market: ['常行市集', '从市场领取补给', [1, 15, 50, 200]],
  kinds: ['五彩缤纷', '开启不同种类的卡包', [2, 6, 15, 30]],
  level: ['收藏家', '提升收藏家等级', [5, 20, 50, 100]],
  spells: ['万象符录', '入册不同符卡', [10, 100, 500, 1500]],
  ur: ['虹色殿堂', '入册不同 UR 符卡', [1, 3, 10, 30]],
  foils: ['碎辉流转', '收集不同辉光符卡', [1, 5, 20, 100]],
  works: ['幻想足迹', '收集不同作品的符卡', [3, 10, 20, 30]],
  full: ['正作制霸', '集齐单部正作全部符卡', [1, 3, 6, 15]],
  extra: ['境界之外', '收集 Extra 或 Phantasm 符卡', [1, 20, 50, 150]],
  stage6: ['六面回廊', '收集第六关符卡', [1, 20, 50, 150]],
  last: ['终幕', '收集 Last Spell 或 Last Word', [1, 5, 20, 50]],
  doubles: ['双星同辉', '单包开出两张以上 SR 或更高符卡', [1, 3, 10, 30]],
  dry: ['雨过天晴', '连续开包未见 SR 或以上符卡', [3, 6, 12, 20]],
  hearts: ['心之所向', '标记红心收藏', [1, 5, 20, 100]],
  people: ['幻想乡邂逅', '收集不同人物', [1, 5, 25, 100]],
  bonds: ['本命满缘', '拥有人物并集齐其全部符卡', [1, 3, 10, 30]],
  guests: ['番外访客', '收集没有符卡的特别角色', [1, 3, 5, 7]],
}
const XP_REWARDS = [2, 4, 8, 16]
const PACK_REWARDS = ['月虹符卡包 ×3', '稀有符卡包 ×1', '超稀有符卡包 ×1', '随机金包 ×1']

export function achievements(save, cardsById) {
  const people = []
  const spells = []
  const found = new Set()
  for (const id of Object.keys(save.owned)) {
    if (isCharacter(id)) people.push(id)
    else if (cardsById.has(id)) spells.push(cardsById.get(id))
  }
  for (const card of spells) for (const work of card.works) found.add(work)
  const missing = new Set()
  for (const card of cardsById.values()) {
    if (isCharacter(card.id) || save.owned[card.id]) continue
    for (const work of card.works) missing.add(work)
  }
  const values = {
    packs: save.packsOpened, market: save.marketClaims, kinds: Object.keys(save.opened).length,
    level: save.level, spells: spells.length, ur: spells.filter(c => c.rarity === 'UR').length,
    foils: spells.filter(c => save.foils[c.id]).length, works: found.size,
    full: works.filter(p => p.category === 'main' && found.has(p.workIds[0]) && !missing.has(p.workIds[0])).length,
    extra: spells.filter(isExtra).length, stage6: spells.filter(isStage6).length,
    last: spells.filter(c => c.tags.includes('Last Spell') || c.tags.includes('Last Word')).length,
    doubles: save.doubles, dry: save.longestDry, hearts: Object.keys(save.favorites).length,
  }
  if (characterUnlocked(save)) {
    values.people = people.length
    values.bonds = people.filter(id => peopleFor(cardsById).get(id)?.every(card => save.owned[card.id])).length
    values.guests = people.filter(id => guests.has(id)).length
  }
  return Object.entries(values).map(([id, value]) => {
    const [name, description, goals] = TRACKS[id]
    const step = Math.min(save.trophies[id] || 0, goals.length)
    const complete = step === goals.length
    const target = goals[step] ?? goals.at(-1)
    const pack = id === 'bonds' ? '月虹映影包 ×1' : PACK_REWARDS[step]
    const reward = complete ? '已全部领取' : pack + ' · ' + XP_REWARDS[step] + ' 经验'
    return { id, name, description, value, target, step, ready: !complete && value >= target, complete, reward }
  })
}

export function claimAchievement(save, id, cardsById, random = Math.random) {
  const track = achievements(save, cardsById).find(item => item.id === id)
  if (!track?.ready) return save
  const { step } = track
  const packId = id === 'bonds' ? 'portrait' : ['base', 'rare', 'super'][step] ?? choosePack('gold', characterUnlocked(save), random)
  const trophies = { ...save.trophies, [id]: step + 1 }
  return grant(awardXP({ ...save, trophies }, XP_REWARDS[step]), packId, packId === 'base' ? 3 : 1)
}
