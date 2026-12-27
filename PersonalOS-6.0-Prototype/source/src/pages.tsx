import { useEffect, useState } from 'preact/hooks'
import {
  balance,
  counts,
  denomination,
  due,
  num,
  persons,
  record,
  tally,
  total,
  type Data,
  type Log,
  type Note,
  type Vault,
} from './domain'
import {
  Action,
  Avatar,
  Empty,
  GoRow,
  hongkong,
  I,
  Logo,
  Money,
  PageTitle,
  Section,
  Seg,
  stamp,
  today,
  useApp,
  type Icon,
  type Tab,
} from './ui'
import { Harbour } from './Harbour'
import { persistent, readDrafts } from './store'

export const navs: [Tab, string, Icon][] = [
  ['home', '首頁', 'House'],
  ['finance', '財務', 'Wallet'],
  ['notes', '備忘', 'NotebookText'],
  ['more', '更多', 'LayoutGrid'],
]
export function Nav() {
  const { page, go, open } = useApp()
  const tab = ['items', 'activity'].includes(page.tab) ? 'more' : page.tab
  const links = navs.map(([k, text, icon]) => (
    <button key={k} onClick={() => go({ tab: k })} aria-current={tab === k ? 'page' : undefined}>
      <I n={icon} s={22} />
      {text}
    </button>
  ))
  return (
    <nav class="nav" aria-label="主導覽">
      <Logo />
      {links.slice(0, 2)}
      <button class="plus" aria-label="快速新增" onClick={() => open({ kind: 'quick' })}>
        <I n="Plus" s={26} />
        <span>快速新增</span>
      </button>
      {links.slice(2)}
      <div class="side-caption">6.0　·　示範資料</div>
    </nav>
  )
}
function Top() {
  const { mask, hide, open } = useApp()
  return (
    <header class="top">
      <Logo />
      <span class="demo">示範</span>
      <span class="date">{today()}</span>
      <div class="tools">
        <Action icon={hide ? 'EyeOff' : 'Eye'} label={hide ? '顯示金額' : '隱藏金額'} onClick={mask} />
        <Action icon="Search" label="全站搜尋" onClick={() => open({ kind: 'search' })} />
      </div>
    </header>
  )
}
function QuickBar() {
  const { open } = useApp()
  return (
    <div class="quick-wrap">
      <div class="quick-bar">
        <button onClick={() => open({ kind: 'loan' })}>
          <I n="HandCoins" />
          記借款
        </button>
        <button onClick={() => open({ kind: 'cash' })}>
          <I n="Wallet" />
          記現金
        </button>
        <button onClick={() => open({ kind: 'note' })}>
          <I n="PencilLine" />
          寫備忘
        </button>
      </div>
    </div>
  )
}
function Person({
  person,
  hide = false,
  select,
}: {
  person: ReturnType<typeof persons>[0]
  hide?: boolean
  select?: () => void
}) {
  const a = useApp(),
    { who, left, open } = person
  return (
    <button
      class={'person' + (a.page.person === who ? ' chosen' : '')}
      onClick={select || (() => a.go({ tab: 'finance', section: 'people', person: who }))}
    >
      <Avatar name={who} />
      <b>{who}</b>
      <small>{open ? open + ' 筆未清' : '已結清'}</small>
      <Money unit={false} value={left} privateView={hide} />
      <I n="ChevronRight" s={16} />
    </button>
  )
}
function VaultRow({ b, compact = false }: { b: Vault; compact?: boolean }) {
  const { hide, go } = useApp(),
    [paper, coin] = counts(b.q)
  return (
    <button class="vault-row" onClick={() => go({ tab: 'finance', section: 'vaults', box: b.id })}>
      <I n={b.id === 'daily' ? 'WalletMinimal' : 'Archive'} s={19} />
      <b>{b.name}</b>
      <small>{hide && compact ? '數量已隱藏' : paper + ' 張 · ' + coin + ' 枚'}</small>
      <Money value={tally(b.q)} unit={false} privateView={compact && hide} />
      <I n="ChevronRight" s={16} />
    </button>
  )
}
export function NoteRow({ n, compact = false }: { n: Note; compact?: boolean }) {
  const a = useApp()
  const toggle = () =>
    a.save(
      (d) => {
        const x = d.notes.find((x) => x.id === n.id)!
        x.done = !x.done
        record(d, { kind: '備忘', title: x.done ? '完成待辦' : '還原待辦', detail: x.text })
      },
      n.done ? '已還原待辦' : '已完成，可在備忘中還原',
    )
  return (
    <div class={'note-row' + (n.done ? ' completed' : '')}>
      <button
        class="tick"
        role="checkbox"
        aria-checked={n.done}
        aria-label={(n.done ? '還原' : '完成') + n.text}
        onClick={toggle}
      >
        <span>{n.done && <I n="Check" s={15} />}</span>
      </button>
      <button class="note-text" onClick={() => a.open({ kind: 'note', note: n })}>
        <span>{n.text}</span>
        {!compact && (
          <small>
            {n.folder || '未分類'}　·　{stamp(n.at)}
          </small>
        )}
      </button>
      {compact ? (
        n.pin ? (
          <span class="pin">
            <I n="Pin" s={17} />
          </span>
        ) : (
          <I n="ChevronRight" s={16} />
        )
      ) : (
        <Action
          icon={n.pin ? 'PinOff' : 'Pin'}
          label={n.pin ? '取消置頂' : '置頂'}
          cls={n.pin ? 'pin' : ''}
          onClick={() =>
            a.save(
              (d) => {
                d.notes.find((x) => x.id === n.id)!.pin = !n.pin
              },
              n.pin ? '已取消置頂' : '已置頂',
            )
          }
        />
      )}
    </div>
  )
}
function todos(d: Data) {
  return d.notes.filter((n) => !n.done).sort((a, b) => Number(b.pin) - Number(a.pin) || b.at - a.at)
}
export function Home() {
  const { d, hide, open, go } = useApp(),
    people = persons(d).filter((p) => p.left),
    notes = todos(d)
  return (
    <div class="home-page">
      <Top />
      <div class="home-scroll">
        <div class="hero">
          <Harbour />
          <div class="hero-inner">
            <button class="weather" onClick={() => open({ kind: 'weather' })}>
              <span>{today()}</span>
              <i />
              <I n="CloudSun" s={19} /> 21°C
            </button>
            <button class="bigsum" onClick={() => go({ tab: 'finance', section: 'vaults' })}>
              <span>
                現金總額 <I n="ChevronRight" s={16} />
              </span>
              <Money value={total(d)} privateView={hide} />
            </button>
            <button class="hero-link" onClick={() => go({ tab: 'display' })}>
              <I n="Monitor" s={16} />
              展示模式
            </button>
          </div>
        </div>
        <div class="overview">
          <section class="boxes">
            {d.boxes.slice(0, 2).map((b) => (
              <VaultRow key={b.id} b={b} compact />
            ))}
            {d.boxes.length > 2 && (
              <button class="text" onClick={() => go({ tab: 'finance', section: 'vaults' })}>
                全部 {d.boxes.length} 個保管箱
              </button>
            )}
          </section>
          <section class="owes">
            <button class="row-heading" onClick={() => go({ tab: 'finance', section: 'people' })}>
              <h2>借出待收</h2>
              <Money value={due(d)} privateView={hide} />
              <I n="ChevronRight" s={17} />
            </button>
            {people.slice(0, 2).map((p) => (
              <Person key={p.who} person={p} hide={hide} />
            ))}
            {!people.length && <Empty text="所有借款都已收回" />}
          </section>
          <section class="today">
            <Section title={'今日待辦'} action={'全部 ' + notes.length} click={() => go({ tab: 'notes' })} />
            {notes.slice(0, 2).map((n) => (
              <NoteRow key={n.id} n={n} compact />
            ))}
            {!notes.length && (
              <button class="empty" onClick={() => open({ kind: 'note' })}>
                <I n="CircleCheck" />
                已全部完成，新增待辦
              </button>
            )}
          </section>
          <section class="desk-extra">
            <Section title="最近動態" action="查看全部" click={() => go({ tab: 'activity' })} />
            <LogRows rows={d.logs.slice(0, 2)} hide={hide} />
          </section>
        </div>
      </div>
      <QuickBar />
    </div>
  )
}
function LogRows({ rows, hide = false }: { rows: Log[]; hide?: boolean }) {
  return rows.length ? (
    <div>
      {rows.map((l) => (
        <div key={l.id} class="logrow">
          <span class="logmeta">
            <b>
              {l.kind} · {l.title}
            </b>
            <small>{stamp(l.at)}</small>
            {!hide && <small class="log-detail">{l.detail}</small>}
          </span>
          {l.delta != null && l.delta !== 0 && (
            <b class={'logamount ' + (l.delta > 0 ? 'positive' : 'negative')}>
              {hide ? '••••' : (l.delta > 0 ? '+' : '−') + num(Math.abs(l.delta))}
            </b>
          )}
        </div>
      ))}
    </div>
  ) : (
    <Empty text="還沒有紀錄" icon="History" />
  )
}
function PersonDetail({ who }: { who: string }) {
  const { d, open } = useApp(),
    loans = d.loans.filter((l) => l.who === who && balance(l)),
    left = due(d, who)
  return (
    <>
      <PageTitle title={who} back>
        <Avatar name={who} />
      </PageTitle>
      <div class="summary">
        <span>借出待收 · {loans.length} 筆</span>
        <Money value={left} />
      </div>
      <div class="pair">
        <button class="secondary" onClick={() => open({ kind: 'loan', who })}>
          <I n="Plus" />
          新增借出
        </button>
        <button class="primary" disabled={!left} onClick={() => open({ kind: 'loan', who, pay: true })}>
          <I n="HandCoins" />
          登記收款
        </button>
      </div>
      <Section title="未清明細" />
      {loans.map((l) => (
        <div class="loanline" key={l.id}>
          <div>
            <b>{l.title}</b>
            <Money value={balance(l)} />
          </div>
          <div class="progress">
            <span style={{ width: (100 * l.paid) / l.sum + '%' }} />
          </div>
          <div>
            <small>
              原額 {num(l.sum)} · 已收 {num(l.paid)}
            </small>
            <button class="text" onClick={() => open({ kind: 'loan', who, pay: true, loan: l.id })}>
              收這一筆
            </button>
          </div>
        </div>
      ))}
      {!loans.length && <Empty text="已全部收回" />}
      <Section title="全部往來" />
      <LogRows rows={d.logs.filter((l) => l.who === who)} />
    </>
  )
}
function BoxDetail({ box: b }: { box: Vault }) {
  const { d, open } = useApp(),
    [filter, set] = useState('全部'),
    [paper, coin] = counts(b.q)
  return (
    <>
      <PageTitle back title={b.name} />
      <div class="summary">
        <span>
          紙幣 {paper} 張　硬幣 {coin} 枚
        </span>
        <Money value={tally(b.q)} />
      </div>
      <div class="mini-actions">
        {(['支出', '收入', '盤點', '轉移'] as const).map((op) => (
          <button class="secondary" key={op} onClick={() => open({ kind: 'cash', op, box: b.id })}>
            {op}
          </button>
        ))}
      </div>
      <Section title="面額明細" />
      <Seg labels={['全部', '紙幣', '硬幣', '毫子']} value={filter} change={set} />
      <div class="denoms">
        {b.q.map((n, i) =>
          filter === '全部' || filter === (i < 6 ? '紙幣' : i < 10 ? '硬幣' : '毫子') ? (
            <div key={i}>
              <span>{denomination(i)}</span>
              <small>
                {n}
                {i < 6 ? ' 張' : ' 枚'}
              </small>
              <b>{num(tally(b.q.map((m, j) => (i === j ? m : 0))))}</b>
            </div>
          ) : null,
        )}
      </div>
      <Section title="此箱紀錄" />
      <LogRows rows={d.logs.filter((l) => l.vault === b.id || l.to === b.id)} />
    </>
  )
}
export function Finance() {
  const { d, page, go, open } = useApp(),
    v = page.section === 'vaults',
    box = d.boxes.find((b) => b.id === page.box),
    who = d.loans.some((l) => l.who === page.person) ? page.person : undefined,
    [word, setWord] = useState('')
  const main = (
    <>
      <PageTitle title="財務">
        <Action icon="History" label="近期活動" onClick={() => go({ tab: 'activity' })} />
      </PageTitle>
      <Seg
        labels={['借還款', '現金']}
        value={v ? '現金' : '借還款'}
        change={(s) => {
          setWord('')
          go({ tab: 'finance', section: s === '現金' ? 'vaults' : 'people' }, true)
        }}
      />
      <div class="summary">
        <span>{v ? '現金總額' : '借出待收'}</span>
        <Money value={v ? total(d) : due(d)} />
      </div>
      <div class="pair">
        {v ? (
          <>
            <button class="secondary" onClick={() => open({ kind: 'cash', op: '收入' })}>
              收入
            </button>
            <button class="primary" onClick={() => open({ kind: 'cash', op: '支出' })}>
              支出
            </button>
          </>
        ) : (
          <>
            <button class="secondary" onClick={() => open({ kind: 'loan' })}>
              記借款
            </button>
            <button class="primary" disabled={!due(d)} onClick={() => open({ kind: 'loan', pay: true })}>
              收款
            </button>
          </>
        )}
      </div>
      {v ? (
        <>
          <Section title="保管箱">
            <button class="text" onClick={() => open({ kind: 'box' })}>
              <I n="Plus" s={16} />
              新增保管箱
            </button>
          </Section>
          {d.boxes.map((b) => (
            <VaultRow b={b} key={b.id} />
          ))}
          <small class="tip">選擇保管箱即可點算 13 種面額或轉移現金。</small>
        </>
      ) : (
        <>
          <Section title="往來人物" />
          <Find value={word} set={setWord} placeholder="搜尋姓名" />
          {persons(d)
            .filter((x) => includes(x.who, word))
            .map((x) => (
              <Person
                key={x.who}
                person={x}
                select={() => go({ tab: 'finance', section: 'people', person: x.who }, !!who)}
              />
            ))}
          {!persons(d).some((x) => includes(x.who, word)) && <Empty text="找不到相符人物" icon="SearchX" />}
          <small class="tip">借出與收款只更新待收，不更動現金。</small>
        </>
      )}
    </>
  )
  return (
    <div class={'page finance-page' + (box || who ? ' has-selection' : '')}>
      <section>{main}</section>
      <section class="detail-pane">
        {who ? (
          <PersonDetail who={who} />
        ) : box ? (
          <BoxDetail box={box} />
        ) : (
          <>
            <PageTitle title={v ? '現金紀錄' : '借還紀錄'} />
            <LogRows rows={d.logs.filter((l) => (v ? l.vault : l.who)).slice(0, 10)} />
          </>
        )}
      </section>
    </div>
  )
}
export const includes = (s: string, q: string) => s.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())
export function Find({
  value,
  set,
  placeholder,
  focus = false,
}: {
  value: string
  set: (s: string) => void
  placeholder: string
  focus?: boolean
}) {
  return (
    <div class="find">
      <I n="Search" s={19} />
      <input
        type="search"
        data-focus={focus ? 'yes' : undefined}
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onInput={(e) => set(e.currentTarget.value)}
      />
    </div>
  )
}
export function Notes() {
  const { d, open } = useApp(),
    [word, set] = useState(''),
    [filter, pick] = useState('全部'),
    drafts = readDrafts()
  const rows = [...todos(d), ...d.notes.filter((n) => n.done)].filter(
    (n) =>
      includes(n.text + ' ' + n.folder, word) &&
      (filter === '全部' || (filter === '待辦' ? !n.done : filter === '已完成' ? n.done : n.pin)),
  )
  return (
    <div class="page">
      <PageTitle title="備忘">
        <button
          class="text"
          onClick={() => {
            pick('全部')
            set('')
            open({ kind: 'note' })
          }}
        >
          <I n="PencilLine" s={19} />
          寫備忘
        </button>
      </PageTitle>
      <Find value={word} set={set} placeholder="搜尋文字或分類" />
      <Seg labels={['全部', '待辦', '已完成', '置頂']} value={filter} change={pick} />
      {drafts
        .filter((t) => !t.id || d.notes.some((n) => n.id === t.id))
        .map((draft) => (
          <GoRow
            key={draft.id || 'new'}
            icon="FileText"
            name="繼續編輯草稿"
            detail={draft.text.slice(0, 32)}
            onClick={() => open({ kind: 'note', note: d.notes.find((n) => n.id === draft.id) })}
          />
        ))}
      <Section title={filter + ' · ' + rows.length} />
      {rows.map((n) => (
        <NoteRow key={n.id} n={n} />
      ))}
      {!rows.length && <Empty text="這裡沒有符合的備忘" icon="NotebookText" />}
    </div>
  )
}
export function More() {
  const { go, open } = useApp()
  return (
    <div class="page more">
      <PageTitle title="更多" />
      <Section title="生活工具" />
      <GoRow
        icon="Package"
        name="物品管理"
        detail="查位置、取用、歸位"
        onClick={() => go({ tab: 'items' })}
      />
      <GoRow
        icon="Monitor"
        name="展示模式"
        detail="香港時鐘與今日待辦"
        onClick={() => go({ tab: 'display' })}
      />
      <GoRow
        icon="CloudSun"
        name="香港天氣"
        detail="示範觀測資料"
        onClick={() => open({ kind: 'weather' })}
      />
      <GoRow icon="History" name="近期活動" onClick={() => go({ tab: 'activity' })} />
      <GoRow icon="Search" name="全站搜尋" onClick={() => open({ kind: 'search' })} />
      <Section title="體驗版" />
      <GoRow icon="BookOpen" name="試用指南" onClick={() => open({ kind: 'guide' })} />
      <GoRow
        icon="Info"
        name="關於 PersonalOS 6.0"
        detail={persistent ? '示範資料 · 儲存在本機' : '示範資料 · 僅本次有效'}
        onClick={() => open({ kind: 'about' })}
      />
      <GoRow icon="RotateCcw" name="重設示範資料" onClick={() => open({ kind: 'reset' })} />
    </div>
  )
}
export function Items() {
  const { d, open, save } = useApp(),
    [word, set] = useState('')
  const rows = d.items.filter((i) => includes(i.name + ' ' + i.place, word))
  function stock(id: string, delta: number) {
    save(
      (data) => {
        const item = data.items.find((x) => x.id === id)!
        item.out += delta
        record(data, {
          kind: '物品',
          title: item.name,
          detail: (delta > 0 ? '取用' : '歸位') + ' 1 件 · ' + item.place,
        })
      },
      delta > 0 ? '已取用一件' : '已歸位一件',
    )
  }
  return (
    <div class="page">
      <PageTitle title="物品管理" back>
        <button class="text" onClick={() => open({ kind: 'item' })}>
          <I n="Plus" s={18} />
          新增物品
        </button>
      </PageTitle>
      <Find value={word} set={set} placeholder="搜尋物品或位置" />
      <Section title={rows.length + ' 種物品'} />
      {rows.map((i) => (
        <div class="stock" key={i.id}>
          <button class="row-heading" onClick={() => open({ kind: 'item', item: i })}>
            <I n="Package" />
            <b>{i.name}</b>
            <I n="Pencil" s={17} />
          </button>
          <small>{i.place}</small>
          <div>
            <span>
              在位 {i.qty - i.out} · 取用 {i.out}
            </span>
            <button class="text" disabled={i.out >= i.qty} onClick={() => stock(i.id, 1)}>
              取用
            </button>
            <button class="text" disabled={!i.out} onClick={() => stock(i.id, -1)}>
              歸位
            </button>
          </div>
        </div>
      ))}
      {!rows.length && <Empty text="找不到物品" icon="SearchX" />}
      <small class="tip">示範庫存僅保存在此瀏覽器，未連接試算表。</small>
    </div>
  )
}
export function Activity() {
  const { d } = useApp(),
    [filter, set] = useState('全部')
  return (
    <div class="page">
      <PageTitle title="近期活動" back />
      <Seg labels={['全部', '現金', '借還', '備忘', '物品']} value={filter} change={set} />
      <p class="tip">現金顯示金額變化，借還顯示待收額變化。</p>
      <LogRows
        rows={d.logs.filter(
          (l) =>
            filter === '全部' ||
            (filter === '現金' ? l.vault : filter === '借還' ? l.who : l.kind === filter),
        )}
      />
    </div>
  )
}
function Clock() {
  const [time, set] = useState(hongkong())
  useEffect(() => {
    let timer = 0
    const tick = () => {
      clearTimeout(timer)
      if (!document.hidden) {
        set(hongkong())
        timer = window.setTimeout(tick, 1010 - (Date.now() % 1000))
      }
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  const s = time.toISOString().slice(11, 19)
  const sec = time.getUTCSeconds(),
    mins = time.getUTCMinutes(),
    hour = time.getUTCHours()
  return (
    <>
      <span>{today()}</span>
      <div class="time">
        {s.slice(0, 5)}
        <span>{s.slice(5)}</span>
        <svg
          class="dial"
          aria-hidden="true"
          viewBox="-40 -40 80 80"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
        >
          <circle r="38" opacity=".25" />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d={i % 3 ? 'M0 -34v2' : 'M0 -34v4'}
              transform={'rotate(' + i * 30 + ')'}
              strokeWidth="1.6"
            />
          ))}
          <path d="M0 0V-17" strokeWidth="4" transform={'rotate(' + (hour * 30 + mins / 2) + ')'} />
          <path d="M0 0V-27" strokeWidth="3" transform={'rotate(' + mins * 6 + ')'} />
          <path d="M0 6V-31" stroke="var(--clay)" strokeWidth="1.5" transform={'rotate(' + sec * 6 + ')'} />
          <circle r="2.7" fill="var(--clay)" stroke="none" />
        </svg>
      </div>
    </>
  )
}
export function Display() {
  const { d, displayLocked: locked, displayToggle, back, open, go, toast } = useApp(),
    notes = todos(d),
    [full, set] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const f = () => set(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => {
      document.removeEventListener('fullscreenchange', f)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [])
  return (
    <div class="display-layout">
      <section class="display-sky">
        <Harbour />
        <div class="display-controls">
          <Action icon="ChevronLeft" label="退出展示" onClick={back} />
          <span>香港 · 示範</span>
          <Action
            icon={locked ? 'EyeOff' : 'Eye'}
            label={locked ? '顯示私人資料' : '遮住私人資料'}
            onClick={displayToggle}
          />
          {document.fullscreenEnabled && (
            <Action
              icon={full ? 'Minimize' : 'Maximize'}
              label={full ? '退出全螢幕' : '全螢幕'}
              onClick={() => {
                ;(full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() =>
                  toast('此瀏覽器未提供全螢幕'),
                )
              }}
            />
          )}
        </div>
        <div class="clock-area">
          <Clock />
          <button class="weather" onClick={() => open({ kind: 'weather' })}>
            <I n="CloudSun" />
            21°C　濕度 72%　·　示範
          </button>
        </div>
      </section>
      <section class="display-work">
        {locked ? (
          <div class="locked">
            <I n="EyeOff" s={32} />
            <h2>已隱藏私人資料</h2>
            <small>示範遮罩沒有裝置驗證功能</small>
            <button class="secondary" onClick={displayToggle}>
              顯示資料
            </button>
          </div>
        ) : (
          <>
            <div class="display-amount">
              {[false, true].map((v) => (
                <button onClick={() => go({ tab: 'finance', section: v ? 'people' : 'vaults' })}>
                  <small>{v ? '借出待收' : '現金總額'}</small>
                  <Money value={v ? due(d) : total(d)} />
                </button>
              ))}
            </div>
            <Section title="今日待辦" action="全部" click={() => go({ tab: 'notes' })} />
            {notes.slice(0, 2).map((n) => (
              <NoteRow key={n.id} n={n} compact />
            ))}
            {!notes.length && <Empty text="今天的待辦都完成了" />}
            <QuickBar />
          </>
        )}
      </section>
    </div>
  )
}
