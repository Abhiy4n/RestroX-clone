// Toast store. toast({ type, title, text }) shows one; types: "success", "delete", "error".
const MAX_VISIBLE = 3
const EXIT_MS = 260

let toasts = []
let nextId = 0
const listeners = new Set()

function setToasts(next) {
  toasts = next
  listeners.forEach((listener) => listener())
}

export function toast({ type = 'success', title, text = '' }) {
  nextId += 1
  setToasts([...toasts, { id: nextId, type, title, text, leaving: false }])
  toasts.filter((item) => !item.leaving).slice(0, -MAX_VISIBLE).forEach((item) => dismissToast(item.id))
}

export function dismissToast(id) {
  if (!toasts.some((item) => item.id === id && !item.leaving)) return
  setToasts(toasts.map((item) => (item.id === id ? { ...item, leaving: true } : item)))
  window.setTimeout(() => setToasts(toasts.filter((item) => item.id !== id)), EXIT_MS)
}

export function subscribeToToasts(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getToasts() {
  return toasts
}
