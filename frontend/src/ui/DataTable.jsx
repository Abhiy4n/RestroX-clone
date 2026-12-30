import { useState } from 'react'
import Icon from '../dashboard/Icon.jsx'
import Menu from './Menu.jsx'
import Skeleton from './Skeleton.jsx'
import Spinner from './Spinner.jsx'

const SKELETON_ROWS = 6

// columns: { key, label, cell(row), sort?(row), locked? }. Only pass `sort` when every row is loaded.
// actions(row) returns [{ label, onSelect, danger?, disabled? }] for the row menu.
export default function DataTable({ label, columns, rows, rowKey, rowName, loading = false, onOpen, actions, selection }) {
  const [sort, setSort] = useState(null)
  const sortColumn = columns.find((column) => column.key === sort?.key)
  const sortedRows = sortColumn ? [...rows].sort((a, b) => compare(sortColumn.sort(a), sortColumn.sort(b)) * sort.direction) : rows
  const ids = rows.map((row) => row[rowKey])
  const selectedCount = selection ? ids.filter((id) => selection.ids.includes(id)).length : 0
  const allSelected = ids.length > 0 && selectedCount === ids.length
  const firstLoad = loading && !rows.length

  function toggleSort(key) {
    setSort((current) => ({ key, direction: current?.key === key ? -current.direction : 1 }))
  }

  function openRow(event, row) {
    // Controls inside the row keep their own click.
    if (onOpen && !event.target.closest('button, a, input, [popover]')) onOpen(row)
  }

  return <div className={`table-card${loading ? ' is-loading' : ''}`} aria-busy={loading}>
    <table className="data-table" aria-label={label}>
      <thead><tr>
        {selection && <th className="data-table__check"><input type="checkbox" aria-label="Select all shown rows" checked={allSelected} ref={(input) => { if (input) input.indeterminate = selectedCount > 0 && !allSelected }} onChange={() => selection.onToggle(ids, !allSelected)} /></th>}
        {columns.map((column) => {
          const active = sort?.key === column.key
          return <th key={column.key} aria-sort={active ? (sort.direction === 1 ? 'ascending' : 'descending') : undefined}>
            {column.sort ? <button type="button" onClick={() => toggleSort(column.key)}>{column.label}<span aria-hidden="true">{active ? (sort.direction === 1 ? '↑' : '↓') : ''}</span></button> : column.label}
          </th>
        })}
        {actions && <th className="data-table__actions"><span className="sr-only">Actions</span></th>}
      </tr></thead>
      <tbody inert={loading}>
        {firstLoad && Array.from({ length: SKELETON_ROWS }, (_, index) => <tr className="is-skeleton" key={index}>
          {selection && <td className="data-table__check" />}
          {columns.map((column) => <td key={column.key}><Skeleton /></td>)}
          {actions && <td className="data-table__actions" />}
        </tr>)}
        {sortedRows.map((row) => {
          const id = row[rowKey]
          const selected = selection?.ids.includes(id)
          return <tr key={id} className={`${onOpen ? 'is-clickable' : ''}${selected ? ' is-selected' : ''}`} onClick={(event) => openRow(event, row)}>
            {selection && <td className="data-table__check"><input type="checkbox" aria-label={`Select ${rowName(row)}`} checked={selected} onChange={() => selection.onToggle([id], !selected)} /></td>}
            {columns.map((column, index) => <td key={column.key} className={index === 0 ? 'is-main' : undefined} data-label={column.label}>{column.cell(row)}</td>)}
            {actions && <td className="data-table__actions"><RowMenu name={rowName(row)} items={actions(row)} /></td>}
          </tr>
        })}
      </tbody>
    </table>
    {loading && !firstLoad && <Spinner large className="table-card__spinner" label="Loading rows" />}
  </div>
}

function RowMenu({ name, items }) {
  return <Menu align="end" trigger={<Icon name="more" />} triggerProps={{ className: 'icon-btn', 'aria-label': `Actions for ${name}` }}>
    {(close) => items.map((item) => <button key={item.label} type="button" className={item.danger ? 'is-danger' : ''} disabled={item.disabled} onClick={() => { close(); item.onSelect() }}>{item.label}</button>)}
  </Menu>
}

function compare(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a ?? '').localeCompare(String(b ?? ''), 'en', { numeric: true })
}
