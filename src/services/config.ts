/**
 * 数据开关与网关地址。
 *
 * 技术方案 5.2 的约定：前端只认这一处开关。
 * USE_MOCK = true  走 services/mock.ts 的本地数据，不连后端；
 * USE_MOCK = false 走 services/http.ts，请求 BASE_URL 下的真实接口。
 */

export const USE_MOCK = true

/** TODO: 换成真实网关，例如 https://api.your-domain.com/api/v1 */
export const BASE_URL = 'https://api.example.com/api/v1'
