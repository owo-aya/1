import { $, html, icon, notify, showInfo } from './ui.js'
import { encodeSave, decodeSave } from './store.js'

const PREFIX = 'YH1.'
const LIMIT = 1024 * 1024
const invalid = '存档格式有误，请检查是否复制了完整的存档码。'
const tooLarge = '存档过大，请选择 1 MB 以内的游戏备份。'
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)

export async function exportCode(save) {
  const json = encodeSave(save)
  const data = new Blob([json])
  if (data.size > LIMIT) throw new Error(tooLarge)
  if (!globalThis.CompressionStream || !globalThis.DecompressionStream) return json
  const gzip = data.stream().pipeThrough(new CompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(gzip).arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  const code = PREFIX + btoa(binary)
  return code.length > LIMIT ? json : code
}

async function unpack(text) {
  if (!globalThis.DecompressionStream) throw new Error('浏览器不支持解压，请使用新版浏览器导入。')
  const bytes = Uint8Array.from(atob(text), ch => ch.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const reader = stream.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0
  let json = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.length
      if (size > LIMIT) throw new Error(tooLarge)
      json += decoder.decode(value, { stream: true })
    }
    return json + decoder.decode()
  } finally {
    await reader.cancel().catch(() => {})
  }
}

// A migration may add defaults, but importing must never silently discard data.
function preserved(source, target) {
  if (source === target) return true
  if (Array.isArray(source)) {
    return Array.isArray(target) && source.length === target.length &&
      source.every((value, i) => preserved(value, target[i]))
  }
  return isObject(source) && isObject(target) &&
    Object.keys(source).every(k => Object.hasOwn(target, k) && preserved(source[k], target[k]))
}

export async function importCode(input, normalize = s => s) {
  if (typeof input !== 'string' || !input.trim()) throw new Error('请先粘贴存档码或选择备份文件。')
  if (input.length > LIMIT) throw new Error(tooLarge)
  const text = input.trim()
  let parsed
  try {
    const raw = text.startsWith(PREFIX) ? await unpack(text.slice(PREFIX.length)) : text
    parsed = decodeSave(raw)
  } catch (error) {
    if (error.message === tooLarge || /校验失败|不支持解压/.test(error.message)) throw error
    throw new Error(invalid)
  }
  if (!isObject(parsed.owned) || ![parsed.echoes, parsed.packsOpened].every(n => Number.isSafeInteger(n) && n >= 0) ||
      !Object.values(parsed.owned).every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new Error(invalid)
  }
  const save = normalize(parsed)
  if (!preserved(parsed, save)) throw new Error('有无法识别的卡片或进度，已取消导入。请检查存档版本。')
  return save
}

function summary(save) {
  return 'Lv.' + (save.level ?? 1) + ' · 收录 ' + Object.keys(save.owned).length +
    ' 种 · 已开 ' + save.packsOpened + ' 包 · ' + save.echoes + ' 余响'
}

function confirmImport(options, save, originalText) {
  const before = options.read()
  showInfo('替换本机存档？', `
    <section><h3>当前进度</h3><p>${html(summary(before))}</p></section>
    <section><h3>导入后</h3><p>${html(summary(save))}</p></section>
    <p class="note">导入会覆盖本机的收藏、卡包和成就，无法撤销。若要保留当前进度，请先取消并下载备份。</p>
    <div class="actions">
      <button class="secondary" id="backup-cancel">取消</button>
      <button class="primary" id="backup-confirm">确认替换</button>
    </div>
    <p class="note" id="backup-error" role="alert"></p>`, 'settings')
  const cancel = $('backup-cancel')
  const confirm = $('backup-confirm')
  const error = $('backup-error')
  cancel.focus()
  cancel.onclick = () => {
    showSettings(options)
    $('backup-input').value = originalText
    $('backup-input').focus()
  }
  confirm.onclick = async () => {
    cancel.disabled = confirm.disabled = true
    try {
      // Compare with the current disk value inside the same locked update.
      // The latest storage event may still be queued in another tab.
      let replaced = false
      await options.update(latest => {
        if (JSON.stringify(options.normalize(before)) !== JSON.stringify(options.normalize(latest))) return latest
        replaced = true
        return save
      })
      if (!replaced) {
        error.textContent = '本机进度已变化，请取消并重新核对。'
        cancel.disabled = false
        return
      }
      if (confirm.isConnected && $('info').open) $('info').close()
      notify('已导入存档')
    } catch {
      error.textContent = '导入失败，请重试。'
      cancel.disabled = confirm.disabled = false
    }
  }
}

export function showSettings(options) {
  showInfo('设置与存档', `
    <section>
      <h3>${html(summary(options.read()))}</h3>
      <p class="note">进度自动保存在当前浏览器。换设备或清理网站数据前，请先备份。</p>
      <div class="actions">
        <button class="primary" id="backup-copy">复制存档码</button>
        <button class="secondary" id="backup-download">${icon('download')}下载备份</button>
      </div>
      <textarea readonly hidden id="backup-output" rows="3" aria-label="导出的存档码"></textarea>
    </section>
    <section>
      <h3>恢复存档</h3>
      <textarea id="backup-input" rows="3" spellcheck="false" autocapitalize="off" aria-label="存档码或 JSON" placeholder="在这里粘贴存档码或旧版 JSON"></textarea>
      <div class="actions">
        <button class="primary" id="backup-import">导入存档码</button>
        <button class="secondary" id="backup-choose">从文件导入</button>
        <input type="file" hidden id="backup-file" accept=".txt,.json,text/plain,application/json">
      </div>
    </section>
    <p id="backup-status" class="note" role="status"></p>
    <section>
      <details><summary>玩法说明</summary>
        <p>选择卡包，逐张翻开或一次揭晓。每累计 10 格经验升 1 级，点顶部等级可领取宝箱。</p>
        <p>重复符卡会带来余响。在图鉴中查看未收录的符卡，可用余响兑换。集市每 5 分钟可领 5 包基础包，货架每 15 分钟刷新。</p>
      </details>
      <p class="note">本作是东方 Project 非官方同人作品。原作归上海爱丽丝幻乐团等权利人所有。符卡资料来自 <a href="https://thwiki.cc/分类:官作符卡列表" target="_blank" rel="noopener">THBWiki ↗</a>。</p>
    </section>`, 'settings')

  const input = $('backup-input')
  const output = $('backup-output')
  const file = $('backup-file')
  const status = $('backup-status')
  const buttons = $('info-body').querySelectorAll('button')
  const active = () => input.isConnected && $('info').open
  async function run(task) {
    if (input.disabled) return
    status.textContent = ''
    input.disabled = true
    buttons.forEach(button => { button.disabled = true })
    try {
      await task()
    } catch (error) {
      status.textContent = error.message || '操作失败，请重试。'
    } finally {
      input.disabled = false
      buttons.forEach(button => { button.disabled = false })
    }
  }

  $('backup-copy').onclick = () => run(async () => {
    const code = await exportCode(options.read())
    if (!active()) return
    try {
      await navigator.clipboard.writeText(code)
      status.textContent = '已复制存档码，请妥善保存。'
    } catch {
      output.hidden = false
      output.value = code
      output.focus()
      output.select()
      status.textContent = '无法自动复制，请手动复制上方已选中的存档码。'
    }
  })
  $('backup-download').onclick = () => run(async () => {
    const code = await exportCode(options.read())
    if (!active()) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }))
    link.download = 'THSpellGacha-' + new Date().toISOString().slice(0, 10) + '.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  })
  async function preview(text) {
    const save = await importCode(text, options.normalize)
    if (active()) confirmImport(options, save, text)
  }
  $('backup-import').onclick = () => run(() => preview(input.value))
  $('backup-choose').onclick = () => file.click()
  file.onchange = () => run(async () => {
    const selected = file.files[0]
    if (!selected) return
    file.value = ''
    if (selected.size > LIMIT) throw new Error(tooLarge)
    await preview(await selected.text())
  })
}
