/**
 * 轻提示。
 *
 * 小程序自带 uni.showToast 已经够用，没必要自己画一个浮层，
 * 这里统一包一层，方便以后换成自绘样式（只改这一个文件）。
 */

const DURATION = 2000

export function toast(title: string) {
  uni.showToast({ title, icon: 'none', duration: DURATION })
}

export function toastSuccess(title: string) {
  uni.showToast({ title, icon: 'success', duration: DURATION })
}

/** 把接口错误转成一句人话 */
export function toastError(err: unknown, fallback = '操作失败了，稍后再试') {
  const message = err instanceof Error ? err.message : fallback
  uni.showToast({ title: message || fallback, icon: 'none', duration: DURATION })
}
