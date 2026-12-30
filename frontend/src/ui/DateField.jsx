import { useEffect, useRef, useState } from 'react'
import Icon from '../dashboard/Icon.jsx'
import Menu from './Menu.jsx'
import { formatDate } from './format.js'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const DAY_STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
const CALENDAR_HEIGHT = 330

// Dates are local, and leave this file as yyyy-mm-dd strings.
const toDate = (value) => new Date(`${value}T00:00:00`)
const toValue = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')

// Calendar in a popover, replacing the native date input. `value` is "" when empty.
export default function DateField({ label, value, onChange, notBeforeToday = false, invalid = false }) {
  const shown = value ? formatDate(toDate(value)) : ''

  return <Menu
    className="menu-pop--calendar"
    roomBelow={CALENDAR_HEIGHT}
    trigger={<><span className={shown ? '' : 'control-btn__placeholder'}>{shown || 'Choose a date'}</span><Icon name="calendar" /></>}
    triggerProps={{ className: 'control-btn', 'aria-haspopup': 'dialog', 'aria-label': `${label}: ${shown || 'no date chosen'}`, 'data-invalid': invalid || undefined }}
    menuProps={{ role: 'dialog', 'aria-label': label }}
  >
    {(close, open) => open && <Calendar value={value} notBeforeToday={notBeforeToday} onPick={(next) => { close(); onChange(next) }} />}
  </Menu>
}

function Calendar({ value, notBeforeToday, onPick }) {
  const [today] = useState(() => toValue(new Date()))
  const min = notBeforeToday ? today : ''
  const [focused, setFocused] = useState(value || today)
  const gridRef = useRef(null)
  const moveFocus = useRef(true)
  const month = toDate(focused)
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const firstOfMonth = toValue(first)

  useEffect(() => {
    if (moveFocus.current) gridRef.current.querySelector('[tabindex="0"]')?.focus()
    moveFocus.current = false
  }, [focused])

  function goTo(date, withFocus) {
    const next = toValue(date)
    moveFocus.current = withFocus
    setFocused(next < min ? min : next)
  }

  function changeMonth(step) {
    const lastDay = new Date(month.getFullYear(), month.getMonth() + step + 1, 0).getDate()
    goTo(new Date(month.getFullYear(), month.getMonth() + step, Math.min(month.getDate(), lastDay)), false)
  }

  function handleKeyDown(event) {
    const step = DAY_STEPS[event.key]
    if (!step) return
    // The menu would otherwise use the arrows to walk its buttons.
    event.preventDefault()
    event.stopPropagation()
    goTo(new Date(month.getFullYear(), month.getMonth(), month.getDate() + step), true)
  }

  return <div className="calendar">
    <div className="calendar__head">
      <button className="icon-btn" type="button" aria-label="Previous month" disabled={firstOfMonth <= min} onClick={() => changeMonth(-1)}><Icon name="prev" /></button>
      <strong aria-live="polite">{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</strong>
      <button className="icon-btn" type="button" aria-label="Next month" onClick={() => changeMonth(1)}><Icon name="next" /></button>
    </div>
    <div className="calendar__grid" ref={gridRef} onKeyDown={handleKeyDown}>
      {WEEKDAYS.map((day) => <span key={day} aria-hidden="true">{day}</span>)}
      {Array.from({ length: dayCount }, (_, index) => {
        const date = new Date(month.getFullYear(), month.getMonth(), index + 1)
        const day = toValue(date)
        return <button
          key={day}
          type="button"
          style={index ? undefined : { gridColumnStart: first.getDay() + 1 }}
          tabIndex={day === focused ? 0 : -1}
          disabled={day < min}
          aria-pressed={day === value}
          aria-current={day === today ? 'date' : undefined}
          aria-label={formatDate(date)}
          onClick={() => onPick(day)}
        >{index + 1}</button>
      })}
    </div>
  </div>
}
