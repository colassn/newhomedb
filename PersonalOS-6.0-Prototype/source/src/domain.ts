// All monetary values are integer HK cents. The two 1000s are distinct.
export const units = [100000, 50000, 10000, 5000, 2000, 1000, 1000, 500, 200, 100, 50, 20, 10]
export const empty = () => units.map(() => 0)
export const tally = (q: number[]) => q.reduce((v, k, i) => v + k * units[i], 0)
export const counts = (q: number[]) => [q.slice(0, 6), q.slice(6)].map((xs) => xs.reduce((a, b) => a + b, 0))
export const denomination = (i: number) =>
  i < 10 ? '$' + units[i] / 100 + (i < 6 ? ' 紙幣' : ' 硬幣') : ['五毫', '兩毫', '一毫'][i - 10]
export const qtyText = (q: number[]) =>
  q.flatMap((n, i) => (n ? [denomination(i) + ' × ' + n] : [])).join('、')
export function cents(str: string) {
  const s = str.trim().replaceAll('，', ',')
  if (!/^(?:\d{1,7}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{0,2})?$/.test(s)) return 0
  const [whole, fraction = ''] = s.replaceAll(',', '').split('.')
  const v = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return v <= 999999999 ? v : 0
}
export const num = (v: number) =>
  (v / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const hk = (v: number) => 'HK$ ' + num(v)
export type Vault = { id: string; name: string; q: number[] }
export type Loan = { id: string; who: string; title: string; sum: number; paid: number; at: number }
export type Part = { id: string; amount: number }
export type Note = { id: string; text: string; done: boolean; pin: boolean; folder: string; at: number }
export type Item = { id: string; name: string; place: string; qty: number; out: number }
export type Log = {
  id: string
  at: number
  kind: string
  title: string
  detail: string
  delta?: number
  who?: string
  parts?: Part[]
  vault?: string
  to?: string
  change?: number[]
}
export type Data = {
  schema: 'demo-6-1'
  rev: number
  boxes: Vault[]
  loans: Loan[]
  notes: Note[]
  items: Item[]
  logs: Log[]
}
export type Operation = '支出' | '收入' | '轉移' | '盤點'
export const id = () =>
  globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2)
export const total = (d: Data) => d.boxes.reduce((v, b) => v + tally(b.q), 0)
export const balance = (l: Loan) => l.sum - l.paid
export const due = (d: Data, who?: string) =>
  d.loans.reduce((v, l) => v + (!who || l.who === who ? balance(l) : 0), 0)
export const persons = (d: Data) =>
  Array.from(new Set(d.loans.map((l) => l.who)))
    .map((who) => ({
      who,
      left: due(d, who),
      open: d.loans.filter((l) => l.who === who && balance(l) > 0).length,
    }))
    .sort((a, b) => b.left - a.left)
export function seed(now = Date.now()): Data {
  const t = (min: number) => now - min * 60000
  const q = (cash: number, half: number) => empty().map((_, i) => (i === 2 ? cash : i === 3 ? half : 0))
  return {
    schema: 'demo-6-1',
    rev: 0,
    boxes: [
      { id: 'daily', name: '日常錢包', q: q(10, 4) },
      { id: 'home', name: '家用保管箱', q: [1, 2, 8, 2, 2, 2, 2, 2, 2, 4, 2, 4, 2] },
    ],
    loans: [
      { id: 'one', who: '林子晴', sum: 12000, paid: 0, title: '午餐代付', at: t(114) },
      { id: 'two', who: '林子晴', sum: 20000, paid: 0, title: '車票', at: t(1560) },
      { id: 'three', who: '陳浩森', sum: 6000, paid: 0, title: '文具', at: t(3050) },
    ],
    notes: [
      { id: 'n1', text: '寄出包裹，保留收據', done: false, pin: true, folder: '生活', at: t(15) },
      { id: 'n2', text: '補充 3D 列印線材', done: false, pin: false, folder: '工作', at: t(98) },
      { id: 'n3', text: '整理書房抽屜', done: true, pin: false, folder: '家裡', at: t(300) },
    ],
    items: [
      { id: 'a1', name: 'USB-C 轉接頭', place: '書房 · 抽屜 A', qty: 3, out: 1 },
      { id: 'a2', name: '游標卡尺', place: '工作桌 · 工具盒', qty: 1, out: 0 },
      { id: 'a3', name: '白色 PLA 線材', place: '書房 · 層架 B', qty: 2, out: 0 },
    ],
    logs: [
      {
        id: 'tx1',
        at: t(65),
        kind: '支出',
        title: '日常錢包',
        delta: -10000,
        vault: 'daily',
        detail: '日用品 · $100 紙幣 × 1',
      },
      {
        id: 'tx2',
        at: t(114),
        kind: '借出',
        title: '林子晴',
        who: '林子晴',
        delta: 12000,
        detail: '午餐代付',
      },
      {
        id: 'tx3',
        at: t(800),
        kind: '收入',
        title: '家用保管箱',
        vault: 'home',
        delta: 50000,
        detail: '$500 紙幣 × 1',
      },
      { id: 'tx4', at: t(1560), kind: '借出', title: '林子晴', who: '林子晴', delta: 20000, detail: '車票' },
      { id: 'tx5', at: t(3050), kind: '借出', title: '陳浩森', who: '陳浩森', delta: 6000, detail: '文具' },
    ],
  }
}
export function record(d: Data, row: Omit<Log, 'id' | 'at'>) {
  d.logs.unshift({ ...row, id: id(), at: Date.now() })
}
function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg)
}
const validQ = (q: number[]) =>
  Array.isArray(q) && q.length === 13 && q.every((v) => Number.isSafeInteger(v) && v >= 0 && v <= 99999)
const named = (value: string) => typeof value === 'string' && !!value.trim()
const validDate = (n: number) => Number.isFinite(n) && Math.abs(n) <= 8640000000000000 - 28800000
export function validData(d: Data) {
  check(
    d?.schema === 'demo-6-1' &&
      Number.isSafeInteger(d.rev) &&
      Array.isArray(d.boxes) &&
      d.boxes.length &&
      d.rev >= 0 &&
      d.boxes.every((b) => named(b.name) && validQ(b.q)),
    '示範資料無法讀取',
  )
  for (const xs of [d.boxes, d.loans, d.notes, d.items, d.logs])
    check(
      Array.isArray(xs) && xs.every((x) => named(x.id)) && new Set(xs.map((x) => x.id)).size === xs.length,
      '示範紀錄格式不符',
    )
  for (const l of d.loans)
    check(
      named(l.who) &&
        named(l.title) &&
        validDate(l.at) &&
        l.sum > 0 &&
        Number.isSafeInteger(l.sum) &&
        Number.isSafeInteger(l.paid) &&
        l.paid >= 0 &&
        l.paid <= l.sum,
      '借還金額不符',
    )
  for (const n of d.notes)
    check(
      typeof n.text === 'string' &&
        n.text.trim() &&
        typeof n.folder === 'string' &&
        validDate(n.at) &&
        typeof n.done === 'boolean' &&
        typeof n.pin === 'boolean',
      '備忘格式不符',
    )
  for (const i of d.items)
    check(
      named(i.name) &&
        typeof i.place === 'string' &&
        Number.isSafeInteger(i.qty) &&
        Number.isInteger(i.out) &&
        i.out >= 0 &&
        i.qty > 0 &&
        i.qty >= i.out,
      '物品數量不符',
    )
  for (const row of d.logs)
    check(
      named(row.kind) &&
        named(row.title) &&
        typeof row.detail === 'string' &&
        validDate(row.at) &&
        (row.delta === undefined || Number.isSafeInteger(row.delta)),
      '紀錄無法讀取',
    )
  return d
}
// Exact change with a bounded, memoized search. Greedy alone fails for $6 with $5 and three $2.
export function changeFor(value: number, stock?: number[]) {
  if (!Number.isSafeInteger(value) || value <= 0 || value % 10 !== 0) return null
  const max = stock || units.map((_, i) => (i === 6 ? 0 : 99999))
  if (!validQ(max)) return null
  const q = empty(),
    room = units.map((_, i) => tally(max.map((n, j) => (j >= i ? n : 0))))
  // Skip branches that cannot make the remaining cents with available units.
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  const multiples = units.map((_, i) =>
    units.reduce((divisor, u, j) => (j >= i && max[j] ? gcd(divisor, u) : divisor), 0),
  )
  const failed = new Set<string>()
  function visit(i: number, v: number): boolean {
    if (!v) return true
    if (i >= 13 || v > room[i] || v % multiples[i] !== 0 || failed.has(i + '-' + v)) return false
    const low = Math.max(0, Math.ceil((v - (room[i + 1] || 0)) / units[i]))
    for (let n = Math.min(max[i], Math.floor(v / units[i])); n >= low; n--) {
      q[i] = n
      if (visit(i + 1, v - n * units[i])) return true
    }
    q[i] = 0
    failed.add(i + '-' + v)
    return false
  }
  return visit(0, value) ? q : null
}
export function cashMove(d: Data, op: Operation, src: string, dst: string, q: number[], memo: string) {
  check(['收入', '支出', '盤點', '轉移'].includes(op), '未知的操作')
  const a = d.boxes.find((x) => x.id === src),
    b = d.boxes.find((x) => x.id === dst)
  check(a && validQ(q), '請核對面額')
  const dir = op === '收入' ? 1 : -1
  const change = q.map((n, i) => (op === '盤點' ? n - a.q[i] : n * dir))
  check(change.some(Boolean), '數量沒有變動')
  const after = a.q.map((n, i) => n + change[i])
  check(validQ(after), '面額不足或數量超出範圍')
  if (op === '轉移') {
    check(b && b.id !== src, '請選擇不同的保管箱')
    const next = b.q.map((n, i) => n + q[i])
    check(validQ(next), '目標箱數量超出範圍')
    b.q = next
  }
  a.q = after
  const title = op === '轉移' ? a.name + ' 至 ' + b!.name : a.name
  record(d, {
    kind: op,
    title,
    delta: op === '轉移' ? 0 : tally(change),
    vault: src,
    to: op === '轉移' ? dst : undefined,
    change,
    detail: [memo, op === '轉移' ? hk(tally(q)) : '', op === '盤點' ? '實盤 ' + hk(tally(q)) : qtyText(q)]
      .filter(Boolean)
      .join(' · '),
  })
}
export function lend(d: Data, who: string, sum: number, title: string) {
  check(who.trim() && Number.isSafeInteger(sum) && sum > 0, '請核對姓名和金額')
  const l = { who: who.trim(), sum, paid: 0, at: Date.now(), id: id(), title: title.trim() || '借出' }
  d.loans.unshift(l)
  record(d, { kind: '借出', who: l.who, title: l.who, delta: sum, detail: l.title })
}
export function allocation(d: Data, who: string, sum: number, ids: string[]) {
  check(Number.isSafeInteger(sum) && sum > 0 && new Set(ids).size === ids.length, '請核對金額或所選明細')
  let rest = sum
  const parts: Part[] = []
  for (const key of ids) {
    const l = d.loans.find((x) => x.id === key && x.who === who)
    check(l, '借款資料已變更，請重新選擇')
    const amount = Math.min(rest, balance(l))
    if (amount) {
      parts.push({ id: key, amount })
      rest -= amount
    }
  }
  check(rest === 0, '收款超過所選借款的未清金額')
  return parts
}
export function receive(d: Data, who: string, sum: number, ids: string[], memo: string) {
  const parts = allocation(d, who, sum, ids)
  const detail = parts.map((p) => {
    const l = d.loans.find((x) => x.id === p.id)!
    l.paid += p.amount
    return l.title + ' ' + hk(p.amount)
  })
  record(d, {
    kind: '收款',
    who,
    title: who,
    delta: -sum,
    detail: [memo, ...detail].filter(Boolean).join(' · '),
    parts,
  })
}
