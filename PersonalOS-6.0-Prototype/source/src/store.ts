import { seed, validData, type Data } from './domain'
const key = 'psos.sandbox.six.04x05.v1'
const draftKey = key + '.draft'
let writable = false
try {
  const k = key + '.probe'
  localStorage.setItem(k, '1')
  localStorage.removeItem(k)
  writable = true
} catch {}
export const persistent = writable
export const isOurData = (e: StorageEvent) => e.key === key
export function read(): Data {
  const raw = writable ? localStorage.getItem(key) : null
  if (raw !== null) return validData(JSON.parse(raw))
  const d = seed()
  if (writable) localStorage.setItem(key, JSON.stringify(d))
  return d
}
export function update(old: Data, apply: (d: Data) => void, reset = false) {
  if (writable && !reset) {
    const existing = localStorage.getItem(key)
    if (!existing || JSON.parse(existing).rev !== old.rev)
      throw Error('另一分頁已修改資料，請取消後重新載入。')
  }
  const d = reset ? seed() : structuredClone(old)
  apply(d)
  d.rev = old.rev + 1
  validData(d)
  if (writable) {
    try {
      localStorage.setItem(key, JSON.stringify(d))
    } catch {
      throw Error('此瀏覽器無法保存，請保留輸入內容。')
    }
  }
  if (reset) writeDrafts([])
  return d
}
export type Draft = { text: string; folder: string; pin: boolean; id?: string }
let local: Draft[] = []
export function readDrafts(): Draft[] {
  if (!writable) return local
  try {
    const rows = JSON.parse(localStorage.getItem(draftKey) || '[]')
    return Array.isArray(rows)
      ? rows.filter(
          (x) =>
            typeof x?.text === 'string' &&
            typeof x.folder === 'string' &&
            typeof x.pin === 'boolean' &&
            (x.id === undefined || typeof x.id === 'string'),
        )
      : []
  } catch {
    return []
  }
}
export function readDraft(id?: string) {
  return readDrafts().find((d) => d.id === id)
}
function writeDrafts(rows: Draft[]) {
  local = rows
  if (!writable) return true
  try {
    if (rows.length) localStorage.setItem(draftKey, JSON.stringify(rows))
    else localStorage.removeItem(draftKey)
    return true
  } catch {
    return false
  }
}
export function draft(d: Draft | null, id?: string) {
  const rows = readDrafts().filter((item) => item.id !== id)
  if (d) rows.unshift(d)
  return writeDrafts(rows)
}
