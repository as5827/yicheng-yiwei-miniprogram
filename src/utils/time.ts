/**
 * 时间展示。
 *
 * 会话列表按微信的三段式：今天只看时分、昨天写「昨天」、更早看月日；
 * 气泡下方只要时分，两处规则不同，所以分开写在工具里，页面不各写一份。
 */

const pad = (n: number) => String(n).padStart(2, '0')

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/** 会话列表右上角的时间 */
export function chatListTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  if (sameDay(d, now)) return `${pad(d.getHours())}:${pad(d.getMinutes())}`
  if (sameDay(d, new Date(now.getTime() - 86400000))) return '昨天'
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 消息气泡下方的时间 */
export function clockTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
