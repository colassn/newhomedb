import test from 'node:test'
import assert from 'node:assert/strict'
import {
  seed,
  empty,
  total,
  tally,
  counts,
  cents,
  changeFor,
  cashMove,
  validData,
  lend,
  due,
  receive,
  allocation,
  persons,
  balance,
  units,
  denomination,
} from '../src/domain.ts'
const create = () => seed(1800000000000)

test('香港現金保留 13 個面額，兩種十元不合併', () => {
  const d = validData(create())
  assert.equal(total(d), 420000)
  assert.equal(due(d), 38000)
  assert.equal(units.length, 13)
  assert.equal(denomination(5), '$10 紙幣')
  assert.equal(denomination(6), '$10 硬幣')
  assert.deepEqual(counts(d.boxes[0].q), [14, 0])
  assert.deepEqual(counts(d.boxes[1].q), [17, 18])
})
test('以分計算，拒絕小數溢位、負數與不合法的千位分組', () => {
  for (const s of ['-1', '0.004', '12,00', '1e4', 'NaN', '', '9,999,999.999', '10,000,000'])
    assert.equal(cents(s), 0)
  for (const [s, c] of [
    ['0.29', 29],
    ['0.01', 1],
    ['8.9', 890],
    ['1,200.10', 120010],
    ['9,999,999.99', 999999999],
  ])
    assert.equal(cents(s), c)
  assert.equal(changeFor(29), null)
})
test('面額搜尋可以放回五元，再改拿三枚兩元', () => {
  const q = empty()
  q[7] = 1
  q[8] = 3
  const result = changeFor(600, q)
  assert.equal(result[7], 0)
  assert.equal(result[8], 3)
  assert.equal(changeFor(800, q), null)
  assert.equal(changeFor(5000, q), null)
  assert.equal(changeFor(0), null)
})
test('隨機小額庫存逐項比對所有可支付金額', () => {
  let n = 19
  for (let j = 0; j < 20; j++) {
    const q = units.map((_, i) => (i < 5 ? 0 : (n = (n * 17) % 997) % 3))
    const can = new Set([0])
    q.forEach((count, i) => {
      for (let k = 0; k < count; k++) for (const prev of Array.from(can)) can.add(prev + units[i])
    })
    for (let a = 10; a <= tally(q) + 10; a += 10) {
      const result = changeFor(a, q)
      assert.equal(!!result, can.has(a))
      if (result) {
        assert.equal(tally(result), a)
        assert.ok(result.every((v, i) => v <= q[i]))
      }
    }
  }
})
test('支出百元只扣一次，借款待收不動', () => {
  const d = create(),
    q = changeFor(10000, d.boxes[0].q),
    len = d.logs.length
  cashMove(d, '支出', 'daily', '', q, '午餐')
  assert.equal(d.logs.length, len + 1)
  assert.equal(d.logs[0].delta, -10000)
  assert.equal(total(d), 410000)
  assert.equal(d.boxes[0].q[2], 9)
  assert.equal(due(d), 38000)
})
test('同額異幣的盤點也要留下紀錄', () => {
  const d = create(),
    q = d.boxes[1].q.slice()
  q[5]--
  q[6]++
  cashMove(d, '盤點', 'home', '', q, '')
  assert.deepEqual(counts(d.boxes[1].q), [16, 19])
  assert.equal(d.logs[0].delta, 0)
  assert.equal(total(d), 420000)
  assert.throws(() => cashMove(d, '盤點', 'home', '', q, ''), /沒有變動/)
})
test('保管箱轉移保持總額，失敗時兩個箱都不變', () => {
  const d = create(),
    q = changeFor(5000)
  cashMove(d, '轉移', 'daily', 'home', q, '')
  assert.equal(tally(d.boxes[0].q), 115000)
  assert.equal(tally(d.boxes[1].q), 305000)
  assert.equal(total(d), 420000)
  assert.equal(d.logs[0].delta, 0)
  const before = structuredClone(d)
  for (const fn of [
    () => cashMove(d, '轉移', 'daily', 'daily', q, ''),
    () => cashMove(d, '支出', 'daily', '', changeFor(100000), ''),
    () => cashMove(d, '收入', 'home', '', [1], ''),
    () => cashMove(d, '錯誤', 'home', '', q, ''),
  ])
    assert.throws(fn)
  assert.deepEqual(d, before)
})
test('同一人按指定順序分配收款，現金不連動', () => {
  const d = create(),
    who = '測試人物'
  lend(d, who, 20000, '一')
  lend(d, who + ' ', 8000, '二')
  const ids = d.loans
    .slice(0, 2)
    .map((x) => x.id)
    .reverse()
  receive(d, who, 23000, ids, '分次收款')
  assert.deepEqual(
    d.logs[0].parts.map((p) => p.amount),
    [20000, 3000],
  )
  assert.equal(due(d, who), 5000)
  assert.equal(total(d), 420000)
  assert.equal(persons(d).find((x) => x.who === who).open, 1)
})
test('指定一筆部分收款，拒絕超收、跨人與重複指定', () => {
  const d = create(),
    who = d.loans[0].who
  receive(d, who, 5000, ['one'], '')
  assert.equal(balance(d.loans[0]), 7000)
  assert.equal(due(d), 33000)
  const before = structuredClone(d)
  assert.throws(() => receive(d, who, 7001, ['one'], ''), /超過/)
  assert.throws(() => allocation(d, who, 500, ['one', 'one']))
  assert.throws(() => allocation(d, who, 500, ['three']))
  assert.throws(() => allocation(d, who, -1, ['one']))
  assert.deepEqual(d, before)
})
test('損毀、重複識別碼或不完整的資料不進入畫面', () => {
  for (const mutate of [
    (d) => d.boxes[0].q.pop(),
    (d) => (d.notes[0].at = null),
    (d) => (d.items[2].out = 5),
    (d) => (d.loans[0].paid = 80000),
    (d) => d.logs.push(d.logs[0]),
    (d) => (d.loans[1].title = null),
    (d) => (d.boxes = []),
    (d) => (d.rev = -1),
  ]) {
    const d = create()
    mutate(d)
    assert.throws(() => validData(d))
  }
})
