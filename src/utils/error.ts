/**
 * 业务错误的统一处理。
 *
 * 方案 5.2 要求客户端按码段兜底，而不是拿 message 做字符串匹配。
 * 页面里只需 `handleError(e, '加载失败')`，要不要弹提示由这里判断：
 *   40401 不弹（页面展示空态）、42901 弹提示并告诉页面置灰按钮、其余弹人话。
 */

import { isApiError, messageForCode } from '../services/error'
import { ERR } from '../services/types-extra'
import { toast } from './toast'

export interface ErrorAction {
  code: number
  /** 触发限流，页面把提交按钮置灰几秒 */
  rateLimited: boolean
}

export function handleError(err: unknown, fallback = '操作失败了，稍后再试'): ErrorAction {
  if (!isApiError(err)) {
    toast(err instanceof Error ? err.message : fallback)
    return { code: ERR.INTERNAL, rateLimited: false }
  }

  if (err.code === ERR.NOT_FOUND) {
    // 内容下线是正常分支，交给页面画空态，不打扰
    return { code: err.code, rateLimited: false }
  }

  const base = err.message || messageForCode(err.code, fallback)
  const text = err.traceId ? `${base}（${err.traceId}）` : base
  toast(text)
  return { code: err.code, rateLimited: err.code === ERR.RATE_LIMITED }
}

/** 页面展示错误态用的文案 */
export function errorText(err: unknown, fallback = '加载失败'): string {
  if (isApiError(err)) return err.message || messageForCode(err.code, fallback)
  return err instanceof Error ? err.message : fallback
}
