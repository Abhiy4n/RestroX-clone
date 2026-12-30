import { useState } from 'react'
import { apiRequest } from '../../auth/api.js'
import DataTable from '../../ui/DataTable.jsx'
import DateField from '../../ui/DateField.jsx'
import Modal from '../../ui/Modal.jsx'
import Select from '../../ui/Select.jsx'
import { ColumnsMenu, CopyButton, DetailList, DetailRow, EmptyState, ErrorBanner, Field, FilterToken, Kpi, Pager, Pending, SearchField, StatusBadge, SubmitButton, Tabs } from '../../ui/components.jsx'
import { formatDate } from '../../ui/format.js'
import { toast } from '../../ui/toast.js'
import Icon from '../Icon.jsx'
import { useList } from './useList.js'

const emptyKeyForm = { merchant_id: '', name: '', expiration: 'none', custom_expiration: '' }

const expirations = [
  { value: 'none', label: 'No expiration' },
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: 'custom', label: 'Custom date' },
]

const columns = [
  { key: 'name', label: 'Key', locked: true, cell: (row) => <><strong className="cell-main" title={row.name}>{row.name}</strong><code className="cell-sub">{row.key_hint}</code></> },
  { key: 'merchant', label: 'Merchant', cell: (row) => <span className="cell-main cell-main--regular" title={row.merchant_name}>{row.merchant_name}</span> },
  { key: 'status', label: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  { key: 'created', label: 'Created', cell: (row) => <span className="cell-muted">{formatDate(row.created_at)}</span> },
  { key: 'expires', label: 'Expires', cell: (row) => <span className="cell-muted">{formatDate(row.expires_at, 'Never')}</span> },
  { key: 'last_used', label: 'Last used', cell: (row) => <span className="cell-muted">{formatDate(row.last_used_at, 'Never')}</span> },
]

export default function ApiKeysPage() {
  const [search, setSearch] = useState('')
  const [merchantId, setMerchantId] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [hidden, setHidden] = useState([])
  const [generating, setGenerating] = useState(false)
  const { data, loading, error, refresh } = useList('/api/api-keys', { search, merchant_id: merchantId, status }, page)
  const apiKeys = data?.api_keys || []
  const merchants = data?.merchants || []
  const activeMerchants = merchants.filter((merchant) => merchant.status === 'active')
  const filtered = Boolean(search.trim() || merchantId || status)
  const filterBy = (setter) => (value) => { setter(value); setPage(1) }
  const count = (key) => (data ? data.summary[key] : <Pending waiting={loading} />)

  function resetView() {
    setSearch('')
    setMerchantId('')
    setStatus('')
    setPage(1)
  }

  function openGenerate() {
    if (activeMerchants.length) setGenerating(true)
    else toast({ type: 'error', title: 'No active merchant', text: 'Create or re-enable a merchant first.' })
  }

  return <>
    <header className="list-head">
      <p>Credentials that connect your applications to Restro Gateway.</p>
      <div className="list-head__actions"><button className="btn btn--primary" type="button" onClick={openGenerate} disabled={!data}><Icon name="plus" /> Generate key</button></div>
    </header>

    <section className="kpi-strip kpi-strip--three card" aria-label="API key summary">
      <Kpi label="Total keys" value={count('total')} note="Across all merchants" />
      <Kpi label="Active keys" value={count('active')} note="Available for authentication" />
      <Kpi label="Revoked or expired" value={count('inactive')} note="No longer valid" />
    </section>

    <Tabs label="Key status" value={status} onChange={filterBy(setStatus)} options={[{ value: '', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'expired', label: 'Expired' }, { value: 'revoked', label: 'Revoked' }]} />
    <div className="toolbar">
      <SearchField label="Search API keys" value={search} onChange={filterBy(setSearch)} />
      <FilterToken label="Merchant" value={merchantId} options={merchants.map((merchant) => ({ value: merchant.merchant_id, label: merchant.name }))} onChange={filterBy(setMerchantId)} />
      <div className="toolbar__end"><ColumnsMenu columns={columns} hidden={hidden} onChange={setHidden} /></div>
    </div>

    <KeyList apiKeys={apiKeys} meta={data?.meta} columns={columns.filter((column) => !hidden.includes(column.key))} loading={loading} error={error} onPage={setPage} onRefresh={refresh}>
      {filtered
        ? <EmptyState title="No matching API keys" description="No key fits this view. Try another tab, or remove a filter."><button className="btn btn--primary" type="button" onClick={resetView}>Reset view</button></EmptyState>
        : <EmptyState title="No API keys yet" description="Generate a sandbox key so an application can authenticate."><button className="btn btn--primary" type="button" onClick={openGenerate}><Icon name="plus" /> Generate key</button></EmptyState>}
    </KeyList>
    <GenerateKeyFlow open={generating} merchants={activeMerchants} onClose={() => setGenerating(false)} onCreated={refresh} />
  </>
}

export function MerchantCredentials({ merchant }) {
  const [page, setPage] = useState(1)
  const [generating, setGenerating] = useState(false)
  const { data, loading, error, refresh } = useList(`/api/merchants/${merchant.merchant_id}/api-keys`, {}, page)
  const disabled = merchant.status !== 'active'

  return <>
    <div className="toolbar">
      <p className="toolbar__note">{disabled ? 'Re-enable this merchant to generate new keys.' : `Keys issued only for ${merchant.name}.`}</p>
      <div className="toolbar__end"><button className="btn btn--primary" type="button" onClick={() => setGenerating(true)} disabled={disabled}><Icon name="plus" /> Generate key</button></div>
    </div>
    <KeyList apiKeys={data?.api_keys || []} meta={data?.meta} columns={columns.filter((column) => column.key !== 'merchant')} loading={loading} error={error} onPage={setPage} onRefresh={refresh}>
      <EmptyState title="No API keys yet" description={`Generate a sandbox key so ${merchant.name} can authenticate.`} />
    </KeyList>
    <GenerateKeyFlow open={generating} merchants={[merchant]} onClose={() => setGenerating(false)} onCreated={refresh} />
  </>
}

function KeyList({ apiKeys, meta, columns: shownColumns, loading, error, onPage, onRefresh, children }) {
  const [revokeTarget, setRevokeTarget] = useState(null)

  return <>
    {error && <ErrorBanner message={error} onRetry={onRefresh} />}
    {(loading || apiKeys.length > 0) && <>
      <DataTable label="API keys" columns={shownColumns} rows={apiKeys} rowKey="id" rowName={(row) => row.name} loading={loading} actions={(row) => [{ label: row.status === 'revoked' ? 'Already revoked' : 'Revoke', danger: row.status !== 'revoked', disabled: row.status === 'revoked', onSelect: () => setRevokeTarget(row) }]} />
      <Pager meta={meta} onPage={onPage} />
    </>}
    {!loading && !error && !apiKeys.length && children}
    <RevokeModal apiKey={revokeTarget} onClose={() => setRevokeTarget(null)} onRevoked={onRefresh} />
  </>
}

// `merchantCreated` words the dialog as the step after creating that merchant.
export function GenerateKeyFlow({ open, merchants, merchantCreated = false, onClose, onCreated }) {
  const [form, setForm] = useState(emptyKeyForm)
  const [wasOpen, setWasOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [secret, setSecret] = useState(null)
  const [secretSaved, setSecretSaved] = useState(false)
  const [copyError, setCopyError] = useState('')
  const custom = form.expiration === 'custom'

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm({ ...emptyKeyForm, merchant_id: merchants[0].merchant_id })
      setFieldErrors({})
      setFormError('')
    }
  }

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined, expires_at: undefined }))
  }

  async function generate(event) {
    event.preventDefault()
    const name = form.name.trim()
    const errors = {}
    if (!name) errors.name = ['Enter a key name.']

    let expiresAt = null
    if (custom) {
      const date = new Date(`${form.custom_expiration}T23:59:59`)
      if (Number.isNaN(date.getTime()) || date <= new Date()) errors.expires_at = ['Choose a future expiration date.']
      else expiresAt = date.toISOString()
    } else if (form.expiration !== 'none') {
      expiresAt = new Date(Date.now() + Number(form.expiration) * 86400000).toISOString()
    }
    setFieldErrors(errors)
    setFormError('')
    if (Object.keys(errors).length) return

    setSaving(true)
    try {
      const result = await apiRequest('/api/api-keys', { method: 'POST', body: JSON.stringify({ merchant_id: form.merchant_id, name, expires_at: expiresAt }) })
      setSecretSaved(false)
      setCopyError('')
      setSecret({ value: result.secret, name: result.api_key.name, merchantName: result.api_key.merchant_name })
      onClose()
      onCreated()
    } catch (requestError) {
      if (requestError.fields) setFieldErrors(requestError.fields)
      else setFormError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return <>
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      dirty={Boolean(form.name.trim()) || form.expiration !== 'none'}
      error={formError}
      title={merchantCreated ? 'Merchant created. Add an API key?' : 'Generate API key'}
      description={merchantCreated ? `${merchants[0]?.name} needs a secret key to connect. You can also do this later.` : 'Create a secret sandbox credential for one merchant.'}
      actions={(close) => <><button className="btn btn--outline" type="button" onClick={close} disabled={saving}>{merchantCreated ? 'Not now' : 'Cancel'}</button><SubmitButton form="generate-key-form" busy={saving} busyLabel="Generating…">Generate key</SubmitButton></>}
    >
      <form id="generate-key-form" className="form-grid" onSubmit={generate} noValidate>
        <Field label="Key name" wide hint="Name where this key will be used." error={fieldErrors.name?.[0]}><input data-autofocus name="name" value={form.name} onChange={(event) => update('name', event.target.value)} maxLength="100" placeholder="e.g. HMS Development" aria-invalid={Boolean(fieldErrors.name)} /></Field>
        <Field group label="Merchant" error={fieldErrors.merchant_id?.[0]}><Select label="Merchant" value={form.merchant_id} options={merchants.map((merchant) => ({ value: merchant.merchant_id, label: merchant.name }))} onChange={(value) => update('merchant_id', value)} disabled={merchants.length === 1} invalid={Boolean(fieldErrors.merchant_id)} /></Field>
        <Field group label="Expiration" error={custom ? undefined : fieldErrors.expires_at?.[0]}><Select label="Expiration" value={form.expiration} options={expirations} onChange={(value) => update('expiration', value)} /></Field>
        {custom && <Field group label="Expires on" wide error={fieldErrors.expires_at?.[0]}><DateField label="Expires on" notBeforeToday value={form.custom_expiration} onChange={(value) => update('custom_expiration', value)} invalid={Boolean(fieldErrors.expires_at)} /></Field>}
        <p className="form-note">The secret is shown only once, in the next step.</p>
      </form>
    </Modal>

    <Modal
      open={Boolean(secret)}
      onClose={() => {}}
      lockDismiss
      error={copyError}
      title="API key created"
      description="Copy the secret now. It will not be shown again."
      actions={() => <button className="btn btn--primary" type="button" disabled={!secretSaved} onClick={() => { setSecret(null); toast({ title: 'API key created', text: secret.name }) }}>Done</button>}
    >
      <DetailList>
        <DetailRow label="Merchant">{secret?.merchantName}</DetailRow>
        <DetailRow label="Key name">{secret?.name}</DetailRow>
      </DetailList>
      <div className="secret-value"><code>{secret?.value}</code>{secret && <CopyButton value={secret.value} label="Copy secret key" onError={setCopyError} />}</div>
      <label className="secret-check"><input type="checkbox" checked={secretSaved} onChange={(event) => setSecretSaved(event.target.checked)} /> I have securely saved this key</label>
    </Modal>
  </>
}

function RevokeModal({ apiKey, onClose, onRevoked }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function revoke() {
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/api/api-keys/${apiKey.id}/revoke`, { method: 'POST' })
      onClose()
      onRevoked()
      toast({ type: 'delete', title: 'API key revoked', text: apiKey.name })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return <Modal
    className="dialog--small"
    open={Boolean(apiKey)}
    onClose={() => { setError(''); onClose() }}
    busy={saving}
    error={error}
    title="Revoke API key?"
    description={apiKey ? `${apiKey.name} · ${apiKey.merchant_name}` : ''}
    actions={(close) => <><button className="btn btn--outline" type="button" data-autofocus onClick={close} disabled={saving}>Cancel</button><SubmitButton type="button" className="btn--danger" busy={saving} busyLabel="Revoking…" onClick={revoke}>Revoke key</SubmitButton></>}
  >
    <p className="dialog__copy">API requests using this key stop working immediately. This cannot be undone; generate a replacement if access is needed again.</p>
  </Modal>
}
