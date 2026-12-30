import { formatDateTime, formatMoney, titleCase } from '../ui/format.js'

export function ActivityItem({ title, description, children }) {
  return <li><div><strong>{title}</strong><p>{description}</p></div>{children}</li>
}

export function TransactionItem({ transaction }) {
  return <ActivityItem title={titleCase(transaction.type)} description={formatDateTime(transaction.posted_at)}><SignedAmount transaction={transaction} /></ActivityItem>
}

export function SignedAmount({ transaction }) {
  const credit = transaction.direction === 'credit'
  return <span className={`amount${credit ? ' amount--in' : ''}`}>{credit ? '+' : '−'} {formatMoney(transaction.amount_minor, transaction.currency)}</span>
}
