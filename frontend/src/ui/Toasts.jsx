import { useSyncExternalStore } from 'react'
import Icon from '../dashboard/Icon.jsx'
import { dismissToast, getToasts, subscribeToToasts } from './toast.js'

const icons = { success: 'check', delete: 'trash', error: 'x' }

export default function Toasts() {
  const toasts = useSyncExternalStore(subscribeToToasts, getToasts)

  return <div className="toasts" role="status">
    {toasts.map(({ id, type, title, text, leaving }) => <div className={`toast toast--${type}${leaving ? ' is-leaving' : ''}`} key={id}>
      <div className="toast__clip"><div className="toast__card">
        <span className="toast__icon"><Icon name={icons[type]} pathLength="1" /></span>
        <div className="toast__copy"><strong>{title}</strong>{text && <p>{text}</p>}</div>
        <button type="button" className="icon-btn toast__close" aria-label="Dismiss notification" onClick={() => dismissToast(id)}><Icon name="x" /></button>
        {/* The timer bar is the clock, so hovering or focusing the toast pauses it in CSS. */}
        <i className="toast__timer" onAnimationEnd={() => dismissToast(id)} />
      </div></div>
    </div>)}
  </div>
}
