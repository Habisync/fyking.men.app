export function isWithinSchedule(schedule: any[], now = new Date()) {
  if (!Array.isArray(schedule)) return false
  const dow = now.getDay()
  const hh = now.getHours(); const mm = now.getMinutes()
  const nowMin = hh*60+mm
  return schedule.some((s:any)=> s.dow?.includes(dow) && toMin(s.start) <= nowMin && nowMin <= toMin(s.end))
}
function toMin(hhmm:string){ const [h,m]=hhmm.split(':').map(Number); return h*60+(m||0) }
