import { useState } from 'react'
import { apiRequest } from '../../auth/api.js'
import DataTable from '../../ui/DataTable.jsx'
import Modal from '../../ui/Modal.jsx'
import Select from '../../ui/Select.jsx'
import { ColumnsMenu, CopyValue, DetailList, DetailRow, EmptyState, ErrorBanner, Field, Pager, SearchField, StatusBadge, SubmitButton, Tabs } from '../../ui/components.jsx'
import { formatDate, integrationLabel } from '../../ui/format.js'
import { toast } from '../../ui/toast.js'
import Icon from '../Icon.jsx'
import { GenerateKeyFlow, MerchantCredentials } from './ApiKeysPage.jsx'
import { useList } from './useList.js'

const emptyForm = { name: '', website_url: '', integration_type: 'website' }
const integrationTypes = [
  { value: 'website', label: 'Website' },
  { value: 'mobile_app', label: 'Mobile Application' },
  { value: 'server_api', label: 'API' },
]
const copyFailed = (message) => toast({ type: 'error', title: 'Copy failed', text: message })

export default function MerchantsPage({ startCreating = false }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [hidden, setHidden] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [opened, setOpened] = useState(null)
  // null, or { merchant } where merchant is null while creating.
  const [form, setForm] = useState(startCreating ? { merchant: null } : null)
  const [statusTarget, setStatusTarget] = useState(null)
  // null, or { merchant, created } where created is true right after making the merchant.
  const [keyTarget, setKeyTarget] = useState(null)
  const { data, loading, error, refresh } = useList('/api/merchants', { search, status }, page)
  const merchants = data?.merchants || []
  const filtered = Boolean(search.trim() || status)

  function resetView() {
    setSearch('')
    setStatus('')
    setPage(1)
  }

  function handleSaved(merchant, editing) {
    setForm(null)
    if (opened) setOpened(merchant)
    refresh()
    if (editing) {
      toast({ title: 'Merchant updated', text: merchant.name })
    } else {
      setPage(1)
      setKeyTarget({ merchant, created: true })
    }
  }

  function handleStatusChanged(merchant) {
    setStatusTarget(null)
    if (opened) setOpened(merchant)
    refresh()
    const enabled = merchant.status === 'active'
    toast({ type: enabled ? 'success' : 'delete', title: enabled ? 'Merchant re-enabled' : 'Merchant disabled', text: merchant.name })
  }

  function toggleSelection(ids, on) {
    setSelectedIds((current) => [...current.filter((id) => !ids.includes(id)), ...(on ? ids : [])])
  }

  async function copySelected() {
    try {
      await navigator.clipboard.writeText(selectedIds.join('\n'))
      toast({ title: `${selectedIds.length} merchant ${selectedIds.length === 1 ? 'ID' : 'IDs'} copied` })
    } catch {
      copyFailed('Clipboard access was blocked.')
    }
  }

  const columns = [
    { key: 'name', label: 'Merchant', locked: true, cell: (row) => <><button className="cell-main" type="button" title={row.name} onClick={() => setOpened(row)}>{row.name}</button><WebsiteLink value={row.website_url} /></> },
    { key: 'merchant_id', label: 'Merchant ID', cell: (row) => <CopyValue value={row.merchant_id} label="Copy merchant ID" onError={copyFailed} /> },
    { key: 'status', label: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'integration', label: 'Integration', cell: (row) => <span className="chip">{integrationLabel(row.integration_type)}</span> },
    { key: 'created', label: 'Created', cell: (row) => <span className="cell-muted">{formatDate(row.created_at)}</span> },
  ]

  const dialogs = <>
    <MerchantFormModal target={form} onClose={() => setForm(null)} onSaved={handleSaved} />
    <StatusModal merchant={statusTarget} onClose={() => setStatusTarget(null)} onChanged={handleStatusChanged} />
    <GenerateKeyFlow open={Boolean(keyTarget)} merchants={keyTarget ? [keyTarget.merchant] : []} merchantCreated={keyTarget?.created} onClose={() => setKeyTarget(null)} onCreated={() => {}} />
  </>

  if (opened) return <div className="view">
    <MerchantDetail merchant={opened} onBack={() => setOpened(null)} onEdit={() => setForm({ merchant: opened })} onStatus={() => setStatusTarget(opened)} />
    {dialogs}
  </div>

  return <>
    <header className="list-head">
      <p>Applications connected to your sandbox. Click a row to open it.</p>
      <div className="list-head__actions"><button className="btn btn--primary" type="button" onClick={() => setForm({ merchant: null })}><Icon name="plus" /> Create merchant</button></div>
    </header>

    <Tabs label="Merchant status" value={status} onChange={(value) => { setStatus(value); setPage(1) }} options={[
      { value: '', label: 'All', count: data?.summary?.total },
      { value: 'active', label: 'Active', count: data?.summary?.active },
      { value: 'disabled', label: 'Disabled', count: data?.summary?.disabled },
    ]} />

    <div className="toolbar">
      <SearchField label="Search merchants" value={search} onChange={(value) => { setSearch(value); setPage(1) }} />
      <div className="toolbar__end">
        {selectedIds.length > 0 && <>
          <button className="btn btn--outline" type="button" onClick={copySelected}><Icon name="copy" /> Copy IDs ({selectedIds.length})</button>
          <button className="btn btn--outline" type="button" onClick={() => setSelectedIds([])}>Clear</button>
        </>}
        <ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} />
      </div>
    </div>

    {error && <ErrorBanner message={error} onRetry={refresh} />}
    {(loading || merchants.length > 0) && <>
      <DataTable
        label="Merchants"
        columns={columns.filter((column) => !hidden.includes(column.key))}
        rows={merchants}
        rowKey="merchant_id"
        rowName={(row) => row.name}
        loading={loading}
        onOpen={setOpened}
        selection={{ ids: selectedIds, onToggle: toggleSelection }}
        actions={(row) => [
          { label: 'Open', onSelect: () => setOpened(row) },
          { label: 'Edit', onSelect: () => setForm({ merchant: row }) },
          { label: 'Generate API key', disabled: row.status !== 'active', onSelect: () => setKeyTarget({ merchant: row, created: false }) },
          row.status === 'active'
            ? { label: 'Disable', danger: true, onSelect: () => setStatusTarget(row) }
            : { label: 'Re-enable', onSelect: () => setStatusTarget(row) },
        ]}
      />
      <Pager meta={data?.meta} onPage={setPage} />
    </>}
    {!loading && !error && !merchants.length && (filtered
      ? <EmptyState title="No matching merchants" description="No merchant fits this view. Try another tab, or clear the search."><button className="btn btn--primary" type="button" onClick={resetView}>Reset view</button></EmptyState>
      : <EmptyState title="No merchants yet" description="Create your first merchant to issue API keys and accept sandbox payments."><button className="btn btn--primary" type="button" onClick={() => setForm({ merchant: null })}><Icon name="plus" /> Create merchant</button></EmptyState>)}
    {dialogs}
  </>
}

function MerchantDetail({ merchant, onBack, onEdit, onStatus }) {
  const [tab, setTab] = useState('overview')
  const active = merchant.status === 'active'

  return <>
    <button className="btn btn--outline back-link" type="button" onClick={onBack}><Icon name="arrowLeft" /> All merchants</button>
    <header className="list-head detail-head">
      <div><h2>{merchant.name}</h2><CopyValue value={merchant.merchant_id} label="Copy merchant ID" onError={copyFailed} /></div>
      <div className="list-head__actions">
        <button className="btn btn--outline" type="button" onClick={onEdit}><Icon name="pencil" /> Edit merchant</button>
        <button className={`btn ${active ? 'btn--outline btn--quiet-danger' : 'btn--primary'}`} type="button" onClick={onStatus}>{active ? 'Disable' : 'Re-enable'}</button>
      </div>
    </header>
    <Tabs label="Merchant sections" value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Overview' }, { value: 'credentials', label: 'API credentials' }]} />

    {tab === 'credentials' ? <MerchantCredentials merchant={merchant} /> : <div className="split">
      <section className="card">
        <div className="card__head"><div><h3>Basic information</h3><p>How this application is registered</p></div></div>
        <div className="card__body"><DetailList>
          <DetailRow label="Name">{merchant.name}</DetailRow>
          <DetailRow label="Website"><WebsiteLink value={merchant.website_url} /></DetailRow>
          <DetailRow label="Integration"><span className="chip">{integrationLabel(merchant.integration_type)}</span></DetailRow>
          <DetailRow label="Created">{formatDate(merchant.created_at)}</DetailRow>
          <DetailRow label="Last updated">{formatDate(merchant.updated_at)}</DetailRow>
        </DetailList></div>
      </section>
      <section className="card">
        <div className="card__head"><div><h3>Sandbox settings</h3><p>Access and environment</p></div></div>
        <div className="card__body">
          <DetailList>
            <DetailRow label="Environment"><span className="chip chip--warn">Sandbox</span></DetailRow>
            <DetailRow label="Status"><StatusBadge status={merchant.status} /></DetailRow>
          </DetailList>
          <p className="dialog__copy">Disabling this merchant blocks its keys from authenticating while preserving credentials and history.</p>
          <button className="btn btn--outline" type="button" onClick={() => setTab('credentials')}>Manage API credentials <Icon name="arrowRight" /></button>
        </div>
      </section>
    </div>}
  </>
}

function MerchantFormModal({ target, onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm)
  const [initial, setInitial] = useState(emptyForm)
  const [openTarget, setOpenTarget] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const editing = Boolean(target?.merchant)

  // Fill the form each time the dialog is opened for something new.
  if (target !== openTarget) {
    setOpenTarget(target)
    if (target) {
      const { merchant } = target
      const values = merchant ? { name: merchant.name, website_url: merchant.website_url || '', integration_type: merchant.integration_type } : emptyForm
      setForm(values)
      setInitial(values)
      setFieldErrors({})
      setFormError('')
    }
  }

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function save(event) {
    event.preventDefault()
    const name = form.name.trim()
    const websiteUrl = form.website_url.trim()
    const errors = {}
    if (!name) errors.name = ['Enter a merchant name.']
    if (websiteUrl && !safeWebsiteUrl(websiteUrl)) errors.website_url = ['Enter a valid HTTP or HTTPS URL.']
    setFieldErrors(errors)
    setFormError('')
    if (Object.keys(errors).length) return

    setSaving(true)
    try {
      const result = await apiRequest(editing ? `/api/merchants/${target.merchant.merchant_id}` : '/api/merchants', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify({ name, website_url: websiteUrl || null, integration_type: form.integration_type }),
      })
      onSaved(result.merchant, editing)
    } catch (requestError) {
      if (requestError.fields) setFieldErrors(requestError.fields)
      else setFormError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal
    open={Boolean(target)}
    onClose={onClose}
    busy={saving}
    dirty={Object.keys(form).some((key) => form[key] !== initial[key])}
    error={formError}
    title={editing ? 'Edit merchant' : 'Create merchant'}
    description={editing ? 'Update this sandbox integration.' : 'Register a new application for testing.'}
    actions={(close) => <><button className="btn btn--outline" type="button" onClick={close} disabled={saving}>Cancel</button><SubmitButton form="merchant-form" busy={saving} busyLabel="Saving…">{editing ? 'Save changes' : 'Create merchant'}</SubmitButton></>}
  >
    <form id="merchant-form" className="form-grid" onSubmit={save} noValidate>
      <Field label="Merchant name" wide error={fieldErrors.name?.[0]}><input data-autofocus name="name" value={form.name} onChange={(event) => update('name', event.target.value)} maxLength="150" placeholder="e.g. Hotel Booking System" aria-invalid={Boolean(fieldErrors.name)} /></Field>
      <Field label="Website or app URL" optional error={fieldErrors.website_url?.[0]}><input name="website_url" type="url" value={form.website_url} onChange={(event) => update('website_url', event.target.value)} maxLength="255" placeholder="https://example.com" aria-invalid={Boolean(fieldErrors.website_url)} /></Field>
      <Field group label="Integration type" error={fieldErrors.integration_type?.[0]}><Select label="Integration type" value={form.integration_type} options={integrationTypes} onChange={(value) => update('integration_type', value)} invalid={Boolean(fieldErrors.integration_type)} /></Field>
      <p className="form-note">Runs in the sandbox. All transactions are simulated.</p>
    </form>
  </Modal>
}

function StatusModal({ merchant, onClose, onChanged }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const disabling = merchant?.status === 'active'

  async function confirm() {
    setSaving(true)
    setError('')
    try {
      const result = await apiRequest(`/api/merchants/${merchant.merchant_id}`, { method: 'PATCH', body: JSON.stringify({ status: disabling ? 'disabled' : 'active' }) })
      onChanged(result.merchant)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal
    className="dialog--small"
    open={Boolean(merchant)}
    onClose={() => { setError(''); onClose() }}
    busy={saving}
    error={error}
    title={disabling ? 'Disable merchant?' : 'Re-enable merchant?'}
    description={merchant?.name}
    actions={(close) => <><button className="btn btn--outline" type="button" data-autofocus onClick={close} disabled={saving}>Cancel</button><SubmitButton type="button" className={disabling ? 'btn--danger' : 'btn--primary'} busy={saving} busyLabel="Updating…" onClick={confirm}>{disabling ? 'Disable merchant' : 'Re-enable merchant'}</SubmitButton></>}
  >
    <p className="dialog__copy">{disabling ? 'It will no longer be able to authenticate sandbox API requests. Existing keys and history are preserved.' : 'Keys that are still active and not expired will be able to authenticate again.'}</p>
  </Modal>
}

function WebsiteLink({ value }) {
  const href = safeWebsiteUrl(value)
  if (!href) return <span className="cell-sub">No website</span>
  return <a className="cell-sub" href={href} target="_blank" rel="noopener noreferrer" title={value}>{value}</a>
}

function safeWebsiteUrl(value) {
  if (!value) return null
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}
