export function distanceBand(meters?: number, mode:'band'|'city'|'country'|'off'='band') {
  if (mode==='off' || meters==null) return '—'
  if (mode==='city') return '• in your area'
  if (mode==='country') return '• in your country'
  if (meters<500) return '• < 0.3 mi'
  if (meters<1600) return '• 0.3–1 mi'
  if (meters<5000) return '• 1–3 mi'
  if (meters<16000) return '• 3–10 mi'
  return '• 10+ mi'
}
