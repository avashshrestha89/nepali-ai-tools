// Test page only: which Google voices exist for Nepali? 404 on the live site.
import fetch from 'node-fetch'

export default async function handler(req, res) {
  if (process.env.VERCEL_ENV === 'production') return res.status(404).json({ error: 'Not found' })
  const q = new URLSearchParams({ page_size: '200', type: 'prebuilt' })
  for (const c of ['ne', 'ne-NP', 'ne-IN', 'npi', 'npi-NP']) q.append('language_code', c)
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/voices?${q}`, {
      headers: { 'x-goog-api-key': process.env.SWORAIAPIKEY || '' },
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) {
      console.error('gemini voices error:', r.status, String(d?.error?.message || '').slice(0, 300))
      return res.status(502).json({ error: 'voices unavailable' })
    }
    const voices = (d.voices || []).map(v => ({
      id: v.id, name: v.display_name || v.displayName || v.id, lang: v.language_code || v.languageCode || '', gender: v.gender || '',
    }))
    return res.status(200).json({ voices })
  } catch (e) {
    console.error('gemini voices error:', e.message)
    return res.status(502).json({ error: 'voices unavailable' })
  }
}
