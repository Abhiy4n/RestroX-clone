import { useEffect, useId, useRef, useState } from 'react'

const GAP = 6
const EDGE = 12
const ITEMS = 'button:not(:disabled), a, input'

// Native popover: outside click, Escape and the top layer come from the browser.
// `children` receives a close function and whether the menu is open.
// The menu opens upwards when there is less than `roomBelow` under the trigger.
export default function Menu({ trigger, triggerProps, menuProps, className = '', align = 'start', matchWidth = false, roomBelow = 260, children }) {
  const id = useId()
  const buttonRef = useRef(null)
  const menuRef = useRef(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const closeOnMove = (event) => {
      if (!menuRef.current?.contains(event.target)) menuRef.current?.hidePopover()
    }
    window.addEventListener('scroll', closeOnMove, true)
    window.addEventListener('resize', closeOnMove)
    return () => {
      window.removeEventListener('scroll', closeOnMove, true)
      window.removeEventListener('resize', closeOnMove)
    }
  }, [open])

  function place(event) {
    if (event.newState !== 'open') return
    const box = buttonRef.current.getBoundingClientRect()
    const below = window.innerHeight - box.bottom
    const upwards = below < roomBelow && box.top > below
    const room = (upwards ? box.top : below) - GAP - EDGE
    Object.assign(menuRef.current.style, {
      left: align === 'start' ? `${Math.max(EDGE, box.left)}px` : 'auto',
      right: align === 'end' ? `${Math.max(EDGE, window.innerWidth - box.right)}px` : 'auto',
      top: upwards ? 'auto' : `${box.bottom + GAP}px`,
      bottom: upwards ? `${window.innerHeight - box.top + GAP}px` : 'auto',
      maxHeight: `${room}px`,
      minWidth: matchWidth ? `${Math.max(box.width, 200)}px` : '',
    })
  }

  function handleToggle(event) {
    const isOpen = event.newState === 'open'
    setOpen(isOpen)
    if (isOpen) (menuRef.current.querySelector('[aria-selected="true"]') || menuRef.current.querySelector(ITEMS))?.focus()
  }

  function handleMenuKey(event) {
    menuProps?.onKeyDown?.(event)
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const items = [...menuRef.current.querySelectorAll(ITEMS)]
    const current = items.indexOf(document.activeElement)
    const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: -1 }[event.key]
    items[(next + items.length) % items.length]?.focus()
  }

  function openFromKey(event) {
    if (open || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    buttonRef.current.click()
  }

  return <>
    <button ref={buttonRef} type="button" aria-haspopup="true" aria-expanded={open} popoverTarget={id} onKeyDown={openFromKey} {...triggerProps}>{trigger}</button>
    <div ref={menuRef} id={id} popover="auto" {...menuProps} className={`menu-pop ${className}`.trim()} onBeforeToggle={place} onToggle={handleToggle} onKeyDown={handleMenuKey}>
      {children(() => menuRef.current?.hidePopover(), open)}
    </div>
  </>
}
