import { useEffect, useState } from 'react'
import { apiRequest } from '../../auth/api.js'

const DEBOUNCE_MS = 180

// Loads a paginated endpoint. `filters` is a plain object; empty values are left out of the query.
// Requests wait briefly so typing does not send a request per key.
export function useList(endpoint, filters, page) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const query = new URLSearchParams({ page: String(page) })
  for (const [key, value] of Object.entries(filters)) if (value.trim()) query.set(key, value.trim())
  const url = `${endpoint}?${query}`

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        setData(await apiRequest(url, { signal: controller.signal }))
      } catch (requestError) {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [url, reload])

  return { data, loading, error, refresh: () => setReload((value) => value + 1) }
}
