import { useState } from 'preact/hooks'
import { due, empty, id, persons, record, tally, hk, type Note } from './domain'
import { draft, persistent, readDraft, type Draft } from './store'
import { CashForm, LoanForm } from './transactions'
import { Empty, Field, GoRow, I, Line, Sheet, useApp, type Icon, type Panel } from './ui'
import { Find, includes } from './pages'
function NoteForm({ info }: { info: Panel }) {
  const { save, close, toast } = useApp(),
    n = info.note,
    old = readDraft(n?.id)
  const restored = !!old && old.id === n?.id
  const [data, edit] = useState<Draft>(
    restored ? old! : { id: n?.id, text: n?.text || '', folder: n?.folder || '', pin: n?.pin || false },
  )
  const [err, error] = useState(''),
    [remove, ask] = useState(false)
  function change(x: Partial<Draft>) {
    const next = { ...data, ...x }
    edit(next)
    error(draft(next.text ? next : null, n?.id) ? '' : '未能暫存，請保留此畫面。')
  }
  function clear() {
    draft(null, n?.id)
  }
  function commit() {
    if (!data.text.trim()) return error('請先寫下內容。')
    if (
      save(
        (d) => {
          const x: Note = {
            ...data,
            id: n?.id || id(),
            done: n?.done || false,
            text: data.text.trim(),
            at: Date.now(),
            folder: data.folder.trim(),
          }
          if (n) d.notes = d.notes.map((y) => (y.id === n.id ? x : y))
          else d.notes.unshift(x)
          record(d, { kind: '備忘', title: n ? '更新備忘' : '新增備忘', detail: x.text })
        },
        n ? '已更新備忘' : '已新增備忘',
      )
    ) {
      clear()
      close()
    }
  }
  if (remove)
    return (
      <Sheet
        back={() => ask(false)}
        title="移除這則備忘？"
        buttons={
          <>
            <button class="secondary" onClick={() => ask(false)}>
              取消
            </button>
            <button
              class="danger"
              onClick={() => {
                if (
                  save((d) => {
                    d.notes = d.notes.filter((x) => x.id !== n!.id)
                    record(d, { kind: '備忘', title: '移除備忘', detail: n!.text })
                  }, '已移除示範備忘')
                ) {
                  clear()
                  close()
                }
              }}
            >
              確認移除
            </button>
          </>
        }
      >
        <p class="wrap">{n?.text}</p>
      </Sheet>
    )
  return (
    <Sheet
      title={n ? '編輯備忘' : '寫備忘'}
      error={err}
      buttons={
        <>
          {n && (
            <button class="icon negative" aria-label="移除備忘" onClick={() => ask(true)}>
              <I n="Trash2" />
            </button>
          )}
          <button class="primary" onClick={commit}>
            儲存備忘
          </button>
        </>
      }
    >
      <textarea
        aria-label="備忘內容"
        data-focus="yes"
        value={data.text}
        placeholder="記下想到的事…"
        maxLength={4000}
        onInput={(e) => change({ text: e.currentTarget.value })}
      />
      <div class="draftline">
        <small>
          {data.text ? (persistent ? '關閉後保留草稿' : '僅本次保留草稿') : '可先寫內容，稍後分類'}
        </small>
        {data.text && (
          <button
            class="text"
            onClick={() => {
              clear()
              edit({ id: n?.id, text: n?.text || '', folder: n?.folder || '', pin: n?.pin || false })
              error('')
              toast('已放棄草稿')
              close()
            }}
          >
            放棄草稿
          </button>
        )}
      </div>
      <Field name="分類（選填）">
        <input
          value={data.folder}
          maxLength={35}
          placeholder="例如　生活、工作"
          onInput={(e) => change({ folder: e.currentTarget.value })}
        />
      </Field>
      <button class="choice" aria-pressed={data.pin} onClick={() => change({ pin: !data.pin })}>
        <i>{data.pin && <I n="Check" s={15} />}</i>置頂這則備忘
      </button>
    </Sheet>
  )
}
function ItemForm({ info }: { info: Panel }) {
  const { save, close } = useApp(),
    x = info.item,
    [n, name] = useState(x?.name || ''),
    [p, place] = useState(x?.place || ''),
    [q, qty] = useState(String(x?.qty || 1)),
    [err, error] = useState('')
  function commit() {
    if (!n.trim() || !p.trim()) return error('請填寫名稱和位置。')
    if (!/^\d{1,5}$/.test(q) || +q < 1 || +q < (x?.out || 0))
      return error('數量須是正整數，且不能少於取用中數量。')
    if (
      save(
        (d) => {
          const data = { id: x?.id || id(), name: n.trim(), place: p.trim(), qty: +q, out: x?.out || 0 }
          if (x) d.items = d.items.map((y) => (x.id === y.id ? data : y))
          else d.items.unshift(data)
          record(d, {
            kind: '物品',
            title: data.name,
            detail: (x ? '更新' : '新增') + ' · ' + data.place + ' · ' + data.qty + ' 件',
          })
        },
        x ? '已更新物品' : '已新增物品',
      )
    )
      close()
  }
  return (
    <Sheet
      dirty={n !== (x?.name || '') || p !== (x?.place || '') || q !== String(x?.qty || 1)}
      title={x ? '編輯物品' : '新增物品'}
      error={err}
      buttons={
        <button class="primary" onClick={commit}>
          儲存物品
        </button>
      }
    >
      <Field name="物品名稱">
        <input
          data-focus="yes"
          value={n}
          placeholder="例如　充電線"
          maxLength={50}
          onInput={(e) => name(e.currentTarget.value)}
        />
      </Field>
      <Field name="存放位置">
        <input
          value={p}
          placeholder="書房 · 第一格抽屜"
          maxLength={90}
          onInput={(e) => place(e.currentTarget.value)}
        />
      </Field>
      <Field name="總數量">
        <input value={q} inputMode="numeric" onInput={(e) => qty(e.currentTarget.value)} />
      </Field>
    </Sheet>
  )
}
function BoxForm() {
  const { save, close, d } = useApp(),
    [text, set] = useState(''),
    [err, error] = useState('')
  function create() {
    const name = text.trim()
    if (!name || d.boxes.some((x) => x.name === name)) return error('請填寫未使用的保管箱名稱。')
    if (
      save((s) => {
        s.boxes.push({ name, id: id(), q: empty() })
      }, '已建立保管箱')
    )
      close()
  }
  return (
    <Sheet
      dirty={!!text}
      title="新增保管箱"
      error={err}
      buttons={
        <button class="primary" onClick={create}>
          建立保管箱
        </button>
      }
    >
      <Field name="名稱">
        <input data-focus="yes" maxLength={26} value={text} onInput={(e) => set(e.currentTarget.value)} />
      </Field>
      <p>新箱餘額從零開始。可用「盤點」填入實際面額。</p>
    </Sheet>
  )
}
const quick: [string, Icon, Panel][] = [
  ['支出', 'BanknoteArrowUp', { kind: 'cash', op: '支出' }],
  ['收入', 'BanknoteArrowDown', { kind: 'cash', op: '收入' }],
  ['記借款', 'HandCoins', { kind: 'loan' }],
  ['收款', 'Coins', { kind: 'loan', pay: true }],
  ['寫備忘', 'PencilLine', { kind: 'note' }],
  ['新增物品', 'Package', { kind: 'item' }],
]
function Search() {
  const { d, open, go, hide } = useApp(),
    [word, set] = useState('')
  const rows: [string, string, Icon, () => void][] = [
    ...persons(d).map<[string, string, Icon, () => void]>((p) => [
      p.who,
      '借還' + (hide ? '' : ' · 待收 ' + hk(p.left)),
      'HandCoins',
      () => go({ tab: 'finance', section: 'people', person: p.who }),
    ]),
    ...d.boxes.map<[string, string, Icon, () => void]>((b) => [
      b.name,
      '保管箱' + (hide ? '' : ' · ' + hk(tally(b.q))),
      'Wallet',
      () => go({ tab: 'finance', section: 'vaults', box: b.id }),
    ]),
    ...d.notes.map<[string, string, Icon, () => void]>((n) => [
      n.text,
      '備忘 · ' + n.folder,
      'NotebookText',
      () => open({ kind: 'note', note: n }),
    ]),
    ...d.items.map<[string, string, Icon, () => void]>((x) => [
      x.name,
      '物品 · ' + x.place,
      'Package',
      () => open({ kind: 'item', item: x }),
    ]),
    ...quick.map<[string, string, Icon, () => void]>(([label, icon, p]) => [
      label,
      '快速新增',
      icon,
      () => open(p),
    ]),
    ['展示模式', '生活工具', 'Monitor', () => go({ tab: 'display' })],
    ['近期活動', '生活工具', 'History', () => go({ tab: 'activity' })],
    ['物品管理', '生活工具', 'Boxes', () => go({ tab: 'items' })],
  ]
  const visible = rows.filter(([k, s]) => includes(k + s, word))
  return (
    <Sheet title="全站搜尋" wide>
      <Find value={word} set={set} placeholder="人物、保管箱、備忘或物品" focus />
      {visible.map(([k, s, icon, fn], i) => (
        <GoRow key={i} name={k} icon={icon} detail={s} onClick={fn} />
      ))}
      {!visible.length && <Empty icon="SearchX" text="試試其他名稱或位置" />}
    </Sheet>
  )
}
export function Panels({ info }: { info: Panel }) {
  const { open, close, save, d, go } = useApp()
  switch (info.kind) {
    case 'loan':
      return <LoanForm info={info} />
    case 'cash':
      return <CashForm info={info} />
    case 'note':
      return <NoteForm info={info} />
    case 'item':
      return <ItemForm info={info} />
    case 'box':
      return <BoxForm />
    case 'search':
      return <Search />
    case 'quick':
      return (
        <Sheet title="快速新增">
          <div class="quick-grid">
            {quick.map(([label, icon, p]) => (
              <button key={label} disabled={p.pay && !due(d)} onClick={() => open(p)}>
                <i>
                  <I n={icon} s={24} />
                </i>
                {label}
              </button>
            ))}
          </div>
        </Sheet>
      )
    case 'weather':
      return (
        <Sheet title="香港天氣">
          <div class="weather-panel">
            <I n="CloudSun" s={40} />
            <b>21°C</b>多雲
          </div>
          <Line label="相對濕度">72%</Line>
          <Line label="天氣警告">未連線</Line>
          <p class="hint">這是固定的天氣示例，不能用來判斷即時天氣和警告。時間按裝置時鐘換算為香港時間。</p>
        </Sheet>
      )
    case 'reset':
      return (
        <Sheet
          title="重設示範資料？"
          buttons={
            <>
              <button class="secondary" onClick={close}>
                取消
              </button>
              <button
                class="danger"
                onClick={() => {
                  if (save(() => {}, '示範資料已重設', true)) close()
                }}
              >
                確認重設
              </button>
            </>
          }
        >
          <p>這會移除你在此體驗版新增的紀錄和草稿，恢復最初的示範內容。正式網站的資料不受影響。</p>
        </Sheet>
      )
    case 'guide':
      return (
        <Sheet title="試用指南">
          <div class="guide">
            <b>用預設資料試三件事</b>
            <p>從日常錢包支出 HK$100，核對後現金總額應從 HK$4,200 變成 HK$4,100。</p>
            <p>到林子晴的明細，選「午餐代付」收回 HK$50。該筆會剩 HK$70，現金不變。</p>
            <p>新增一則置頂備忘，在展示模式勾選完成，再到「備忘」選「已完成」還原。</p>
          </div>
          <GoRow icon="Monitor" name="開啟展示模式" onClick={() => go({ tab: 'display' })} />
        </Sheet>
      )
    case 'about':
      return (
        <Sheet title="關於體驗版">
          <p>PersonalOS 6.0 · 04 暖調生活 × 05 無印俐落</p>
          <p>
            所有初始內容都是示範資料。
            {persistent ? '操作會留在此瀏覽器內。' : '本機儲存不可用，重新載入後會還原。'}請勿輸入私人資料。
          </p>
          <p>此版未連接正式帳號、Firebase、試算表、天氣或通知服務，也不提供生物辨識。展示遮罩僅供體驗。</p>
          <GoRow icon="BookOpen" name="試用指南" onClick={() => open({ kind: 'guide' })} />
        </Sheet>
      )
  }
}
