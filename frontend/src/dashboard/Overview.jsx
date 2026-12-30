import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../auth/api.js'
import { ErrorBanner, Kpi, Pending, StatusBadge } from '../ui/components.jsx'
import Skeleton, { SkeletonChart, SkeletonList } from '../ui/Skeleton.jsx'
import { formatAmount, formatDateTime, formatMoney } from '../ui/format.js'
import ActivityChart, { ActivityLegend } from './ActivityChart.jsx'
import { ActivityItem, TransactionItem } from './ActivityList.jsx'

const LIST_SIZE = 5

export default function Overview({ wallet, transactions, loading, error, onRetry, onNavigate }) {
  const [stats, setStats] = useState(null)
  const [statsError, setStatsError] = useState('')

  const loadStats = useCallback(async () => {
    setStatsError('')
    try {
      const [payments, merchants, apiKeys] = await Promise.all([apiRequest('/api/payments'), apiRequest('/api/merchants'), apiRequest('/api/api-keys')])
      setStats({ payments: payments.summary, recentPayments: payments.payments.slice(0, LIST_SIZE), merchants: merchants.summary, apiKeys: apiKeys.summary })
    } catch (requestError) {
      setStatsError(requestError.message)
    }
  }, [])

  useEffect(() => { loadStats() }, [loadStats])

  const payments = stats?.payments
  const unfinished = payments ? payments.total - payments.succeeded : 0
  const statsPending = !stats && !statsError
  const show = (value) => (stats ? value() : <Pending waiting={statsPending} />)
  const balance = wallet ? formatAmount(wallet.balance, wallet.currency) : <Pending waiting={loading} />

  return <>
    <header className="page-head"><h2>Sandbox overview</h2><p>Your virtual payment workspace: balance, merchants, and the latest activity.</p></header>
    {(error || statsError) && <ErrorBanner message={error || statsError} onRetry={() => { if (error) onRetry(); if (statsError) loadStats() }} />}

    <section className="hero card">
      <div className="hero__copy">
        <p className="eyebrow">Payment sessions</p>
        <div className="chip-row">
          {stats && <>
            <span className="chip">Total {payments.total}</span>
            <span className="chip chip--ok">Succeeded {payments.succeeded}</span>
            <span className="chip chip--warn">Not completed {unfinished}</span>
            <span className="chip chip--info">Active keys {stats.apiKeys.active}</span>
            {stats.merchants.disabled > 0 && <span className="chip chip--alert">Disabled merchants {stats.merchants.disabled}</span>}
          </>}
          {statsPending && [0, 1, 2].map((index) => <Skeleton className="chip chip--loading" key={index} />)}
        </div>
        <h3>{show(() => (payments.total ? `${payments.succeeded} of ${payments.total} sandbox payments succeeded` : 'No sandbox payments yet'))}</h3>
        <p className="meta">{payments?.total === 0 ? 'Create a merchant, issue a key, then send your first payment through the API.' : 'Checkout sessions created by your merchants. No real money moves.'}</p>
        <button className="btn btn--primary" type="button" onClick={() => onNavigate(payments?.total === 0 ? 'merchants' : 'payment-sessions')}>{payments?.total === 0 ? 'Open merchants' : 'Open payments'}</button>
      </div>
      <div className="hero__aside">
        <article><span>Merchants</span><strong>{show(() => stats.merchants.total)}</strong><p>{stats ? `${stats.merchants.active} active` : 'Connected applications'}</p></article>
        <article><span>API keys</span><strong>{show(() => stats.apiKeys.total)}</strong><p>{stats ? `${stats.apiKeys.inactive} revoked or expired` : 'Issued credentials'}</p></article>
        <article><span>Environment</span><strong>Sandbox</strong><p>All transactions are simulated</p></article>
      </div>
    </section>

    <section className="kpi-strip card" aria-label="Key figures">
      <Kpi label="Available balance" value={balance} note="Virtual funds only" />
      <Kpi label="Successful volume" value={show(() => formatMoney(payments.volume_minor))} note="Completed sandbox payments" />
      <Kpi label="Success rate" value={show(() => (payments.total ? `${Math.round((payments.succeeded / payments.total) * 100)}%` : '—'))} note={payments?.total === 0 ? 'No payments to measure' : 'Of all payment sessions'} />
      <Kpi label="Payment sessions" value={show(() => payments.total)} note="Across all merchants" />
    </section>

    <div className="split">
      <ActivityCard title="Recent transactions" description="Latest wallet movements" loading={loading} failed={Boolean(error)} empty="No transactions yet. Wallet activity will appear here." onViewAll={() => onNavigate('transactions')}>
        {transactions.slice(0, LIST_SIZE).map((transaction) => <TransactionItem transaction={transaction} key={transaction.reference} />)}
      </ActivityCard>
      <ActivityCard title="Recent payments" description="Newest checkout sessions" loading={statsPending} failed={Boolean(statsError)} empty="No payments yet. Sessions created through the API appear here." onViewAll={() => onNavigate('payment-sessions')}>
        {stats?.recentPayments.map((payment) => <ActivityItem key={payment.payment_id} title={`${payment.merchant_reference} · ${formatMoney(payment.amount_minor, payment.currency)}`} description={`${payment.merchant_name} · ${formatDateTime(payment.created_at)}`}><StatusBadge status={payment.status} /></ActivityItem>)}
      </ActivityCard>
    </div>

    <section className="card chart-card">
      <div className="card__head"><div><h3>Wallet activity</h3><p>Money in and out per active day, from your {transactions.length || ''} latest transactions</p></div><ActivityLegend /></div>
      {loading ? <SkeletonChart /> : <ActivityChart transactions={transactions} currency={wallet?.currency} />}
    </section>
  </>
}

function ActivityCard({ title, description, loading, failed, empty, onViewAll, children }) {
  return <section className="card">
    <div className="card__head"><div><h3>{title}</h3><p>{description}</p></div><button className="text-link" type="button" onClick={onViewAll}>View all</button></div>
    {loading
      ? <SkeletonList />
      : children?.length
        ? <ul className="activity">{children}</ul>
        : <p className="card__note">{failed ? 'This list could not be loaded.' : empty}</p>}
  </section>
}
