import { useState } from 'react'
import { toast } from '../../ui/toast.js'
import Icon from '../Icon.jsx'
import './checkout-preview.css'

const methods = [
  { id: 'direct', label: 'Direct payment', description: 'Pay from sandbox balance', icon: 'wallet' },
  { id: 'card', label: 'Test card', description: 'Use simulated card details', icon: 'test-cards' },
]

export default function CheckoutPreviewPage() {
  const [method, setMethod] = useState('direct')
  const selected = methods.find((item) => item.id === method)

  return <>
    <header className="list-head">
      <p>What customers will see after a merchant redirects them to Restro. Nothing here creates a payment.</p>
      <span className="chip chip--warn">Preview only</span>
    </header>

    <div className="preview">
      <aside className="card preview__controls" aria-label="Checkout preview controls">
        <h3>Payment method</h3>
        <p>Switch between the proposed checkout methods.</p>
        {methods.map((item) => <button key={item.id} className={`preview__method${method === item.id ? ' is-active' : ''}`} type="button" aria-pressed={method === item.id} onClick={() => setMethod(item.id)}>
          <span className="preview__icon"><Icon name={item.icon} /></span>
          <span><strong>{item.label}</strong><small>{item.description}</small></span>
          <i className={`dot dot--${method === item.id ? 'done' : 'empty'}`} />
        </button>)}
      </aside>

      <section className="card checkout" aria-label={`${selected.label} checkout preview`}>
        <div className="checkout__bar" aria-hidden="true"><i /><i /><i /><span><Icon name="lock" /> checkout.restro.test</span></div>
        <div className="checkout__layout">
          <div className="checkout__main">
            <header className="checkout__brand"><span className="brand-mark" aria-hidden="true">R</span><strong>Restro Pay</strong><span className="chip chip--warn">Test mode</span></header>
            <h2>Complete your payment</h2>
            <p className="checkout__lead">Paying <strong>Hotel Booking</strong>. This is a simulated transaction.</p>

            <div className="segmented" role="group" aria-label="Payment method">
              {methods.map((item) => <button key={item.id} type="button" aria-pressed={method === item.id} className={method === item.id ? 'is-active' : ''} onClick={() => setMethod(item.id)}><Icon name={item.icon} />{item.label}</button>)}
            </div>

            <div className="checkout__method" key={method}>{method === 'direct' ? <DirectPayment /> : <CardPayment />}</div>

            <button className="btn btn--primary checkout__pay" type="button" onClick={() => toast({ title: 'Preview confirmed', text: `${selected.label}. No payment was created.` })}>Pay NPR 1,500.00 <Icon name="arrowRight" /></button>
            <button className="text-link checkout__cancel" type="button" onClick={() => toast({ type: 'error', title: 'Preview cancelled', text: 'The customer would return to the merchant.' })}>Cancel and return to merchant</button>
          </div>

          <aside className="checkout__summary">
            <p className="eyebrow">Order summary</p>
            <div className="checkout__line"><span><strong>Hotel reservation</strong><small>Booking #BOOKING-42</small></span><strong>NPR 1,500.00</strong></div>
            <hr />
            <div className="checkout__line"><span>Subtotal</span><span>NPR 1,500.00</span></div>
            <div className="checkout__line"><span>Sandbox fee</span><span>NPR 0.00</span></div>
            <hr />
            <div className="checkout__line checkout__line--total"><strong>Total due</strong><strong>NPR 1,500.00</strong></div>
            <p className="checkout__safe"><Icon name="lock" /> No real money will be charged.</p>
          </aside>
        </div>
      </section>
    </div>
  </>
}

function DirectPayment() {
  return <>
    <div className="checkout__account"><span className="avatar" aria-hidden="true">D</span><span><strong>Demo Developer</strong><small>demo@example.com</small></span><i className="dot dot--done" /></div>
    <div className="checkout__pair">
      <div className="checkout__tile"><small>Sandbox balance</small><strong>NPR 10,000.00</strong></div>
      <div className="checkout__tile"><small>After payment</small><strong>NPR 8,500.00</strong></div>
    </div>
  </>
}

function CardPayment() {
  return <>
    <MockField label="Test card number" value="4242 4242 4242 4242" />
    <div className="checkout__pair"><MockField label="Expiry" value="12 / 30" /><MockField label="CVC" value="123" /></div>
    <MockField label="Name on card" value="DEMO CUSTOMER" />
  </>
}

function MockField({ label, value }) {
  return <div className="mock-field"><span>{label}</span><div>{value}</div></div>
}
