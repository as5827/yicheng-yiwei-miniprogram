/**
 * 会话与消息 mock。
 *
 * 一台手机模拟服务端，所以拆成两份存：
 *   demo:room:<roomId>       房间元信息（成员、lastSeq、最后一条），所有成员共用一份
 *   demo:messages:<roomId>   消息，同样共用一份
 *   demo:rooms:<userId>      我加入了哪些房间（退群只动这里和元信息里的成员）
 *   demo:read:<roomId>:<userId>  我读到第几条，按身份各记各的
 *
 * 未读数 = lastSeq - lastReadSeq，用的时候现算，不落累加计数。
 */

import { SEED_ROOMS } from './demo-chat'
import { findDemoUser } from './demo-users'
import { readOf, writeOf, readShared, writeShared } from './mock-db'
import { getActiveUser } from './mock-session'
import type { Friend, Message, Room, RoomType } from './types'

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

interface RoomMeta {
  id: string
  type: RoomType
  /** 群名；单聊留空，展示时按对方昵称算 */
  name: string
  memberIds: string[]
  ownerId: string
  lastSeq: number
  lastMessage: string
  updatedAt: string
}

const me = () => getActiveUser()
const isoAgo = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString()

const readMeta = (roomId: string) => readShared<RoomMeta | null>(`room:${roomId}`, null)
const saveMeta = (meta: RoomMeta) => writeShared(`room:${meta.id}`, meta)

function readRoomIds(userId: string): string[] {
  ensureSeed()
  return readOf<string[]>('rooms', userId, [])
}

const writeRoomIds = (userId: string, ids: string[]) => writeOf('rooms', userId, ids)

const readReadSeq = (roomId: string, userId: string) => readOf<number>(`read:${roomId}`, userId, 0)

/** 已读只往前推，不回退 */
function writeReadSeq(roomId: string, userId: string, seq: number) {
  const current = readReadSeq(roomId, userId)
  writeOf(`read:${roomId}`, userId, Math.max(current, seq))
}

/** 把房间补进每个成员的索引，重复调用无副作用 */
function indexRoom(roomId: string, memberIds: string[]) {
  memberIds.forEach((userId) => {
    const ids = readRoomIds(userId)
    if (!ids.includes(roomId)) writeRoomIds(userId, [...ids, roomId])
  })
}

function ensureSeed() {
  // 标记带版本：种子从 3 账号扩到 6 账号后必须重播一次（房间成员与消息都变了）
  if (readShared<boolean>('seed:chat:v2', false)) return
  // 先置位再写数据：indexRoom 会回调 readRoomIds，不置位会无限递归
  writeShared('seed:chat:v2', true)
  SEED_ROOMS.forEach((seed) => {
    const last = seed.messages[seed.messages.length - 1]
    saveMeta({
      id: seed.id,
      type: seed.type,
      name: seed.name,
      memberIds: [...seed.memberIds],
      ownerId: seed.ownerId,
      lastSeq: last ? last.seq : 0,
      lastMessage: last ? last.text : '',
      updatedAt: last ? isoAgo(last.minutesAgo) : new Date().toISOString()
    })
    writeShared<Message[]>(
      `messages:${seed.id}`,
      seed.messages.map((m) => ({
        id: `m_${seed.id}_${m.seq}`,
        roomId: seed.id,
        seq: m.seq,
        senderId: m.senderId,
        senderName: m.senderName,
        text: m.text,
        createdAt: isoAgo(m.minutesAgo),
        state: 'ok'
      }))
    )
    indexRoom(seed.id, seed.memberIds)
    seed.memberIds.forEach((userId) => {
      writeOf(`read:${seed.id}`, userId, seed.readSeq[userId] ?? 0)
    })
  })
}

function displayName(meta: RoomMeta, userId: string): string {
  if (meta.type === 'group') return meta.name || '群聊'
  const otherId = meta.memberIds.find((id) => id !== userId) ?? ''
  return findDemoUser(otherId)?.nickname ?? '香友'
}

function toRoom(meta: RoomMeta, userId: string): Room {
  return {
    id: meta.id,
    type: meta.type,
    name: displayName(meta, userId),
    memberIds: [...meta.memberIds],
    ownerId: meta.ownerId,
    lastSeq: meta.lastSeq,
    lastMessage: meta.lastMessage,
    updatedAt: meta.updatedAt,
    lastReadSeq: Math.min(readReadSeq(meta.id, userId), meta.lastSeq)
  }
}

export async function listRooms(): Promise<Room[]> {
  await sleep(180)
  const self = me().id
  return readRoomIds(self)
    .map(readMeta)
    .filter((meta): meta is RoomMeta => Boolean(meta))
    .map((meta) => toRoom(meta, self))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
}

export async function getRoom(id: string): Promise<Room | null> {
  await sleep(120)
  const self = me().id
  if (!readRoomIds(self).includes(id)) return null
  const meta = readMeta(id)
  return meta ? toRoom(meta, self) : null
}

export async function listMessages(roomId: string, beforeSeq?: number, size = 30): Promise<Message[]> {
  await sleep(200)
  const rows = readShared<Message[]>(`messages:${roomId}`, [])
  const page = beforeSeq === undefined ? rows : rows.filter((m) => m.seq < beforeSeq)
  return page.slice(-size).sort((a, b) => a.seq - b.seq)
}

export async function sendMessage(roomId: string, text: string): Promise<Message> {
  await sleep(260)
  const self = me()
  const meta = readMeta(roomId)
  if (!meta || !meta.memberIds.includes(self.id)) throw new Error('你已不在这个会话里')

  const seq = meta.lastSeq + 1
  const message: Message = {
    id: `m_${roomId}_${seq}`,
    roomId,
    seq,
    senderId: self.id,
    senderName: self.nickname,
    text,
    createdAt: new Date().toISOString(),
    state: 'ok'
  }
  writeShared<Message[]>(`messages:${roomId}`, [...readShared<Message[]>(`messages:${roomId}`, []), message])
  saveMeta({ ...meta, lastSeq: seq, lastMessage: text, updatedAt: message.createdAt })
  // 自己发的不算未读
  writeReadSeq(roomId, self.id, seq)
  return message
}

export async function markRead(roomId: string, seq: number): Promise<{ ok: boolean }> {
  await sleep(60)
  const self = me().id
  const meta = readMeta(roomId)
  if (!meta) return { ok: false }
  writeReadSeq(roomId, self, Math.min(seq, meta.lastSeq))
  return { ok: true }
}

export async function openSingleRoom(friendId: string): Promise<Room> {
  await sleep(200)
  const self = me()
  if (friendId === self.id) throw new Error('不能和自己聊天')

  // 传参顺序颠倒必须落到同一个 id
  const id = `single_${[self.id, friendId].sort().join('_')}`
  const existed = readMeta(id)
  if (existed) {
    indexRoom(id, existed.memberIds)
    return toRoom(existed, self.id)
  }

  const meta: RoomMeta = {
    id,
    type: 'single',
    name: '',
    memberIds: [self.id, friendId].sort(),
    ownerId: '',
    lastSeq: 0,
    lastMessage: '',
    updatedAt: new Date().toISOString()
  }
  saveMeta(meta)
  indexRoom(id, meta.memberIds)
  return toRoom(meta, self.id)
}

export async function createGroup(name: string, memberIds: string[]): Promise<Room> {
  await sleep(320)
  const self = me()
  const members = Array.from(new Set([self.id, ...memberIds]))
  if (members.length < 2) throw new Error('至少选一位香友')

  const id = `group_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  const fallback = members.map((uid) => findDemoUser(uid)?.nickname ?? '香友').join('、')
  const meta: RoomMeta = {
    id,
    type: 'group',
    name: name.trim() || fallback,
    memberIds: members,
    ownerId: self.id,
    lastSeq: 0,
    lastMessage: '',
    updatedAt: new Date().toISOString()
  }
  saveMeta(meta)
  indexRoom(id, members)
  return toRoom(meta, self.id)
}

export async function inviteToGroup(roomId: string, memberIds: string[]): Promise<Room> {
  await sleep(280)
  const self = me().id
  const meta = readMeta(roomId)
  if (!meta) throw new Error('群聊不存在')
  if (meta.type !== 'group') throw new Error('单聊不能拉人')

  const next: RoomMeta = {
    ...meta,
    memberIds: Array.from(new Set([...meta.memberIds, ...memberIds])),
    updatedAt: new Date().toISOString()
  }
  saveMeta(next)
  indexRoom(roomId, next.memberIds)
  return toRoom(next, self)
}

export async function leaveGroup(roomId: string): Promise<{ ok: boolean }> {
  await sleep(200)
  const self = me().id
  const meta = readMeta(roomId)
  if (!meta) return { ok: false }
  // 只把自己从成员里摘掉，房间与历史消息留给其他人
  if (meta.type === 'group') saveMeta({ ...meta, memberIds: meta.memberIds.filter((id) => id !== self) })
  writeRoomIds(self, readRoomIds(self).filter((id) => id !== roomId))
  return { ok: true }
}

export async function listMembers(roomId: string): Promise<Friend[]> {
  await sleep(120)
  const meta = readMeta(roomId)
  if (!meta) return []
  return meta.memberIds.map((id) => {
    const user = findDemoUser(id)
    return {
      id,
      name: user?.nickname ?? '香友',
      serial: user?.serial ?? '',
      cityName: user?.cityName ?? '',
      seal: user?.seal ?? '香',
      addedAt: meta.updatedAt
    }
  })
}
