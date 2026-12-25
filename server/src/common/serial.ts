/**
 * 香友编号与 UID 等对外标识的规则。
 *
 * userSerial 必须与小程序 platform/auth.ts 的实现保持一致，游客首次访问时
 * 前后端算出来的编号才会是同一个。
 */

export function userSerial(userId: string): string {
  let h = 7
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) % 1000000
  return `YC-${String(h).padStart(6, '0')}`
}

/** 编号统一成 YC-100001：前缀可省，大小写与分隔符都容错 */
export function normalizeSerial(raw: string): string {
  const compact = raw.replace(/[^0-9a-zA-Z]/g, '').toUpperCase()
  const digits = compact.replace(/^YC/, '')
  return /^\d{6}$/.test(digits) ? `YC-${digits}` : ''
}

/** 头像兜底印章字：取昵称的第一个 Unicode 字符 */
export function firstChar(text: string, fallback = '香'): string {
  return Array.from(text.trim())[0] ?? fallback
}

/** 牌背 UID 统一成大写 */
export function normalizeUid(uid: string): string {
  return uid.trim().toUpperCase()
}
