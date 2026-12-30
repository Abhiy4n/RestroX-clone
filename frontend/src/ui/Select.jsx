import Icon from '../dashboard/Icon.jsx'
import Menu from './Menu.jsx'

// Replaces the native select, whose open list cannot be styled. options: [{ value, label }].
export default function Select({ label, value, options, onChange, disabled = false, invalid = false }) {
  const selected = options.find((option) => option.value === value)

  // Typing a letter jumps to the next option that starts with it, as a native select does.
  function jumpToLetter(event) {
    if (event.key.length !== 1 || event.key === ' ' || event.ctrlKey || event.metaKey || event.altKey) return
    const items = [...event.currentTarget.children]
    const from = items.indexOf(document.activeElement) + 1
    const match = [...items.slice(from), ...items.slice(0, from)].find((item) => item.textContent.toLowerCase().startsWith(event.key.toLowerCase()))
    match?.focus()
  }

  return <Menu
    className="menu-pop--select"
    matchWidth
    trigger={<><span>{selected?.label ?? 'Select'}</span><Icon name="chevron" /></>}
    triggerProps={{ className: 'control-btn', disabled, 'aria-haspopup': 'listbox', 'aria-label': `${label}: ${selected?.label ?? 'none selected'}`, 'data-invalid': invalid || undefined }}
    menuProps={{ role: 'listbox', 'aria-label': label, onKeyDown: jumpToLetter }}
  >
    {(close) => options.map((option) => <button key={option.value} type="button" role="option" aria-selected={option.value === value} title={option.label} onClick={() => { close(); onChange(option.value) }}>
      <span>{option.label}</span>{option.value === value && <Icon name="check" />}
    </button>)}
  </Menu>
}
