import { migrateLegacy } from './legacy.js'

// Keep v1 readable by older releases. The checksum catches accidental damage.
const KEY = 'gensou-spellcard-gallery:v1'
const MIRROR = KEY + ':mirror'

function checksum(text) {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function encode(save) {
  const { _checksum, ...fields } = save
  return JSON.stringify({ ...fields, _checksum: checksum(JSON.stringify(fields)) })
}

function decode(raw) {
  const parsed = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('存档格式错误')
  const { _checksum, ...fields } = parsed
  if (_checksum !== undefined && _checksum !== checksum(JSON.stringify(fields))) {
    throw new Error('存档校验失败')
  }
  // v1 also had an owned dictionary. A syntactically valid but truncated
  // structure must not win over a valid mirror and erase the collection.
  if (!fields.owned || typeof fields.owned !== 'object' || Array.isArray(fields.owned)
      || Object.values(fields.owned).some(n => !Number.isSafeInteger(n) || n <= 0)) {
    throw new Error('存档格式错误')
  }
  return migrateLegacy(fields)
}

// A renderer can still see its old localStorage snapshot just after another
// tab released a Web Lock. Keep a short-lived write receipt (no game data)
// in IndexedDB, whose read-write transactions also serialize older browsers.
const RETRY = Symbol('stale snapshot')
function transactionLock(run, checkReceipt) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(KEY + ':locks', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('lock')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        const tx = db.transaction('lock', 'readwrite')
        tx.onabort = () => reject(tx.error)
        const lock = tx.objectStore('lock')
        const request = lock.get(KEY)
        request.onsuccess = () => {
          try {
            const receipt = request.result
            const before = localStorage.getItem(KEY)
            if (checkReceipt && receipt?.expires > Date.now() &&
                receipt.digest !== checksum(before ?? '')) {
              resolve(RETRY)
              return
            }
            // Once localStorage committed, a failed receipt must not replay the action.
            resolve(run())
            const after = localStorage.getItem(KEY)
            if (before !== after) lock.put({ digest: checksum(after ?? ''), expires: Date.now() + 1000 }, KEY)
          } catch (error) { reject(error) }
        }
      } catch (error) {
        reject(error)
      } finally {
        db.close()
      }
    }
  })
}

async function exclusive(task, warn) {
  // Fall back only if acquiring the lock failed. Never replay a reducer.
  let started = false
  const run = () => {
    started = true
    return task()
  }
  async function locked(hasLock) {
    try {
      if (globalThis.indexedDB) {
        // A manual import, a cleared key or an older client can also change
        // the value. Recheck after allowing queued storage events to arrive.
        for (let attempt = 0; ; attempt++) {
          const result = await transactionLock(run, attempt < 3)
          if (result !== RETRY) return result
          await new Promise(resolve => setTimeout(resolve, 5 * (attempt + 1)))
        }
      }
    } catch (error) {
      if (started) throw error
    }
    if (!hasLock) warn('浏览器无法协调多个页面的存档，请只打开一个游戏页面。')
    return run()
  }
  try {
    if (globalThis.navigator?.locks) return await navigator.locks.request(KEY, () => locked(true))
  } catch (error) {
    if (started) throw error
  }
  return locked(false)
}

export function createStore({ normalize, onChange = () => {}, onWarning = () => {} }) {
  let current
  let memoryOnly = false
  let closed = false
  const warnings = new Set()

  function warn(message) {
    if (warnings.has(message)) return
    warnings.add(message)
    onWarning(message)
  }

  function useMemory() {
    memoryOnly = true
    warn('浏览器无法保存进度，后续更改仅保留在当前页面，刷新后会丢失。')
  }

  function load() {
    if (memoryOnly) return current
    let damaged = false
    try {
      for (const key of [KEY, MIRROR]) {
        const raw = localStorage.getItem(key)
        if (raw === null) continue
        try {
          const save = normalize(decode(raw))
          if (key === MIRROR) warn('主存档缺失或损坏，已从备用存档恢复。')
          return save
        } catch {
          damaged = true
          // Never replace the only copy of a malformed save, even when full.
          try {
            localStorage.setItem(key + ':damaged:' + checksum(raw), raw)
          } catch {
            useMemory()
          }
        }
      }
    } catch {
      useMemory()
    }
    if (damaged) warn('存档损坏，原始数据已保留，无法恢复完整进度。')
    if ((damaged || memoryOnly) && current) return current
    return normalize(null)
  }

  function commit(reducer) {
    if (closed) throw new Error('存档已关闭')
    const latest = load()
    const next = reducer(latest)
    if (!next || typeof next !== 'object' || Array.isArray(next) || typeof next.then === 'function') {
      throw new TypeError('存档更新必须同步返回存档对象')
    }
    if (next !== latest && !memoryOnly) {
      const raw = encode(next)
      try {
        localStorage.setItem(KEY, raw)
        try {
          localStorage.setItem(MIRROR, raw)
        } catch {
          warn('主存档已保存，备用存档未能更新。')
        }
      } catch {
        useMemory()
      }
    }
    current = next
    return current
  }

  function sync(event) {
    if (closed || memoryOnly) return
    if (event.type === 'storage' && event.key !== KEY && event.key !== null) return
    if (event.type === 'pageshow' && !event.persisted) return
    // Event payloads can arrive out of date after a tab was suspended.
    current = load()
    onChange(current)
  }

  current = load()
  globalThis.addEventListener?.('storage', sync)
  globalThis.addEventListener?.('pageshow', sync)
  return {
    read: () => current,
    update: reducer => exclusive(() => commit(reducer), warn),
    close() {
      closed = true
      globalThis.removeEventListener?.('storage', sync)
      globalThis.removeEventListener?.('pageshow', sync)
    },
  }
}

export { encode as encodeSave, decode as decodeSave }
