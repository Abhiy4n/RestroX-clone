import { useEffect, useId, useRef, useState } from 'react'

// Native dialog: it supplies the focus trap, top layer and focus return.
// `dirty` asks before closing, `busy` blocks closing, `lockDismiss` leaves only the footer buttons.
export default function Modal({ open, title, description, onClose, lockDismiss = false, busy = false, dirty = false, error = '', className = '', children, actions }) {
  const dialogRef = useRef(null)
  const discardRef = useRef(null)
  const pressClosedPopover = useRef(false)
  const titleId = useId()
  const discardId = useId()
  // Keeps the last content on screen while the exit transition plays.
  const [shown, setShown] = useState({ title, description, children, actions })

  if (open && (shown.title !== title || shown.description !== description || shown.children !== children || shown.actions !== actions)) {
    setShown({ title, description, children, actions })
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.querySelector('[data-autofocus]:not(:disabled)')?.focus()
    } else if (!open && dialog.open) {
      discardRef.current.close()
      dialog.close()
    }
  }, [open])

  // Cancel, Escape and the backdrop all go through here.
  function requestClose() {
    if (busy || lockDismiss) return
    if (dirty) discardRef.current.showModal()
    else onClose()
  }

  function handleKeyDown(event) {
    // An open dropdown takes Escape first; the browser closes it.
    if (event.key !== 'Escape' || dialogRef.current.querySelector(':popover-open')) return
    event.preventDefault()
    event.stopPropagation()
    if (discardRef.current.open) discardRef.current.close()
    else requestClose()
  }

  const content = open ? { title, description, children, actions } : shown

  return <dialog
    ref={dialogRef}
    className={`dialog ${className}`.trim()}
    aria-labelledby={titleId}
    onKeyDown={handleKeyDown}
    onCancel={(event) => event.preventDefault()}
    onPointerDown={() => { pressClosedPopover.current = Boolean(dialogRef.current.querySelector(':popover-open')) }}
    onClick={(event) => { if (event.target === event.currentTarget && !pressClosedPopover.current) requestClose() }}
  >
    <div className="dialog__inner">
      <header><h3 id={titleId}>{content.title}</h3>{content.description && <p>{content.description}</p>}</header>
      {content.children}
      {open && error && <p className="dialog__error" role="alert">{error}</p>}
      <div className="dialog__actions">{content.actions?.(requestClose)}</div>
    </div>

    <dialog ref={discardRef} className="dialog dialog--small" aria-labelledby={discardId}>
      <div className="dialog__inner">
        <header><h3 id={discardId}>Discard this draft?</h3><p>What you typed will be lost.</p></header>
        <div className="dialog__actions">
          <button className="btn btn--outline" type="button" onClick={() => discardRef.current.close()}>Keep editing</button>
          <button className="btn btn--danger" type="button" onClick={() => { discardRef.current.close(); onClose() }}>Discard</button>
        </div>
      </div>
    </dialog>
  </dialog>
}
