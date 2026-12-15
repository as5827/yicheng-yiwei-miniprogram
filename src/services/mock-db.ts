/**
 * 演示数据的跨身份读写。
 *
 * platform/storage 的 storage.get/set 按「当前身份」分区，只能读到自己那份；
 * 但「A 发申请、B 收到」这种要写进对方分区，所以演示数据改用设备级键 + 显式 userId：
 *   demo:v2:<域>:<userId>
 * 域里带 roomId 时自然拼成 demo:v2:messages:<roomId>:<userId>，格式仍可读。
 *
 * 前缀带 v2：种子账号从 3 个扩到 6 个，旧键必须失效，否则会读到 id 对不上的老数据。
 */

import { storage } from '../platform/storage'

const PREFIX = 'demo:v2'

export function readOf<T>(domain: string, userId: string, fallback: T): T {
  return storage.deviceGet<T>(`${PREFIX}:${domain}:${userId}`, fallback)
}

export function writeOf<T>(domain: string, userId: string, value: T) {
  storage.deviceSet(`${PREFIX}:${domain}:${userId}`, value)
}

/** 房间元信息、消息这类所有成员看到同一份的数据，不分身份 */
export function readShared<T>(key: string, fallback: T): T {
  return storage.deviceGet<T>(`${PREFIX}:${key}`, fallback)
}

export function writeShared<T>(key: string, value: T) {
  storage.deviceSet(`${PREFIX}:${key}`, value)
}
