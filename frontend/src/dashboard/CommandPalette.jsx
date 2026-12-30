import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

export default function CommandPalette({ open, commands, onClose }) {
  const dialogRef = useRef(null)
  const [query, setQuery] = useState('')
  const [highlighted, setHighlighted] = useState(0)
  const results = commands.filter((command) => command.label.toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) {
      setQuery('')
      setHighlighted(0)
      dialog.showModal()
    } else if (!open && dialog.open) dialog.close()
  }, [open])

  function handleKeyDown(event) {
    if (event.key === 'Enter' && results[highlighted]) {
      event.preventDefault()
      results[highlighted].run()
      return
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (!step || !results.length) return
    event.preventDefault()
    const next = (highlighted + step + results.length) % results.length
    setHighlighted(next)
    document.getElementById(`command-${results[next].id}`)?.scrollIntoView({ block: 'nearest' })
  }

  return <dialog ref={dialogRef} className="dialog command" aria-label="Search pages and actions" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="command__search">
      <Icon name="search" />
      <input type="text" placeholder="Search pages and actions…" autoComplete="off" role="combobox" aria-label="Search pages and actions" aria-expanded="true" aria-controls="command-results" aria-activedescendant={results[highlighted] ? `command-${results[highlighted].id}` : undefined} value={query} onChange={(event) => { setQuery(event.target.value); setHighlighted(0) }} onKeyDown={handleKeyDown} />
      <kbd>Esc</kbd>
    </div>
    <div className="command__results" id="command-results" role="listbox" aria-label="Results">
      {results.map((command, index) => <div key={command.id} role="presentation">
        {results[index - 1]?.group !== command.group && <p role="presentation">{command.group}</p>}
        <button id={`command-${command.id}`} type="button" role="option" tabIndex="-1" aria-selected={index === highlighted} onPointerMove={() => setHighlighted(index)} onClick={command.run}><Icon name={command.icon} />{command.label}</button>
      </div>)}
      {!results.length && <p role="status">Nothing matches “{query}”.</p>}
    </div>
  </dialog>
}
