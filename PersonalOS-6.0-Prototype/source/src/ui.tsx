import { createContext, type ComponentChildren } from 'preact'
import { useContext, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { glyphs } from './icons'
import { type Data, type Operation, type Note, type Item, num } from './domain'
export type Icon = keyof typeof glyphs
export type Tab = 'home' | 'finance' | 'notes' | 'more' | 'items' | 'activity' | 'display'
export type Page = { tab: Tab; section?: 'vaults' | 'people'; person?: string; box?: string }
export type Panel = {
  kind:
    | 'cash'
    | 'loan'
    | 'note'
    | 'quick'
    | 'item'
    | 'search'
    | 'reset'
    | 'about'
    | 'box'
    | 'weather'
    | 'guide'
  op?: Operation
  who?: string
  pay?: boolean
  loan?: string
  box?: string
  note?: Note
  item?: Item
}
export type API = {
  feedback: string
  d: Data
  page: Page
  go: (page: Page, replace?: boolean) => void
  back: () => void
  open: (p: Panel) => void
  close: () => void
  hide: boolean
  mask: () => void
  save: (fn: (d: Data) => void, message: string, reset?: boolean) => boolean
  toast: (s: string) => void
  displayLocked: boolean
  displayToggle: () => void
}
export const AppCtx = createContext<API>(null!)
export const useApp = () => useContext(AppCtx)
export function I({ n, s = 21 }: { n: Icon; s?: number }) {
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      dangerouslySetInnerHTML={{ __html: glyphs[n] }}
    />
  )
}
export function Action({
  icon,
  label,
  onClick,
  cls = '',
}: {
  icon: Icon
  label: string
  onClick: () => void
  cls?: string
}) {
  return (
    <button class={'icon ' + cls} aria-label={label} title={label} onClick={onClick}>
      <I n={icon} />
    </button>
  )
}
export function Logo() {
  return (
    <div class="logo">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="var(--green)" d="M2 29V9Q2 2 9 2H25Z" />
        <path fill="var(--clay)" d="M8 29L30 4V20Q30 29 21 29Z" />
      </svg>
      PersonalOS
    </div>
  )
}
export function Money({
  value,
  cls = '',
  unit = true,
  privateView = false,
}: {
  value: number
  cls?: string
  unit?: boolean
  privateView?: boolean
}) {
  const [whole, frac] = num(value).split('.')
  return (
    <span class={'money ' + cls + (!privateView && whole.length > 6 ? ' long' : '')}>
      {unit && <small>HK$ </small>}
      {privateView ? (
        '••••'
      ) : (
        <>
          {whole}
          <span>.{frac}</span>
        </>
      )}
    </span>
  )
}
export function PageTitle({
  title,
  back = false,
  children,
}: {
  title: string
  back?: boolean
  children?: ComponentChildren
}) {
  const a = useApp()
  return (
    <header class="page-title">
      {back && <Action icon="ChevronLeft" label="返回" onClick={a.back} />}
      <h1>{title}</h1>
      {children}
    </header>
  )
}
export function Section({
  title,
  action,
  click,
  children,
}: {
  title: string
  action?: string
  click?: () => void
  children?: ComponentChildren
}) {
  return (
    <div class="sect">
      <h2>{title}</h2>
      {click ? (
        <button class="text" onClick={click}>
          {action}
          <I n="ChevronRight" s={16} />
        </button>
      ) : (
        children
      )}
    </div>
  )
}
export function Avatar({ name }: { name: string }) {
  return (
    <span class={'avatar a' + (Array.from(name).at(-1)!.codePointAt(0)! % 4)}>{Array.from(name)[0]}</span>
  )
}
export function Field({ name, children }: { name: string; children: ComponentChildren }) {
  return (
    <label class="field">
      <span>{name}</span>
      {children}
    </label>
  )
}
export function Seg({
  labels,
  value,
  change,
}: {
  labels: string[]
  value: string
  change: (s: string) => void
}) {
  return (
    <div class="seg">
      {labels.map((x) => (
        <button key={x} aria-pressed={value === x} onClick={() => change(x)}>
          {x}
        </button>
      ))}
    </div>
  )
}
export const hongkong = (t = Date.now()) => new Date(t + 8 * 3600000)
export function stamp(t: number) {
  const d = hongkong(t)
  return d.getUTCMonth() + 1 + ' 月 ' + d.getUTCDate() + ' 日　' + d.toISOString().slice(11, 16)
}
export function today() {
  const d = hongkong()
  return d.getUTCMonth() + 1 + ' 月 ' + d.getUTCDate() + ' 日　星期' + '日一二三四五六'[d.getUTCDay()]
}
export function Sheet({
  title,
  children,
  buttons,
  error = '',
  back,
  wide = false,
  dirty = false,
}: {
  title: string
  children: ComponentChildren
  buttons?: ComponentChildren
  error?: string
  back?: () => void
  wide?: boolean
  dirty?: boolean
}) {
  const { close, feedback } = useApp()
  const ref = useRef<HTMLDialogElement>(null)
  const [discard, ask] = useState(false)
  function requestClose() {
    if (discard) ask(false)
    else if (dirty) ask(true)
    else close()
  }
  const stepBack = discard ? () => ask(false) : back
  useLayoutEffect(() => {
    const el = ref.current!,
      prior = document.activeElement as HTMLElement | null
    el.showModal()
    return () => {
      el.close()
      if (prior?.isConnected) prior.focus({ preventScroll: true })
    }
  }, [])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.querySelector('.sheet-content')!.scrollTop = 0
    if (discard) el.querySelector<HTMLElement>('.secondary')?.focus({ preventScroll: true })
    else el.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
  }, [title, discard])
  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault()
        ;(stepBack || requestClose)()
      }}
      onClick={(e) => {
        if (e.target === ref.current) requestClose()
      }}
      class={wide ? 'wide' : ''}
    >
      <div class="sheet-frame">
        <div class="grip" />
        <header>
          {stepBack && (
            <span data-previous="">
              <Action icon="ChevronLeft" label="上一步" onClick={stepBack} />
            </span>
          )}
          <h2 id="sheet-title">{discard ? '放棄這次輸入？' : title}</h2>
          <span data-request-close={dirty ? 'yes' : 'no'}>
            <Action icon="X" label="關閉" onClick={requestClose} />
          </span>
        </header>
        {discard ? (
          <>
            <div class="sheet-content">
              <p>這次的內容還沒儲存，放棄後不會留下紀錄。</p>
            </div>
            <footer>
              <button class="secondary" onClick={() => ask(false)}>
                繼續編輯
              </button>
              <button class="danger" onClick={close}>
                放棄輸入
              </button>
            </footer>
          </>
        ) : (
          <>
            <div class="sheet-content">{children}</div>
            {(error || feedback) && (
              <div class="error" role="alert">
                {error || feedback}
              </div>
            )}
            {buttons && <footer>{buttons}</footer>}
          </>
        )}
      </div>
    </dialog>
  )
}
export function Line({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <div class="line">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  )
}
export function Empty({ text, icon = 'CircleCheck' }: { text: string; icon?: Icon }) {
  return (
    <div class="empty">
      <I n={icon} />
      {text}
    </div>
  )
}
export function GoRow({
  name,
  icon,
  onClick,
  detail,
}: {
  name: string
  icon: Icon
  onClick: () => void
  detail?: string
}) {
  return (
    <button class="go-row" onClick={onClick}>
      <i>
        <I n={icon} />
      </i>
      <span>
        {name}
        {detail && <small>{detail}</small>}
      </span>
      <I n="ChevronRight" s={18} />
    </button>
  )
}
