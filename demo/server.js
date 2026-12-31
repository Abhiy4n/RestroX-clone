import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

const { RESTRO_SECRET_KEY, RESTRO_API_URL = 'http://localhost:8000', PORT = '4000' } = process.env
const shopUrl = `http://localhost:${PORT}`

if (!RESTRO_SECRET_KEY) {
  console.error('Set RESTRO_SECRET_KEY in demo/.env. Create a key in the Restro dashboard under API Keys.')
  process.exit(1)
}

const results = {
  succeeded: ['Payment received', 'Restro confirmed the payment. The order can be shipped.'],
  pending: ['Not paid yet', 'The payment is still waiting for the customer.'],
  cancelled: ['Payment cancelled', 'No money was moved.'],
  expired: ['Payment expired', 'No money was moved.'],
  failed: ['Payment failed', 'No money was moved.'],
}

// The secret key is only used here, on the server. It is never sent to the browser.
async function restro(path, options = {}) {
  const response = await fetch(`${RESTRO_API_URL}/api/v1${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${RESTRO_SECRET_KEY}`,
      ...options.headers,
    },
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.message || `Restro answered with status ${response.status}.`)
  return body
}

// Step 1: create the payment. The price is set here, so the browser cannot change it.
function createPayment() {
  const orderId = `ORDER-${Date.now()}`
  return restro('/payments', {
    method: 'POST',
    headers: { 'Idempotency-Key': randomUUID() },
    body: JSON.stringify({
      merchant_reference: orderId,
      amount_minor: 50000, // paisa, so Rs 500.00
      currency: 'NPR',
      description: 'Coffee beans',
      return_url: `${shopUrl}/return`,
    }),
  })
}

async function sendResult(response, status, title, text) {
  const page = await readFile(new URL('result.html', import.meta.url), 'utf8')
  const escape = (value) => value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`)
  response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' })
  response.end(page.replaceAll('{{title}}', () => escape(title)).replace('{{text}}', () => escape(text)))
}

async function handle(request, response) {
  const url = new URL(request.url, shopUrl)
  const route = `${request.method} ${url.pathname}`

  if (route === 'GET /') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    response.end(await readFile(new URL('index.html', import.meta.url)))
  } else if (route === 'GET /style.css') {
    response.writeHead(200, { 'Content-Type': 'text/css' })
    response.end(await readFile(new URL('style.css', import.meta.url)))
  } else if (route === 'POST /pay') {
    // Step 2: send the customer to Restro's checkout.
    const payment = await createPayment()
    response.writeHead(303, { Location: payment.checkout_url })
    response.end()
  } else if (route === 'GET /return') {
    // Step 3: ask Restro for the real status. Coming back to this page proves nothing by itself.
    const payment = await restro(`/payments/${encodeURIComponent(url.searchParams.get('payment_id') || 'missing')}`)
    await sendResult(response, 200, ...results[payment.status])
  } else {
    await sendResult(response, 404, 'Page not found', 'There is nothing here.')
  }
}

createServer((request, response) => {
  handle(request, response).catch((error) => {
    console.error(error)
    const text = error.message === 'fetch failed' ? `Restro is not reachable at ${RESTRO_API_URL}.` : error.message
    return sendResult(response, 502, 'Something went wrong', text)
  })
}).listen(Number(PORT), 'localhost', () => console.log(`Demo shop: ${shopUrl}`))
