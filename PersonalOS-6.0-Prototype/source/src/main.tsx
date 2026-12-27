import { render } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { read, update, isOurData, persistent } from './store'
import { seed, type Data } from './domain'
import { AppCtx, type API, type Page, type Panel, I } from './ui'
import { Activity, Display, Finance, Home, Items, More, Nav, Notes } from './pages'
import { Panels } from './panels'
import './style.css'

const initial: Page = { tab: 'home' }
let start: Data,
  unreadable = false
try {
  start = read()
} catch {
  unreadable = true
  start = seed()
}
function App() {
  const [d, setD] = useState(start),
    [page, setPage] = useState(initial),
    [modal, show] = useState<Panel | null>(null)
  const [hide, conceal] = useState(false),
    [locked, lock] = useState(false),
    [notice, announce] = useState(''),
    [bad, fail] = useState(unreadable),
    [changed, conflict] = useState(false)
  const timer = useRef(0),
    live = useRef(d),
    panel = useRef(modal),
    pending = useRef(false),
    stack = useRef<Page[]>([initial]),
    at = useRef(0),
    guard = useRef(false)
  function toast(s: string) {
    clearTimeout(timer.current)
    announce(s)
    timer.current = window.setTimeout(() => announce(''), 2600)
  }
  function push(i: number, overlay: boolean, replace = false) {
    try {
      history[replace ? 'replaceState' : 'pushState']({ psos: true, i, overlay }, '')
      return true
    } catch {
      return false
    }
  }
  function setPanel(x: Panel | null) {
    panel.current = x
    show(x)
    announce('')
  }
  function go(next: Page, replace = false) {
    if (pending.current) return
    if (modal && changed) return toast('資料已變動，請先關閉並重新載入。')
    // Tapping the current tab again should not grow the browser history.
    if (!panel.current && JSON.stringify(stack.current[at.current]) === JSON.stringify(next)) {
      document.querySelector('.workspace')?.scrollTo(0, 0)
      return
    }
    const index = replace ? at.current : at.current + 1
    stack.current = stack.current.slice(0, index)
    stack.current.push(next)
    push(index, false, !!panel.current || replace)
    at.current = index
    setPanel(null)
    setPage(next)
  }
  function open(p: Panel) {
    if (pending.current) return
    if (!panel.current) push(at.current, true)
    setPanel(p)
  }
  function back() {
    if (pending.current) return
    if (history.state?.psos && (history.state.overlay || history.state.i > 0)) {
      pending.current = true
      history.back()
    } else if (panel.current) setPanel(null)
    else if (at.current > 0) {
      at.current--
      setPage(stack.current[at.current])
    } else go(initial, true)
  }
  function close() {
    if (!panel.current) return
    panel.current = null
    show(null)
    if (history.state?.overlay) back()
  }
  function save(apply: (state: Data) => void, message: string, reset = false) {
    if (guard.current) return false
    guard.current = true
    try {
      const data = update(live.current, apply, reset)
      live.current = data
      setD(data)
      fail(false)
      conflict(false)
      toast(message)
      return true
    } catch (err) {
      toast(err instanceof Error ? err.message : '儲存失敗，請重試')
      return false
    } finally {
      queueMicrotask(() => (guard.current = false))
    }
  }
  useEffect(() => {
    push(0, false, true)
    const pop = (e: PopStateEvent) => {
      pending.current = false
      // Returning from a review should preserve the amount and the selected items.
      if (panel.current && e.state?.i === at.current && !e.state.overlay) {
        const previous = document.querySelector<HTMLButtonElement>('dialog [data-previous] button')
        const action =
          previous || document.querySelector<HTMLButtonElement>('dialog [data-request-close="yes"] button')
        if (action) {
          push(at.current, true)
          action.click()
          return
        }
      }
      let index = e.state?.psos ? e.state.i : 0
      if (!stack.current[index]) index = 0
      if (e.state?.overlay) {
        push(index, false, true)
      }
      if (panel.current) {
        panel.current = null
        show(null)
      }
      if (at.current !== index) {
        at.current = index
        setPage(stack.current[index])
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !panel.current && at.current > 0) {
        e.preventDefault()
        back()
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k' &&
        !panel.current &&
        stack.current[at.current].tab !== 'display'
      ) {
        e.preventDefault()
        open({ kind: 'search' })
      }
    }
    const stale = (e: StorageEvent) => {
      if (isOurData(e)) conflict(true)
    }
    function size() {
      const vv = window.visualViewport
      document.documentElement.style.setProperty('--vh', (vv?.height || innerHeight) + 'px')
      document.documentElement.style.setProperty('--top', (vv?.offsetTop || 0) + 'px')
      requestAnimationFrame(() => {
        const input = document.activeElement
        const region = input?.closest('.sheet-content')
        if (!input || !region || !input.matches('input,textarea,select')) return
        const field = input.getBoundingClientRect(),
          box = region.getBoundingClientRect()
        if (field.top < box.top) region.scrollTop += field.top - box.top - 8
        else if (field.bottom > box.bottom) region.scrollTop += field.bottom - box.bottom + 8
      })
    }
    size()
    window.visualViewport?.addEventListener('resize', size)
    window.visualViewport?.addEventListener('scroll', size)
    window.addEventListener('resize', size)
    window.addEventListener('storage', stale)
    window.addEventListener('popstate', pop)
    window.addEventListener('keydown', onKey)
  }, [])
  useLayoutEffect(() => {
    document.querySelector('.workspace')?.scrollTo(0, 0)
  }, [page])

  if (bad)
    return (
      <div class="recovery">
        <h1>無法讀取示範資料</h1>
        <p>已保留原內容。重試前不會覆寫。</p>
        <button class="primary" onClick={() => location.reload()}>
          重新讀取
        </button>
        <button class="secondary" onClick={() => open({ kind: 'reset' })}>
          重設這份示範
        </button>
        {modal && (
          <div>
            <p>此體驗版的內容會被清除。</p>
            <button
              class="danger"
              onClick={() => {
                if (save(() => {}, '示範資料已重設', true)) close()
              }}
            >
              確認重設
            </button>
            <button class="text" onClick={close}>
              取消
            </button>
          </div>
        )}
        <p>{notice}</p>
      </div>
    )
  const api: API = {
    feedback: notice,
    page,
    d,
    open,
    go,
    close,
    back,
    save,
    hide,
    mask: () => conceal(!hide),
    toast,
    displayLocked: locked,
    displayToggle: () => lock(!locked),
  }
  const views = {
    home: Home,
    finance: Finance,
    notes: Notes,
    more: More,
    items: Items,
    activity: Activity,
    display: Display,
  }
  const View = views[page.tab]
  return (
    <AppCtx.Provider value={api}>
      <div class={'shell ' + (page.tab === 'display' ? 'showcase' : '') + (modal ? ' has-modal' : '')}>
        {page.tab !== 'display' && <Nav />}
        <main class={'workspace ' + page.tab} id="workspace">
          {changed && (
            <button class="banner" onClick={() => location.reload()}>
              其他分頁已更新此原型 · 點此重新載入
            </button>
          )}
          {!persistent && <div class="banner">此瀏覽器無法暫存，重新開啟後會還原示範內容。</div>}
          <View />
        </main>
        {modal && <Panels key={modal.kind} info={modal} />}
        {!modal && notice && (
          <div class="toast" role="status">
            <I n="CircleCheck" s={19} />
            {notice}
          </div>
        )}
      </div>
    </AppCtx.Provider>
  )
}
render(<App />, document.getElementById('app')!)
