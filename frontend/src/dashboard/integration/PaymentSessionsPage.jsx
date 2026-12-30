import { useState } from 'react'
import DataTable from '../../ui/DataTable.jsx'
import Modal from '../../ui/Modal.jsx'
import { ColumnsMenu, CopyValue, DetailList, DetailRow, EmptyState, ErrorBanner, FilterToken, Kpi, Pager, Pending, SearchField, StatusBadge, SubmitButton, Tabs } from '../../ui/components.jsx'
import { formatDate, formatDateTime, formatMoney, titleCase } from '../../ui/format.js'
import { toast } from '../../ui/toast.js'
import Icon from '../Icon.jsx'
import { useList } from './useList.js'

const statuses = ['pending', 'succeeded', 'failed', 'cancelled', 'expired']
const copyFailed = (message) => toast({ type: 'error', title: 'Copy failed', text: message })

const columns = [
  { key: 'reference', label: 'Payment', locked: true, cell: (row) => <><strong className="cell-main" title={row.merchant_reference}>{row.merchant_reference}</strong><span className="cell-sub">{formatDate(row.created_at)}</span></> },
  { key: 'payment_id', label: 'Payment ID', cell: (row) => <CopyValue value={row.payment_id} label="Copy payment ID" onError={copyFailed} /> },
  { key: 'merchant', label: 'Merchant', cell: (row) => <span className="cell-main cell-main--regular" title={row.merchant_name}>{row.merchant_name}</span> },
  { key: 'amount', label: 'Amount', cell: (row) => <span className="tabular">{formatMoney(row.amount_minor, row.currency)}</span> },
  { key: 'status', label: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
]

export default function PaymentSessionsPage() {
  const [search, setSearch] = useState('')
  const [merchantId, setMerchantId] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [hidden, setHidden] = useState([])
  const [opened, setOpened] = useState(null)
  const { data, loading, error, refresh } = useList('/api/payments', { search, merchant_id: merchantId, status }, page)
  const payments = data?.payments || []
  const summary = data?.summary
  const filtered = Boolean(search.trim() || merchantId || status)
  const filterBy = (setter) => (value) => { setter(value); setPage(1) }
  const show = (value) => (summary ? value() : <Pending waiting={loading} />)

  function resetView() {
    setSearch('')
    setMerchantId('')
    setStatus('')
    setPage(1)
  }

  return <>
    <header className="list-head">
      <p>Checkout sessions created by your merchants. Click a row to open it.</p>
      <div className="list-head__actions"><SubmitButton type="button" className="btn--outline" busy={loading} busyLabel="Refresh" onClick={refresh}><Icon name="refresh" /> Refresh</SubmitButton></div>
    </header>

    <section className="kpi-strip kpi-strip--three card" aria-label="Payment summary">
      <Kpi label="Total payments" value={show(() => summary.total)} note="Across all merchants" />
      <Kpi label="Success rate" value={show(() => (summary.total ? `${Math.round((summary.succeeded / summary.total) * 100)}%` : '—'))} note={summary ? `${summary.succeeded} succeeded` : 'Of all payments'} />
      <Kpi label="Successful volume" value={show(() => formatMoney(summary.volume_minor))} note="Completed sandbox payments" />
    </section>

    <Tabs label="Payment status" value={status} onChange={filterBy(setStatus)} options={[{ value: '', label: 'All' }, ...statuses.map((value) => ({ value, label: titleCase(value) }))]} />
    <div className="toolbar">
      <SearchField label="Search payments" value={search} onChange={filterBy(setSearch)} />
      <FilterToken label="Merchant" value={merchantId} options={(data?.merchants || []).map((merchant) => ({ value: merchant.merchant_id, label: merchant.name }))} onChange={filterBy(setMerchantId)} />
      <div className="toolbar__end"><ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} /></div>
    </div>

    {error && <ErrorBanner message={error} onRetry={refresh} />}
    {(loading || payments.length > 0) && <>
      <DataTable label="Payment sessions" columns={columns.filter((column) => !hidden.includes(column.key))} rows={payments} rowKey="payment_id" rowName={(row) => row.merchant_reference} loading={loading} onOpen={setOpened} actions={(row) => [{ label: 'Open', onSelect: () => setOpened(row) }]} />
      <Pager meta={data?.meta} onPage={setPage} />
    </>}
    {!loading && !error && !payments.length && (filtered
      ? <EmptyState title="No matching payments" description="No payment fits this view. Try another tab, or remove a filter."><button className="btn btn--primary" type="button" onClick={resetView}>Reset view</button></EmptyState>
      : <EmptyState title="No payments yet" description="Sessions appear here as soon as a merchant creates one with its API key." />)}

    <Modal open={Boolean(opened)} onClose={() => setOpened(null)} title={opened?.merchant_reference} description="Payment details" actions={(close) => <button className="btn btn--primary" type="button" data-autofocus onClick={close}>Close</button>}>
      {opened && <DetailList>
        <DetailRow label="Payment ID"><CopyValue value={opened.payment_id} label="Copy payment ID" /></DetailRow>
        <DetailRow label="Merchant">{opened.merchant_name}</DetailRow>
        <DetailRow label="Status"><StatusBadge status={opened.status} /></DetailRow>
        <DetailRow label="Amount">{formatMoney(opened.amount_minor, opened.currency)}</DetailRow>
        <DetailRow label="Description">{opened.description || '—'}</DetailRow>
        <DetailRow label="Created">{formatDateTime(opened.created_at)}</DetailRow>
        <DetailRow label="Expires">{formatDateTime(opened.expires_at)}</DetailRow>
        <DetailRow label="Paid">{formatDateTime(opened.paid_at)}</DetailRow>
      </DetailList>}
    </Modal>
  </>
}
