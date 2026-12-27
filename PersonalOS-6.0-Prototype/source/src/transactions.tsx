import { useState } from 'preact/hooks'
import {
  allocation,
  balance,
  cashMove,
  cents,
  changeFor,
  denomination,
  due,
  empty,
  hk,
  lend,
  num,
  persons,
  qtyText,
  receive,
  tally,
  units,
  type Operation,
} from './domain'
import { Field, I, Line, Money, Seg, Sheet, stamp, useApp, type Panel } from './ui'
function Amount({
  text,
  change,
  focus = true,
  presets = [50, 100, 200, 500],
}: {
  text: string
  change: (s: string) => void
  focus?: boolean
  presets?: number[]
}) {
  return (
    <div class="amount-input">
      <label>
        <span>HK$</span>
        <input
          data-focus={focus ? 'yes' : undefined}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={12}
          value={text}
          aria-label="金額"
          placeholder="0.00"
          onInput={(e) => change(e.currentTarget.value)}
        />
      </label>
      <div class="presets">
        {presets.map((x) => (
          <button key={x} onClick={() => change(String(x))}>
            ${x}
          </button>
        ))}
      </div>
    </div>
  )
}
function VaultSelect({
  title,
  value,
  change,
  skip,
}: {
  title: string
  value: string
  change: (value: string) => void
  skip?: string
}) {
  const { d } = useApp()
  return (
    <Field name={title}>
      <select value={value} onChange={(e) => change(e.currentTarget.value)}>
        {d.boxes
          .filter((b) => b.id !== skip)
          .map((b) => (
            <option value={b.id} key={b.id}>
              {b.name}　{hk(tally(b.q))}
            </option>
          ))}
      </select>
    </Field>
  )
}
function DenomEditor({ q, set, limit }: { q: number[]; set: (v: number[]) => void; limit?: number[] }) {
  const put = (i: number, n: number) => {
    const next = q.slice()
    next[i] = Math.max(0, Math.min(limit?.[i] ?? 99999, n))
    set(next)
  }
  return (
    <div class="quantities">
      {units.map((_, i) => (
        <div key={i}>
          <span>
            {denomination(i)}
            {limit && <small>可用 {limit[i]}</small>}
          </span>
          <button
            class="icon"
            aria-label={'減少' + denomination(i)}
            disabled={!q[i]}
            onClick={() => put(i, q[i] - 1)}
          >
            <I n="Minus" s={17} />
          </button>
          <input
            inputMode="numeric"
            aria-label={denomination(i) + '數量'}
            maxLength={5}
            value={q[i]}
            onFocus={(e) => e.currentTarget.select()}
            onInput={(e) => {
              const a = e.currentTarget
              const n = Number(a.value.replace(/\D/g, ''))
              put(i, n)
              a.value = String(Math.min(limit?.[i] ?? 99999, n))
            }}
          />
          <button
            class="icon"
            aria-label={'增加' + denomination(i)}
            disabled={q[i] >= (limit?.[i] ?? 99999)}
            onClick={() => put(i, q[i] + 1)}
          >
            <I n="Plus" s={17} />
          </button>
        </div>
      ))}
    </div>
  )
}
export function CashForm({ info }: { info: Panel }) {
  const { d, save, close } = useApp()
  const [op, setOp] = useState<Operation>(info.op || '支出'),
    [src, setSrc] = useState(info.box || d.boxes[0].id)
  const b = d.boxes.find((x) => x.id === src)!
  const [dst, setDst] = useState(d.boxes.find((x) => x.id !== src)?.id || '')
  const [manual, setManual] = useState(op === '盤點'),
    [q, setQ] = useState(op === '盤點' ? b.q.slice() : empty()),
    [text, set] = useState(''),
    [why, reason] = useState('')
  const [review, preview] = useState(false),
    [err, error] = useState('')
  const before = tally(b.q),
    v = tally(q),
    after = op === '盤點' ? v : before + (op === '收入' ? v : -v)
  const reset = (kind: Operation, id: string) => {
    error('')
    setOp(kind)
    setSrc(id)
    setDst(d.boxes.find((x) => x.id !== id)?.id || '')
    setManual(kind === '盤點')
    setQ(kind === '盤點' ? d.boxes.find((x) => x.id === id)!.q.slice() : empty())
    set('')
  }
  function check() {
    error('')
    if (op === '轉移' && (!dst || dst === src)) return error('請選擇另一個保管箱。')
    const value = manual ? v : cents(text)
    if (op !== '盤點' && (!value || value % 10)) return error('請輸入正數，現金最小單位為 HK$0.10。')
    if (op === '盤點' && q.every((n, i) => n === b.q[i])) return error('目前數量與帳面相同，無需調整。')
    if (!manual) {
      if (op !== '收入' && value > before) return error('此箱餘額不足，請換一個保管箱。')
      const suggested = changeFor(value, op === '收入' ? undefined : b.q)
      if (!suggested) return error('此箱的面額無法剛好湊足，請改金額或更換保管箱。')
      setQ(suggested)
    }
    preview(true)
  }
  function changeMode() {
    if (!manual) setQ(changeFor(cents(text), op === '收入' ? undefined : b.q) || empty())
    else set(v ? (v / 100).toFixed(2) : '')
    error('')
    setManual(!manual)
  }
  const dirty = !!(text || why || (manual && q.some((v, i) => v !== (op === '盤點' ? b.q[i] : 0))))
  const submit = () => {
    if (save((data) => cashMove(data, op, src, dst, q, why.trim()), op + '完成 · ' + hk(v))) close()
  }
  if (review)
    return (
      <Sheet
        dirty
        title={'核對' + op}
        back={() => preview(false)}
        buttons={
          <>
            <button class="secondary" onClick={() => preview(false)}>
              修改
            </button>
            <button class="primary" onClick={submit}>
              確認{op}
            </button>
          </>
        }
      >
        <div class="review-total">
          <small>{op === '盤點' ? '實盤金額' : op + '金額'}</small>
          <Money value={v} />
        </div>
        <Line label={op === '轉移' ? '轉出' : '保管箱'}>{b.name}</Line>
        {op === '轉移' && <Line label="轉入">{d.boxes.find((x) => x.id === dst)?.name}</Line>}
        <Line label="原餘額">{hk(before)}</Line>
        <Line label={op === '轉移' ? '轉出後餘額' : '新餘額'}>{hk(after)}</Line>
        {op === '盤點' && <Line label="差額">{hk(v - before)}</Line>}
        {why && <Line label="說明">{why}</Line>}
        <div class="review-note">
          <b>{op === '盤點' ? '實盤面額' : '確認使用的面額'}</b>
          <p>{qtyText(q) || '全部面額為零'}</p>
          <button
            class="text"
            onClick={() => {
              setManual(true)
              preview(false)
            }}
          >
            調整面額
          </button>
        </div>
      </Sheet>
    )
  return (
    <Sheet
      dirty={dirty}
      title={op === '盤點' ? '點算現金' : '記現金'}
      wide={manual}
      error={err}
      buttons={
        <>
          {manual && (
            <div class="mini-total">
              <small>合計</small>
              <b>{hk(v)}</b>
            </div>
          )}
          <button class="primary" onClick={check}>
            核對{op}
          </button>
        </>
      }
    >
      <Seg labels={['支出', '收入', '盤點', '轉移']} value={op} change={(s) => reset(s as Operation, src)} />
      <VaultSelect
        title={op === '轉移' ? '轉出保管箱' : '保管箱'}
        value={src}
        change={(id) => reset(op, id)}
      />
      {op === '轉移' && <VaultSelect title="轉入保管箱" value={dst} skip={src} change={setDst} />}
      {!manual && (
        <Amount
          text={text}
          change={(v) => {
            set(v)
            error('')
          }}
        />
      )}
      {op !== '盤點' && (
        <button class="text mode" onClick={changeMode}>
          <I n={manual ? 'Calculator' : 'Coins'} s={18} />
          {manual ? '改用總額' : '自行選擇紙幣與硬幣'}
        </button>
      )}
      {manual ? (
        <>
          <p class="hint">
            {op === '盤點' ? '請填各面額的實際數量，確認後會調整本箱餘額。' : '請填這次使用的張數或枚數。'}
          </p>
          <DenomEditor
            q={q}
            set={(q) => {
              setQ(q)
              error('')
            }}
            limit={op === '支出' || op === '轉移' ? b.q : undefined}
          />
        </>
      ) : (
        <p class="hint">下一步會列出建議面額，確認後才入帳。</p>
      )}
      <Field name="說明（選填）">
        <input
          placeholder="例如　午餐"
          maxLength={60}
          value={why}
          onInput={(e) => reason(e.currentTarget.value)}
        />
      </Field>
    </Sheet>
  )
}
export function LoanForm({ info }: { info: Panel }) {
  const { d, save, close } = useApp(),
    pay = !!info.pay
  const people = persons(d).filter((x) => !pay || x.left > 0),
    initial = info.who || ''
  const ids = (w: string) =>
    d.loans
      .filter((l) => l.who === w && balance(l) > 0)
      .sort((a, b) => a.at - b.at)
      .map((l) => l.id)
  const [who, name] = useState(initial),
    [chosen, pick] = useState(info.loan ? [info.loan] : ids(initial)),
    [text, set] = useState(''),
    [why, reason] = useState(''),
    [review, preview] = useState(false),
    [err, error] = useState('')
  const amount = cents(text),
    w = who.trim(),
    loans = d.loans.filter((l) => l.who === w && balance(l) > 0)
  const selected = loans.filter((l) => chosen.includes(l.id)).reduce((s, l) => s + balance(l), 0)
  const title = pay ? '收款' : '借出'
  function changeWho(value: string) {
    name(value)
    pick(ids(value.trim()))
    error('')
  }
  function check() {
    if (!w) return error(pay ? '請選擇收款對象。' : '請填寫姓名或選擇最近往來人物。')
    if (pay && !chosen.length) return error('請選擇至少一筆未清借款。')
    if (!amount) return error('請輸入有效的港幣金額，最多兩位小數。')
    if (pay && amount > selected) return error('收款不能超過已選的 ' + hk(selected) + '。')
    error('')
    preview(true)
  }
  function submit() {
    if (
      save(
        (data) => (pay ? receive(data, w, amount, chosen, why.trim()) : lend(data, w, amount, why.trim())),
        title + '完成 · ' + hk(amount),
      )
    )
      close()
  }
  if (review)
    return (
      <Sheet
        dirty
        title={'核對' + title}
        back={() => preview(false)}
        buttons={
          <>
            <button class="secondary" onClick={() => preview(false)}>
              修改
            </button>
            <button class="primary" onClick={submit}>
              確認{title}
            </button>
          </>
        }
      >
        <div class="review-total">
          <small>
            {w} · {title}
          </small>
          <Money value={amount} />
        </div>
        {pay &&
          allocation(d, w, amount, chosen).map((p) => (
            <Line key={p.id} label={d.loans.find((l) => l.id === p.id)!.title}>
              {hk(p.amount)}
            </Line>
          ))}
        {why && <Line label="事由">{why}</Line>}
        <Line label="原先待收">{hk(due(d, w))}</Line>
        <Line label="這次之後待收">{hk(due(d, w) + (pay ? -amount : amount))}</Line>
        <p class="review-note">這筆只更新 {w} 的借還紀錄，不會改動保管箱。</p>
      </Sheet>
    )
  return (
    <Sheet
      dirty={!!(text || why || initial !== who)}
      title={pay ? '登記收款' : '記借款'}
      error={err}
      buttons={
        <button class="primary" disabled={pay && !people.length} onClick={check}>
          核對{title}
        </button>
      }
    >
      {pay ? (
        <Field name="收款對象">
          <select value={who} onChange={(e) => changeWho(e.currentTarget.value)}>
            <option value="">{people.length ? '選擇人物' : '目前沒有待收款項'}</option>
            {people.map((p) => (
              <option key={p.who} value={p.who}>
                {p.who}　{hk(p.left)}
              </option>
            ))}
          </select>
        </Field>
      ) : (
        <>
          <Field name="借給誰">
            <input
              data-focus={!initial ? 'yes' : undefined}
              value={who}
              placeholder="姓名或暱稱"
              maxLength={28}
              autoComplete="off"
              onInput={(e) => changeWho(e.currentTarget.value)}
            />
          </Field>
          <div class="chips">
            {[...new Set(d.loans.map((l) => l.who))].slice(0, 5).map((x) => (
              <button aria-pressed={w === x} key={x} onClick={() => changeWho(x)}>
                {x}
              </button>
            ))}
          </div>
        </>
      )}
      <Amount
        focus={!!initial}
        text={text}
        change={(v) => {
          set(v)
          error('')
        }}
      />
      {pay && w && (
        <>
          <div class="select-head">
            <b>依選取順序扣減</b>
            <button
              class="text"
              onClick={() => {
                set((selected / 100).toFixed(2))
                error('')
              }}
            >
              全收 {num(selected)}
            </button>
          </div>
          {loans.map((l) => {
            const idx = chosen.indexOf(l.id)
            return (
              <button
                key={l.id}
                aria-pressed={idx !== -1}
                class="choice"
                onClick={() => {
                  error('')
                  pick(idx === -1 ? [...chosen, l.id] : chosen.filter((i) => i !== l.id))
                }}
              >
                <i>{idx !== -1 ? idx + 1 : ''}</i>
                <span>
                  {l.title}
                  <small>{stamp(l.at)}</small>
                </span>
                <b>{num(balance(l))}</b>
              </button>
            )
          })}
        </>
      )}
      <Field name="事由（選填）">
        <input
          placeholder={pay ? '例如　轉帳收回' : '例如　代付午餐'}
          value={why}
          maxLength={60}
          onInput={(e) => reason(e.currentTarget.value)}
        />
      </Field>
      {!pay && w && (
        <p class="hint">
          {persons(d).some((x) => x.who === w)
            ? '沿用已有的「' + w + '」。如為同名的另一人，請加上暱稱。'
            : '將新增往來人物「' + w + '」。'}
        </p>
      )}
    </Sheet>
  )
}
