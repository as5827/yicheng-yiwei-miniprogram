/**
 * 定位适配。
 *
 * 技术方案 4.4 的要求：拒绝授权、超时、不可用都要返回可判定的状态，不抛异常。
 * 页面拿 status 决定怎么引导，而不是 try/catch 猜错误文案。
 *
 * 坐标系：小程序端返回 GCJ-02，H5 的 Geolocation 只有 WGS-84，
 * 这里如实带出去，由后端在逆地理编码前转换，前端不做坐标计算。
 */

export type LocationStatus = 'ok' | 'denied' | 'timeout' | 'unavailable'

export interface LocationResult {
  status: LocationStatus
  latitude?: number
  longitude?: number
  coordType: 'gcj02' | 'wgs84'
}

/** H5 的 Geolocation 只有 WGS-84，小程序端统一 GCJ-02 */
const COORD_TYPE: LocationResult['coordType'] = (() => {
  let h5: LocationResult['coordType'] | '' = ''
  // #ifdef H5
  h5 = 'wgs84'
  // #endif
  return h5 || 'gcj02'
})()

const TIMEOUT = 8000

function classify(errMsg: string): LocationStatus {
  const msg = errMsg.toLowerCase()
  if (msg.includes('deny') || msg.includes('auth') || msg.includes('permission')) return 'denied'
  if (msg.includes('timeout')) return 'timeout'
  return 'unavailable'
}

export function getCurrentLocation(): Promise<LocationResult> {
  return new Promise((resolve) => {
    let settled = false
    const finish = (result: LocationResult) => {
      if (settled) return
      settled = true
      resolve(result)
    }

    // 系统授权弹窗挂着不动时 uni 不回调，自己兜一个超时
    const timer = setTimeout(() => finish({ status: 'timeout', coordType: COORD_TYPE }), TIMEOUT + 2000)

    uni.getLocation({
      type: COORD_TYPE,
      timeout: TIMEOUT,
      success: (res) => {
        clearTimeout(timer)
        finish({ status: 'ok', latitude: res.latitude, longitude: res.longitude, coordType: COORD_TYPE })
      },
      fail: (err) => {
        clearTimeout(timer)
        finish({ status: classify(err?.errMsg ?? ''), coordType: COORD_TYPE })
      }
    })
  })
}

/** 定位被拒后引导用户去系统设置里打开（H5 上无对应能力，静默跳过） */
export function openLocationSettings() {
  // #ifndef H5
  uni.openSetting({
    success: () => {
      // 用户在设置页改完回来会重新触发 onShow，不用在这里回调
    },
    fail: () => {
      // 部分端不支持 openSetting，忽略
    }
  })
  // #endif
}
