import { useEffect, useRef, useState } from 'react'
import Icon from '../dashboard/Icon.jsx'
import Menu from './Menu.jsx'
import { SkeletonValue } from './Skeleton.jsx'
import { titleCase } from './format.js'

const dotByStatus = {
  active: 'done',
  succeeded: 'done',
  posted: 'done',
  completed: 'done',
  pending: 'waiting',
  expired: 'half',
  cancelled: 'empty',
  disabled: 'failed',
  revoked: 'failed',
  failed: 'failed',
}

export function StatusBadge({ status }) {
  return <span className="state"><i className={`dot dot--${dotByStatus[status] || 'empty'}`} />{titleCase(status)}</span>
}

export function CopyButton({ value, label = 'Copy', onError }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copyValue() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1500)
    } catch {
      onError?.('Clipboard access failed. Copy the value manually.')
    }
  }

  return <button className={`icon-btn copy-button${copied ? ' is-copied' : ''}`} type="button" onClick={copyValue} aria-label={copied ? 'Copied' : label} title={copied ? 'Copied' : label}>
    <Icon name="copy" /><Icon name="check" />
  </button>
}

export function SubmitButton({ busy, busyLabel, className = 'btn--primary', children, ...props }) {
  return <button className={`btn ${className}${busy ? ' is-loading' : ''}`} type="submit" aria-busy={busy} {...props} disabled={busy || props.disabled}>{busy ? busyLabel : children}</button>
}

// Use `group` when the control is a Select or DateField: a label around those would re-click their button.
export function Field({ label, group = false, optional = false, wide = false, error, hint, children }) {
  const Wrapper = group ? 'div' : 'label'
  return <Wrapper className={`field${wide ? ' field--wide' : ''}`}>
    <span>{label}{optional && <em> optional</em>}</span>
    {children}
    {hint && !error && <small>{hint}</small>}
    {error && <small className="field__error" role="alert">{error}</small>}
  </Wrapper>
}

export function Tabs({ label, value, options, onChange }) {
  function moveTab(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const index = options.findIndex((option) => option.value === value)
    const next = (index + step + options.length) % options.length
    onChange(options[next].value)
    event.currentTarget.children[next].focus()
  }

  return <div className="tabs" role="tablist" aria-label={label} onKeyDown={moveTab}>
    {options.map((option) => {
      const active = option.value === value
      return <button key={option.value} className={`tab${active ? ' is-active' : ''}`} type="button" role="tab" aria-selected={active} tabIndex={active ? 0 : -1} onClick={() => onChange(option.value)}>
        {option.label}{option.count !== undefined && <span>{option.count.toLocaleString('en-US')}</span>}
      </button>
    })}
  </div>
}

export function SearchField({ label, value, onChange }) {
  const inputRef = useRef(null)
  return <label className="search-field">
    <Icon name="search" />
    <span className="sr-only">{label}</span>
    <input ref={inputRef} type="search" placeholder={label} autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} />
    {value && <button type="button" aria-label="Clear search" onClick={() => { onChange(''); inputRef.current?.focus() }}><Icon name="x" /></button>}
  </label>
}

// A dashed "+ Filter" button that becomes a "Label is Value ×" token once a value is picked.
export function FilterToken({ label, value, options, onChange }) {
  const selected = options.find((option) => option.value === value)
  const list = (close) => options.length
    ? options.map((option) => <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => { close(); onChange(option.value) }}>{option.label}{option.value === value && <Icon name="check" />}</button>)
    : <p className="menu-pop__note">Nothing to filter by yet.</p>

  if (!value) return <Menu trigger={<><Icon name="plus" /> {label}</>} triggerProps={{ className: 'token-add', 'aria-label': `Filter by ${label.toLowerCase()}` }}>{list}</Menu>

  return <span className="token">
    <span>{label}</span><span>is</span>
    <Menu trigger={selected?.label || value} triggerProps={{ className: 'token__value', 'aria-label': `Change ${label.toLowerCase()} filter` }}>{list}</Menu>
    <button type="button" className="token__remove" aria-label={`Remove ${label.toLowerCase()} filter`} onClick={() => onChange('')}><Icon name="x" /></button>
  </span>
}

export function ColumnsMenu({ columns, hidden, onChange }) {
  return <Menu trigger={<><Icon name="columns" /> View</>} triggerProps={{ className: 'btn btn--outline', 'aria-label': 'Choose visible columns' }}>
    {() => columns.filter((column) => !column.locked).map((column) => <label key={column.key}>
      <input type="checkbox" checked={!hidden.includes(column.key)} onChange={() => onChange(hidden.includes(column.key) ? hidden.filter((key) => key !== column.key) : [...hidden, column.key])} />{column.label}
    </label>)}
  </Menu>
}

export function Pager({ meta, onPage }) {
  if (!meta?.total) return null
  const { current_page: current, last_page: last } = meta
  const buttons = [
    ['First page', 'first', 1, current <= 1],
    ['Previous page', 'prev', current - 1, current <= 1],
    ['Next page', 'next', current + 1, current >= last],
    ['Last page', 'last', last, current >= last],
  ]

  return <div className="pager">
    <span>Page {current} of {last}</span>
    <p className="pager__info" aria-live="polite">{meta.from || 0}-{meta.to || 0} of {meta.total.toLocaleString('en-US')}</p>
    <div className="pager__nav">
      {buttons.map(([label, icon, page, disabled]) => <button key={icon} className="btn btn--outline pager__btn" type="button" aria-label={label} disabled={disabled} onClick={() => onPage(page)}><Icon name={icon} /></button>)}
    </div>
  </div>
}

const ticket = 'M6 0h164a6 6 0 0 1 6 6v10a7 7 0 0 0 0 14v10a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V30a7 7 0 0 0 0-14V6a6 6 0 0 1 6-6Z'

export function EmptyState({ title, description, children }) {
  return <div className="empty">
    <svg className="empty-art" viewBox="0 0 320 250" fill="none" aria-hidden="true">
      <path className="art-wire" d="M57 56h65v50M160 22v84M263 56h-65v50" />
      {[[48, 56], [160, 22], [272, 56]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="17" className="art-dot" /><path d={`M${x - 7} ${y}h14M${x} ${y - 7}v14`} className="art-plus" /></g>)}
      {[106, 152, 198].map((y, index) => <g key={y} transform={`translate(72 ${y})`}>
        <path className="art-ticket" d={ticket} /><path className="art-cut" d="M52 8v30" />
        <rect x="17" y="12" width="22" height="22" rx="5" className={index ? 'art-fill' : 'art-dot'} />
        <path className="art-line" d={`M68 15H${156 - index * 14}M68 23H${142 - index * 8}M68 31H${120 + index * 10}`} />
      </g>)}
    </svg>
    <h2>{title}</h2>
    <p>{description}</p>
    {children && <div className="empty__actions">{children}</div>}
  </div>
}

export function ErrorBanner({ message, onRetry }) {
  return <div className="banner" role="alert"><Icon name="alert" /><p>{message}</p>{onRetry && <button className="btn btn--outline" type="button" onClick={onRetry}>Try again</button>}</div>
}

export function DetailList({ children }) {
  return <dl className="detail-list">{children}</dl>
}

export function DetailRow({ label, children }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>
}

export function CopyValue({ value, label, onError }) {
  return <span className="copy-value"><code title={value}>{value}</code><CopyButton value={value} label={label} onError={onError} /></span>
}

export function Pending({ waiting }) {
  return waiting ? <SkeletonValue /> : '—'
}

export function Kpi({ label, value, note }) {
  return <article className="kpi"><p>{label}</p><div className="kpi__value">{value}</div><p className="kpi__note">{note}</p></article>
}
