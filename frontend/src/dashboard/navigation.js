export const navigation = [
  { label: 'Workspace', items: [
    { id: 'overview', label: 'Overview', path: '/dashboard' },
    { id: 'wallet', label: 'Wallet', path: '/dashboard/wallet' },
    { id: 'transactions', label: 'Transactions', path: '/dashboard/transactions', wide: true },
  ] },
  { label: 'Integration', items: [
    { id: 'merchants', label: 'Merchants', path: '/dashboard/merchants', wide: true },
    { id: 'api-keys', label: 'API Keys', path: '/dashboard/api-keys', wide: true },
    { id: 'webhooks', label: 'Webhooks', path: '/dashboard/webhooks' },
  ] },
  { label: 'Payments', items: [
    { id: 'payment-sessions', label: 'Payment Sessions', path: '/dashboard/payment-sessions', wide: true },
    { id: 'refunds', label: 'Refunds', path: '/dashboard/refunds' },
    { id: 'test-cards', label: 'Test Cards', path: '/dashboard/test-cards' },
  ] },
  { label: 'Mockups', items: [
    { id: 'checkout-preview', label: 'Checkout Preview', path: '/dashboard/mockups/checkout', wide: true },
  ] },
]

export const navigationItems = navigation.flatMap((group) => group.items)

export function currentItem() {
  return navigationItems.find((item) => item.path === window.location.pathname) || navigationItems[0]
}
