import { Injectable } from '@nestjs/common'
import { randomBytes } from 'node:crypto'
import { ApiError, ERR } from '../common/api-error'
import type { Friend, Message, MessageState, Room, RoomType } from '../common/models'
import type { AuthUser } from '../auth/user.types'
import { DatabaseService, type SqlParam } from '../database/database.service'
import { FriendsService } from '../friends/friends.service'

interface RoomRow {
  id: string
  type: RoomType
  name: string
  owner_id: string
  last_seq: number
  last_message: string
  updated_at: string
  read_seq: number
}

interface MemberIdRow {
  user_id: string
}

interface MessageRow {
  id: string
  room_id: string
  seq: number
  sender_id: string
  sender_name: string
  text: string
  created_at: string
  state: MessageState
}

interface UserLiteRow {
  id: string
  nickname: string
  serial: string
  city_name: string
  seal: string
}

interface MemberFriendRow extends UserLiteRow {
  joined_at: string
}

@Injectable()
export class ChatService {
  constructor(
    private readonly db: DatabaseService,
    private readonly friends: FriendsService
  ) {}

  /* ------------------------------ 会话 ------------------------------ */

  listRooms(user: AuthUser): Room[] {
    return this.db
      .all<RoomRow>(
        `SELECT r.*, rm.read_seq AS read_seq
           FROM rooms r
           JOIN room_members rm ON rm.room_id = r.id AND rm.user_id = ?
          ORDER BY r.updated_at DESC`,
        user.id
      )
      .map((row) => this.toRoom(row, user.id))
  }

  getRoom(user: AuthUser, id: string): Room | null {
    const row = this.db.get<RoomRow>(
      `SELECT r.*, rm.read_seq AS read_seq
         FROM rooms r
         JOIN room_members rm ON rm.room_id = r.id AND rm.user_id = ?
        WHERE r.id = ?`,
      user.id,
      id
    )
    return row ? this.toRoom(row, user.id) : null
  }

  openSingleRoom(user: AuthUser, friendId: string): Room {
    if (friendId === user.id) throw new ApiError(ERR.INVALID, '不能和自己聊天')
    const target = this.db.get<UserLiteRow>(
      'SELECT id, nickname, serial, city_name, seal FROM users WHERE id = ?',
      friendId
    )
    if (!target) throw new ApiError(ERR.NOT_FOUND, '香友不存在')
    if (!this.friends.areFriends(user.id, target.id)) {
      throw new ApiError(ERR.FORBIDDEN, '只有香友之间才能发起单聊')
    }

    const memberIds = [user.id, target.id].sort()
    const id = `single_${memberIds.join('_')}`
    const now = new Date().toISOString()
    this.db.transaction(() => {
      const existing = this.db.get<{ id: string }>('SELECT id FROM rooms WHERE id = ?', id)
      if (!existing) {
        this.db.run(
          `INSERT INTO rooms (id, type, name, owner_id, last_seq, last_message, updated_at)
           VALUES (?, 'single', '', '', 0, '', ?)`,
          id,
          now
        )
      }
      memberIds.forEach((memberId) => {
        this.db.run(
          `INSERT OR IGNORE INTO room_members (room_id, user_id, read_seq, joined_at)
           VALUES (?, ?, 0, ?)`,
          id,
          memberId,
          now
        )
      })
    })
    const room = this.getRoom(user, id)
    if (!room) throw new ApiError(ERR.INTERNAL, '会话创建失败')
    return room
  }

  createGroup(user: AuthUser, rawName: string | undefined, rawMemberIds: string[]): Room {
    const extraIds = Array.from(new Set(rawMemberIds)).filter((id) => id !== user.id)
    if (extraIds.length === 0) throw new ApiError(ERR.INVALID, '至少选一位香友')
    this.assertInviteTargets(user, extraIds)

    const name = (rawName ?? '').trim()
    if (name && name.length < 2) throw new ApiError(ERR.INVALID, '群名称至少 2 个字')

    const members = [user.id, ...extraIds]
    const memberUsers = this.db.all<UserLiteRow>(
      `SELECT id, nickname, serial, city_name, seal FROM users
        WHERE id IN (${members.map(() => '?').join(',')})`,
      ...members
    )
    const fallbackName = members
      .map((id) => memberUsers.find((u) => u.id === id)?.nickname ?? '香友')
      .join('、')

    const id = `group_${randomBytes(8).toString('hex')}`
    const now = new Date().toISOString()
    this.db.transaction(() => {
      this.db.run(
        `INSERT INTO rooms (id, type, name, owner_id, last_seq, last_message, updated_at)
         VALUES (?, 'group', ?, ?, 0, '', ?)`,
        id,
        name || fallbackName,
        user.id,
        now
      )
      members.forEach((memberId) => {
        this.db.run(
          `INSERT OR IGNORE INTO room_members (room_id, user_id, read_seq, joined_at)
           VALUES (?, ?, 0, ?)`,
          id,
          memberId,
          now
        )
      })
    })
    const room = this.getRoom(user, id)
    if (!room) throw new ApiError(ERR.INTERNAL, '群聊创建失败')
    return room
  }

  inviteToGroup(user: AuthUser, roomId: string, rawMemberIds: string[]): Room {
    const room = this.requireRoom(roomId)
    if (room.type !== 'group') throw new ApiError(ERR.INVALID, '单聊不能拉人')
    this.requireMembership(roomId, user.id)
    const existing = new Set(
      this.db
        .all<{ user_id: string }>('SELECT user_id FROM room_members WHERE room_id = ?', roomId)
        .map((row) => row.user_id)
    )
    const memberIds = Array.from(new Set(rawMemberIds)).filter(
      (id) => id && id !== user.id && !existing.has(id)
    )
    this.assertInviteTargets(user, memberIds)
    if (memberIds.length === 0) {
      const unchanged = this.getRoom(user, roomId)
      if (!unchanged) throw new ApiError(ERR.INTERNAL, '群聊读取失败')
      return unchanged
    }
    const now = new Date().toISOString()
    this.db.transaction(() => {
      memberIds.forEach((memberId) => {
        this.db.run(
          `INSERT OR IGNORE INTO room_members (room_id, user_id, read_seq, joined_at)
           VALUES (?, ?, 0, ?)`,
          roomId,
          memberId,
          now
        )
      })
      this.db.run('UPDATE rooms SET updated_at = ? WHERE id = ?', now, roomId)
    })
    const updated = this.getRoom(user, roomId)
    if (!updated) throw new ApiError(ERR.INTERNAL, '群聊更新失败')
    return updated
  }

  leaveGroup(user: AuthUser, roomId: string): { ok: boolean } {
    const room = this.requireRoom(roomId)
    // 单聊不删房间，只从自己的列表里摘掉；群聊同时从成员里移除自己
    this.db.run('DELETE FROM room_members WHERE room_id = ? AND user_id = ?', room.id, user.id)
    return { ok: true }
  }

  listMembers(user: AuthUser, roomId: string): Friend[] {
    const room = this.requireRoom(roomId)
    const isMember = Boolean(
      this.db.get<{ one: number }>(
        'SELECT 1 AS one FROM room_members WHERE room_id = ? AND user_id = ?',
        roomId,
        user.id
      )
    )
    if (!isMember) return []
    return this.db
      .all<MemberFriendRow>(
        `SELECT u.id, u.nickname, u.serial, u.city_name, u.seal, rm.joined_at
           FROM room_members rm
           JOIN users u ON u.id = rm.user_id
          WHERE rm.room_id = ?
          ORDER BY rm.joined_at ASC, rm.rowid ASC`,
        roomId
      )
      .map((row) => ({
        id: row.id,
        name: row.nickname,
        serial: row.serial,
        cityName: row.city_name,
        seal: row.seal,
        addedAt: row.joined_at
      }))
  }

  /* ------------------------------ 消息 ------------------------------ */

  listMessages(user: AuthUser, roomId: string, beforeSeq?: number, size = 30): Message[] {
    this.requireMembership(roomId, user.id)
    const params: SqlParam[] = [roomId]
    let where = 'room_id = ?'
    if (beforeSeq !== undefined) {
      where += ' AND seq < ?'
      params.push(beforeSeq)
    }
    params.push(size)
    const rows = this.db.all<MessageRow>(
      `SELECT * FROM messages WHERE ${where} ORDER BY seq DESC LIMIT ?`,
      ...params
    )
    return rows.reverse().map((row) => this.toMessage(row))
  }

  sendMessage(user: AuthUser, roomId: string, rawText: string): Message {
    const text = rawText.trim()
    if (!text) throw new ApiError(ERR.INVALID, '消息不能为空')
    if (text.length > 500) throw new ApiError(ERR.INVALID, '消息不能超过 500 字')
    this.requireMembership(roomId, user.id)

    const now = new Date().toISOString()
    const message = this.db.transaction(() => {
      const updated = this.db.get<{ last_seq: number }>(
        `UPDATE rooms
            SET last_seq = last_seq + 1, last_message = ?, updated_at = ?
          WHERE id = ?
        RETURNING last_seq`,
        text,
        now,
        roomId
      )
      if (!updated) throw new ApiError(ERR.NOT_FOUND, '会话不存在')
      const seq = updated.last_seq
      const id = `m_${roomId}_${seq}`
      this.db.run(
        `INSERT INTO messages
          (id, room_id, seq, sender_id, sender_name, text, created_at, state)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'ok')`,
        id,
        roomId,
        seq,
        user.id,
        user.nickname,
        text,
        now
      )
      // 自己发的不算未读
      this.db.run(
        'UPDATE room_members SET read_seq = ? WHERE room_id = ? AND user_id = ?',
        seq,
        roomId,
        user.id
      )
      const row: MessageRow = {
        id,
        room_id: roomId,
        seq,
        sender_id: user.id,
        sender_name: user.nickname,
        text,
        created_at: now,
        state: 'ok'
      }
      return this.toMessage(row)
    })
    return message
  }

  markRead(user: AuthUser, roomId: string, seq: number): { ok: boolean } {
    const room = this.db.get<{ last_seq: number }>(
      'SELECT last_seq FROM rooms WHERE id = ?',
      roomId
    )
    if (!room) return { ok: false }
    const member = this.db.get<{ read_seq: number }>(
      'SELECT read_seq FROM room_members WHERE room_id = ? AND user_id = ?',
      roomId,
      user.id
    )
    if (!member) return { ok: false }
    const next = Math.max(0, Math.min(seq, room.last_seq))
    this.db.run(
      'UPDATE room_members SET read_seq = MAX(read_seq, ?) WHERE room_id = ? AND user_id = ?',
      next,
      roomId,
      user.id
    )
    return { ok: true }
  }

  /* ------------------------------ 内部工具 ------------------------------ */

  private toRoom(row: RoomRow, userId: string): Room {
    const memberIds = this.db
      .all<MemberIdRow>(
        'SELECT user_id FROM room_members WHERE room_id = ? ORDER BY joined_at ASC, rowid ASC',
        row.id
      )
      .map((m) => m.user_id)

    let name = row.name
    if (row.type === 'group') {
      name = name || '群聊'
    } else {
      const other = this.db.get<{ nickname: string }>(
        `SELECT u.nickname AS nickname
           FROM room_members rm
           JOIN users u ON u.id = rm.user_id
          WHERE rm.room_id = ? AND rm.user_id <> ?
          LIMIT 1`,
        row.id,
        userId
      )
      name = other?.nickname ?? '香友'
    }

    return {
      id: row.id,
      type: row.type,
      name,
      memberIds,
      ownerId: row.owner_id,
      lastSeq: row.last_seq,
      lastMessage: row.last_message,
      updatedAt: row.updated_at,
      lastReadSeq: Math.min(row.read_seq, row.last_seq)
    }
  }

  private toMessage(row: MessageRow): Message {
    return {
      id: row.id,
      roomId: row.room_id,
      seq: row.seq,
      senderId: row.sender_id,
      senderName: row.sender_name,
      text: row.text,
      createdAt: row.created_at,
      state: row.state
    }
  }

  private requireRoom(roomId: string): { id: string; type: RoomType } {
    const room = this.db.get<{ id: string; type: RoomType }>(
      'SELECT id, type FROM rooms WHERE id = ?',
      roomId
    )
    if (!room) throw new ApiError(ERR.NOT_FOUND, '会话不存在')
    return room
  }

  private requireMembership(roomId: string, userId: string): void {
    const member = this.db.get<{ one: number }>(
      'SELECT 1 AS one FROM room_members WHERE room_id = ? AND user_id = ?',
      roomId,
      userId
    )
    if (member) return
    this.requireRoom(roomId)
    throw new ApiError(ERR.FORBIDDEN, '你已不在这个会话里')
  }

  private assertInviteTargets(user: AuthUser, memberIds: string[]): void {
    memberIds.forEach((id) => {
      const target = this.db.get<{ id: string }>('SELECT id FROM users WHERE id = ?', id)
      if (!target) throw new ApiError(ERR.NOT_FOUND, '香友不存在')
      if (id !== user.id && !this.friends.areFriends(user.id, id)) {
        throw new ApiError(ERR.FORBIDDEN, '只能邀请你的香友')
      }
      if (id === user.id) throw new ApiError(ERR.INVALID, '不能把自己当作新成员')
    })
  }
}
