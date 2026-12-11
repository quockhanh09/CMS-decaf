// Thin fetch wrapper that talks to the shared BE-decaf Express API.
// The CMS and the public site both read/write through this same backend,
// so edits made here show up on the public site right away.

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4790'

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Yêu cầu ${path} thất bại (${res.status}).`)
  }
  if (res.status === 204) return null
  return res.json()
}

export const fetchSiteSettings = () => request('/api/site-settings')
export const updateSiteSettings = (payload) =>
  request('/api/site-settings', { method: 'PUT', body: JSON.stringify(payload) })

export const fetchQuickLinks = () => request('/api/quick-links')
export const createQuickLink = (payload) =>
  request('/api/quick-links', { method: 'POST', body: JSON.stringify(payload) })
export const updateQuickLink = (id, payload) =>
  request(`/api/quick-links/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
export const deleteQuickLink = (id) => request(`/api/quick-links/${id}`, { method: 'DELETE' })
export const resetQuickLinks = () => request('/api/quick-links/reset', { method: 'POST' })

export const fetchLaws = () => request('/api/laws')
export const createLaw = (payload) => request('/api/laws', { method: 'POST', body: JSON.stringify(payload) })
export const updateLaw = (id, payload) =>
  request(`/api/laws/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
export const deleteLaw = (id) => request(`/api/laws/${id}`, { method: 'DELETE' })

export { API_BASE }
