/**
 * 好友 mock。
 *
 * 好友按身份分区存（demo:friends:<userId>），申请放在一张总表里（demo:requests），
 * 双方各取自己那一侧——真实后端也是这样，同一行申请两个人看到的状态必须一致。
 *
 * 只支持按香友编号精确查找，没有模糊匹配、没有推荐。
 */

import { findDemoUser, findDemoUserBySerial } from './demo-users'
import { SEED_FRIENDS, SEED_REQUESTS } from './demo-friends'
import { readOf, writeOf, readShared, writeShared } from './mock-db'
import { getActiveUser } from './mock-session'
import type { Friend, FriendRequest } from './types'

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const me = () => getActiveUser()

/** 编号统一成 YC-100001：前缀可省，大小写与分隔符都容错 */
function normalizeSerial(raw: string): string {
  const compact = raw.replace(/[^0-9a-zA-Z]/g, '').toUpperCase()
  const digits = compact.replace(/^YC/, '')
  return /^\d{6}$/.test(digits) ? `YC-${digits}` : ''
}

function ensureSeed() {
  // 标记带版本：种子从 3 账号扩到 6 账号后必须重播一次，
  // 否则开发工具里旧的「已播种」标记会让好友列表一直停在旧数据上
  if (readShared<boolean>('seed:friend:v2', false)) return
  Object.keys(SEED_FRIENDS).forEach((userId) => writeOf('friends', userId, SEED_FRIENDS[userId]))
  writeShared('requests', [...SEED_REQUESTS])
  writeShared('seed:friend:v2', true)
}

const loadFriends = (userId: string) => {
  ensureSeed()
  return readOf<Friend[]>('friends', userId, [])
}

const saveFriends = (userId: string, rows: Friend[]) => writeOf('friends', userId, rows)

const loadRequests = () => {
  ensureSeed()
  return readShared<FriendRequest[]>('requests', [])
}

const saveRequests = (rows: FriendRequest[]) => writeShared('requests', rows)

function toFriend(userId: string, addedAt = new Date().toISOString()): Friend | null {
  const user = findDemoUser(userId)
  if (!user) return null
  return {
    id: user.id,
    name: user.nickname,
    serial: user.serial,
    cityName: user.cityName,
    seal: user.seal,
    addedAt
  }
}

function linkFriends(a: string, b: string) {
  const listA = loadFriends(a)
  if (!listA.some((f) => f.id === b)) {
    const friendB = toFriend(b)
    if (friendB) saveFriends(a, [...listA, friendB])
  }
  const listB = loadFriends(b)
  if (!listB.some((f) => f.id === a)) {
    const friendA = toFriend(a)
    if (friendA) saveFriends(b, [...listB, friendA])
  }
}

export async function searchBySerial(serial: string): Promise<Friend | null> {
  await sleep(260)
  ensureSeed()
  const self = me()
  const user = findDemoUserBySerial(normalizeSerial(serial))
  if (!user || user.id === self.id) return null
  return toFriend(user.id)
}

export async function listFriends(): Promise<Friend[]> {
  await sleep(150)
  return loadFriends(me().id).sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1))
}

/**
 * 申请与好友状态对齐：
 * 双方已经是好友时，未处理的申请不可能是「等待中」，一律记为已通过。
 * 种子数据与本地历史操作都可能留下这种不一致，读的时候顺手修掉。
 */
function settleAccepted(pool: FriendRequest[]): FriendRequest[] {
  let changed = false
  const next = pool.map((item) => {
    if (item.status !== 'pending') return item
    if (!loadFriends(item.fromId).some((f) => f.id === item.toId)) return item
    changed = true
    return { ...item, status: 'accepted' as const, handledAt: new Date().toISOString() }
  })
  if (changed) saveRequests(next)
  return next
}

export async function listRequests(): Promise<{ incoming: FriendRequest[]; outgoing: FriendRequest[] }> {
  await sleep(150)
  const self = me().id
  const rows = settleAccepted(loadRequests()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  return {
    incoming: rows.filter((r) => r.toId === self),
    outgoing: rows.filter((r) => r.fromId === self)
  }
}

export async function sendRequest(serial: string, note: string): Promise<FriendRequest> {
  await sleep(320)
  ensureSeed()
  const self = me()
  const target = findDemoUserBySerial(normalizeSerial(serial))
  if (!target) throw new Error('没有找到这位香友')
  if (target.id === self.id) throw new Error('不能加自己为香友')
  if (loadFriends(self.id).some((f) => f.id === target.id)) throw new Error('这位已经是你的香友了')

  const pool = loadRequests()
  if (pool.some((r) => r.status === 'pending' && r.fromId === self.id && r.toId === target.id)) {
    throw new Error('已经发过申请，等对方处理')
  }
  if (pool.some((r) => r.status === 'pending' && r.fromId === target.id && r.toId === self.id)) {
    throw new Error('对方已经向你发过申请，去「收到的」通过')
  }

  const request: FriendRequest = {
    id: `fr_${Date.now().toString(36)}`,
    fromId: self.id,
    fromName: self.nickname,
    fromSerial: self.serial,
    toId: target.id,
    toName: target.nickname,
    toSerial: target.serial,
    note: note.trim(),
    status: 'pending',
    createdAt: new Date().toISOString()
  }
  saveRequests([...pool, request])
  return request
}

export async function handleRequest(id: string, accept: boolean): Promise<FriendRequest> {
  await sleep(280)
  const self = me().id
  const pool = loadRequests()
  const request = pool.find((r) => r.id === id)
  if (!request) throw new Error('这条申请已经不在了')
  if (request.toId !== self) throw new Error('这条申请不是发给你的')
  if (request.status !== 'pending') return request

  request.status = accept ? 'accepted' : 'rejected'
  request.handledAt = new Date().toISOString()
  saveRequests([...pool])
  if (accept) linkFriends(request.fromId, request.toId)
  return request
}

export async function removeFriend(id: string): Promise<{ ok: boolean }> {
  await sleep(200)
  const self = me().id
  saveFriends(self, loadFriends(self).filter((f) => f.id !== id))
  saveFriends(id, loadFriends(id).filter((f) => f.id !== self))
  return { ok: true }
}
