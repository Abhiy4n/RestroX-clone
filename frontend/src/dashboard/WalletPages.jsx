import { useState } from 'react'
import DataTable from '../ui/DataTable.jsx'
import { ColumnsMenu, EmptyState, ErrorBanner, SearchField, StatusBadge, SubmitButton, Tabs } from '../ui/components.jsx'
import { SkeletonChart, SkeletonValue } from '../ui/Skeleton.jsx'
import { formatAmount, formatDateTime, formatMoney, titleCase } from '../ui/format.js'
import ActivityChart, { ActivityLegend } from './ActivityChart.jsx'
import { SignedAmount } from './ActivityList.jsx'

const sumOf = (transactions) => transactions.reduce((total, transaction) => total + transaction.amount_minor, 0)
const isCredit = (transaction) => transaction.direction === 'credit'

export function WalletPage({ wallet, transactions, loading, error, onRetry, onNavigate }) {
  const incoming = transactions.filter(isCredit)
  const outgoing = transactions.filter((transaction) => !isCredit(transaction))
  const scope = `Across the latest ${transactions.length}`

  return <>
    <header className="page-head"><h2>Virtual wallet</h2><p>Your simulated balance and how it has moved.</p></header>
    {error && <ErrorBanner message={error} onRetry={onRetry} />}
    <section className="hero card">
      <div className="hero__copy">
        <p className="eyebrow">Available balance</p>
        <p className="hero__balance">{wallet ? formatAmount(wallet.balance, wallet.currency) : loading ? <SkeletonValue /> : '—'}</p>
        <p className="meta">Every balance change is recorded through the double-entry ledger.</p>
        <button className="btn btn--primary" type="button" onClick={() => onNavigate('transactions')}>Open transactions</button>
      </div>
      <div className="hero__aside">
        <article><span>Money in</span><strong>{loading ? <SkeletonValue /> : formatMoney(sumOf(incoming), wallet?.currency)}</strong><p>{scope}</p></article>
        <article><span>Money out</span><strong>{loading ? <SkeletonValue /> : formatMoney(sumOf(outgoing), wallet?.currency)}</strong><p>{scope}</p></article>
      </div>
    </section>
    <section className="card chart-card">
      <div className="card__head"><div><h3>Wallet activity</h3><p>Money in and out per active day</p></div><ActivityLegend /></div>
      {loading ? <SkeletonChart /> : <ActivityChart transactions={transactions} currency={wallet?.currency} />}
    </section>
  </>
}

const columns = [
  { key: 'type', label: 'Transaction', locked: true, sort: (row) => row.type, cell: (row) => <><strong className="cell-main">{titleCase(row.type)}</strong><span className="cell-sub">{formatDateTime(row.posted_at)}</span></> },
  { key: 'reference', label: 'Reference', sort: (row) => row.reference, cell: (row) => <code className="cell-muted" title={row.reference}>{row.reference}</code> },
  { key: 'status', label: 'Status', sort: (row) => row.status, cell: (row) => <StatusBadge status={row.status} /> },
  { key: 'amount', label: 'Amount', sort: (row) => (isCredit(row) ? row.amount_minor : -row.amount_minor), cell: (row) => <SignedAmount transaction={row} /> },
]

export function TransactionsPage({ transactions, loading, error, onRetry, hasMore, loadingMore, onLoadMore }) {
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [hidden, setHidden] = useState([])
  const query = search.trim().toLowerCase()
  const found = transactions.filter((row) => `${titleCase(row.type)} ${row.reference} ${row.status}`.toLowerCase().includes(query))
  const byTab = { all: found, in: found.filter(isCredit), out: found.filter((row) => !isCredit(row)) }
  const rows = byTab[tab]
  const nothingYet = !transactions.length

  return <>
    <header className="list-head"><p>Every movement on your sandbox wallet, newest first.</p></header>
    <Tabs label="Transaction direction" value={tab} onChange={setTab} options={[{ value: 'all', label: 'All' }, { value: 'in', label: 'Money in' }, { value: 'out', label: 'Money out' }].map((option) => ({ ...option, count: loading ? undefined : byTab[option.value].length }))} />
    <div className="toolbar">
      <SearchField label="Search transactions" value={search} onChange={setSearch} />
      <div className="toolbar__end"><ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} /></div>
    </div>
    {error && <ErrorBanner message={error} onRetry={nothingYet ? onRetry : onLoadMore} />}
    {(loading || rows.length > 0) && <DataTable label="Transactions" columns={columns.filter((column) => !hidden.includes(column.key))} rows={rows} rowKey="reference" loading={loading} />}
    {!loading && !rows.length && !(error && nothingYet) && <EmptyState title={nothingYet ? 'No transactions yet' : 'No matching transactions'} description={nothingYet ? 'Your sandbox wallet activity will appear here.' : 'Nothing loaded so far fits this view. Try another tab or clear the search.'}>
      {!nothingYet && <button className="btn btn--primary" type="button" onClick={() => { setTab('all'); setSearch('') }}>Reset view</button>}
    </EmptyState>}
    {!loading && !nothingYet && <div className="pager">
      <p className="pager__info" aria-live="polite">{transactions.length} loaded{hasMore ? '' : ', that is everything'}</p>
      {hasMore && <SubmitButton type="button" className="btn--outline" busy={loadingMore} busyLabel="Loading…" onClick={onLoadMore}>Load older</SubmitButton>}
    </div>}
  </>
}
