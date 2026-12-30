import { useCallback, useEffect, useRef, useState } from 'react'
import { apiRequest } from '../auth/api.js'
import Menu from '../ui/Menu.jsx'
import Spinner from '../ui/Spinner.jsx'
import Toasts from '../ui/Toasts.jsx'
import { EmptyState } from '../ui/components.jsx'
import CommandPalette from './CommandPalette.jsx'
import Icon from './Icon.jsx'
import Overview from './Overview.jsx'
import { TransactionsPage, WalletPage } from './WalletPages.jsx'
import ApiKeysPage from './integration/ApiKeysPage.jsx'
import MerchantsPage from './integration/MerchantsPage.jsx'
import PaymentSessionsPage from './integration/PaymentSessionsPage.jsx'
import CheckoutPreviewPage from './mockups/CheckoutPreviewPage.jsx'
import { currentItem, navigation, navigationItems } from './navigation.js'
import './dashboard.css'

const upcoming = {
  webhooks: 'Signed payment events will be delivered to your merchants from here.',
  refunds: 'Simulated payment reversals will be issued and tracked from here.',
  'test-cards': 'Cards that simulate each payment outcome will be listed here.',
}

const mobileQuery = window.matchMedia('(max-width: 900px)')
const shortcutLabel = /Mac|iPhone|iPad/.test(window.navigator.userAgent) ? '⌘K' : 'Ctrl K'

export default function Dashboard({ user, theme, onToggleTheme, onLogout, isLoggingOut }) {
  const [page, setPage] = useState(currentItem)
  // Bumped to remount a page, so "New merchant" also works while already on that page.
  const [visit, setVisit] = useState({ count: 0, create: false })
  const [isMobile, setIsMobile] = useState(mobileQuery.matches)
  const [navOpen, setNavOpen] = useState(false)
  // Tables need the width, so they open on the icon rail until the user picks a sidebar size.
  const [collapsedChoice, setCollapsedChoice] = useState(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const walletData = useWalletData()
  const heading = useRef(null)
  const main = useRef(null)
  const collapsed = !isMobile && (collapsedChoice ?? Boolean(page.wide))

  useEffect(() => {
    if (!navigationItems.some((item) => item.path === window.location.pathname)) window.history.replaceState({}, '', navigationItems[0].path)

    function handleShortcut(event) {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      const commandK = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'
      if (commandK || (event.key === '/' && !typing)) {
        event.preventDefault()
        if (!document.querySelector('dialog[open]')) setPaletteOpen(true)
      } else if (event.key === 'Escape') setNavOpen(false)
    }
    function handleHistory() {
      setPage(currentItem())
      setNavOpen(false)
      setPaletteOpen(false)
    }
    function handleBreakpoint(event) {
      setIsMobile(event.matches)
      setNavOpen(false)
    }

    document.addEventListener('keydown', handleShortcut)
    window.addEventListener('popstate', handleHistory)
    mobileQuery.addEventListener('change', handleBreakpoint)
    return () => {
      document.removeEventListener('keydown', handleShortcut)
      window.removeEventListener('popstate', handleHistory)
      mobileQuery.removeEventListener('change', handleBreakpoint)
    }
  }, [])

  useEffect(() => { document.title = `${page.label} · Restro Sandbox` }, [page])

  function goTo(id, create = false) {
    const item = navigationItems.find((navigationItem) => navigationItem.id === id)
    if (window.location.pathname !== item.path) window.history.pushState({}, '', item.path)
    setPage(item)
    setVisit(({ count }) => ({ count: count + 1, create }))
    setNavOpen(false)
    setPaletteOpen(false)
    main.current?.scrollTo(0, 0)
    if (!create) requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }

  const themeLabel = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  const commands = [
    ...navigationItems.map((item) => ({ id: item.id, label: item.label, icon: item.id, group: 'Pages', run: () => goTo(item.id) })),
    { id: 'create-merchant', label: 'Create merchant', icon: 'plus', group: 'Actions', run: () => goTo('merchants', true) },
    { id: 'theme', label: themeLabel, icon: theme === 'dark' ? 'sun' : 'moon', group: 'Actions', run: () => { onToggleTheme(); setPaletteOpen(false) } },
  ]

  return <div className={`shell${collapsed ? ' is-collapsed' : ''}${navOpen ? ' is-nav-open' : ''}`}>
    <aside className="sidebar" aria-label="Workspace" inert={isMobile && !navOpen}>
      <div className="sidebar__brand">
        <span className="sidebar__name"><span className="brand-mark" aria-hidden="true">R</span>Restro Gateway</span>
        {isMobile
          ? <button className="icon-btn" type="button" aria-label="Close navigation" onClick={() => setNavOpen(false)}><Icon name="x" /></button>
          : <button className="icon-btn" type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={() => setCollapsedChoice(!collapsed)}><Icon name="panel" /></button>}
      </div>

      <button className="search-pill" type="button" aria-label="Search" onClick={() => setPaletteOpen(true)}>
        <Icon name="search" /><span className="search-pill__label">Search</span><kbd>{shortcutLabel}</kbd>
      </button>

      <div className="sidebar__scroll">
        {navigation.map((group) => <nav className="sidebar__nav" aria-label={group.label} key={group.label}>
          <p className="sidebar__label">{group.label}</p>
          {group.items.map((item) => <a
            key={item.id}
            href={item.path}
            className={`nav-item${page.id === item.id ? ' is-active' : ''}`}
            aria-current={page.id === item.id ? 'page' : undefined}
            aria-label={item.label}
            title={collapsed ? item.label : undefined}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return
              event.preventDefault()
              goTo(item.id)
            }}
          ><Icon name={item.id} /><span className="nav-item__label">{item.label}</span></a>)}
        </nav>)}
      </div>

      <div className="profile">
        <Menu className="menu-pop--shell" matchWidth triggerProps={{ className: 'profile__btn', 'aria-label': `Account menu for ${user.name}` }} trigger={<>
          <span className="avatar" aria-hidden="true">{user.name?.charAt(0)}</span>
          <span className="profile__copy"><strong>{user.name}</strong><span>{user.email}</span></span>
          <Icon name="chevron" className="profile__chevron" />
        </>}>
          {(close) => <>
            <a href="/auth/google/link"><Icon name="link" /> Connect Google</a>
            <button type="button" onClick={() => { close(); onToggleTheme() }}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /> {themeLabel}</button>
            <button type="button" disabled={isLoggingOut} onClick={onLogout}>{isLoggingOut ? <Spinner label="Working" /> : <Icon name="logout" />} {isLoggingOut ? 'Signing out…' : 'Sign out'}</button>
          </>}
        </Menu>
      </div>
    </aside>
    <button className="shell__overlay" type="button" aria-label="Close navigation" tabIndex="-1" onClick={() => setNavOpen(false)} />

    <div className="panel" inert={isMobile && navOpen}>
      <header className="topbar">
        <button className="icon-btn topbar__menu" type="button" aria-label="Open navigation" aria-expanded={navOpen} onClick={() => setNavOpen(true)}><Icon name="menu" /></button>
        <h1 ref={heading} tabIndex="-1">{page.label}</h1>
        <span className="chip chip--warn topbar__mode">Test mode</span>
        <button className="icon-btn icon-btn--card" type="button" aria-label={themeLabel} title={themeLabel} onClick={onToggleTheme}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
        <button className="btn btn--primary" type="button" onClick={() => goTo('merchants', true)}><Icon name="plus" /> New merchant</button>
        <span className="avatar avatar--sm topbar__avatar" aria-hidden="true">{user.name?.charAt(0)}</span>
      </header>

      <main className="main" ref={main}>
        <div className="view" key={`${page.id}-${visit.count}`}>
          {page.id === 'overview' && <Overview {...walletData} onNavigate={goTo} />}
          {page.id === 'wallet' && <WalletPage {...walletData} onNavigate={goTo} />}
          {page.id === 'transactions' && <TransactionsPage {...walletData} />}
          {page.id === 'merchants' && <MerchantsPage startCreating={visit.create} />}
          {page.id === 'api-keys' && <ApiKeysPage />}
          {page.id === 'payment-sessions' && <PaymentSessionsPage />}
          {page.id === 'checkout-preview' && <CheckoutPreviewPage />}
          {upcoming[page.id] && <EmptyState title={`${page.label} coming next`} description={upcoming[page.id]}>
            <button className="btn btn--primary" type="button" onClick={() => goTo('overview')}>Back to overview</button>
          </EmptyState>}
        </div>
      </main>
    </div>

    <CommandPalette open={paletteOpen} commands={commands} onClose={() => setPaletteOpen(false)} />
    <Toasts />
  </div>
}

function useWalletData() {
  const [wallet, setWallet] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [nextCursor, setNextCursor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [walletResult, transactionResult] = await Promise.all([apiRequest('/api/wallet'), apiRequest('/api/wallet/transactions')])
      setWallet(walletResult.wallet)
      setTransactions(transactionResult.data || [])
      setNextCursor(transactionResult.meta?.next_cursor || null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function loadMore() {
    setLoadingMore(true)
    setError('')
    try {
      const result = await apiRequest(`/api/wallet/transactions?cursor=${encodeURIComponent(nextCursor)}`)
      setTransactions((current) => [...current, ...(result.data || [])])
      setNextCursor(result.meta?.next_cursor || null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoadingMore(false)
    }
  }

  return { wallet, transactions, loading, error, hasMore: Boolean(nextCursor), loadingMore, onLoadMore: loadMore, onRetry: load }
}
