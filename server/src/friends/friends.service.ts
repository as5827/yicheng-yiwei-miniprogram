import { Injectable } from '@nestjs/common'
import { randomBytes } from 'node:crypto'
import { ApiError, ERR } from '../common/api-error'
import type { Friend, FriendRequest, FriendRequestStatus } from '../common/models'
import { normalizeSerial } from '../common/serial'
import type { AuthUser } from '../auth/user.types'
import type { UserRow } from '../auth/user.types'
import { DatabaseService } from '../database/database.service'

interface FriendRow {
  id: string
  name: string
  serial: string
  city_name: string
  seal: string
  added_at: string
}

interface RequestRow {
  id: string
  from_id: string
  to_id: string
  note: string
  status: FriendRequestStatus
  created_at: string
  handled_at: string | null
  from_name: string
  from_serial: string
  to_name: string
  to_serial: string
}

@Injectable()
export class FriendsService {
  constructor(private readonly db: DatabaseService) {}

  /* ------------------------------ 查找与好友列表 ------------------------------ */

  searchBySerial(user: AuthUser, rawSerial: string): Friend | null {
    const target = this.findBySerial(rawSerial)
    if (!target || target.id === user.id) return null
    return {
      id: target.id,
      name: target.nickname,
      serial: target.serial,
      cityName: target.city_name,
      seal: target.seal,
      addedAt: new Date().toISOString()
    }
  }

  listFriends(user: AuthUser): Friend[] {
    return this.db
      .all<FriendRow>(
        `SELECT u.id AS id, u.nickname AS name, u.serial AS serial,
                u.city_name AS city_name, u.seal AS seal, f.added_at AS added_at
           FROM friendships f
           JOIN users u ON u.id = f.friend_id
          WHERE f.user_id = ?
          ORDER BY f.added_at DESC`,
        user.id
      )
      .map((row) => ({
        id: row.id,
        name: row.name,
        serial: row.serial,
        cityName: row.city_name,
        seal: row.seal,
        addedAt: row.added_at
      }))
  }

  /* ------------------------------ 好友申请 ------------------------------ */

  listRequests(user: AuthUser): { incoming: FriendRequest[]; outgoing: FriendRequest[] } {
    // 已经是好友却还挂着 pending 的申请，读的时候顺手对齐成 accepted
    this.db.run(
      `UPDATE friend_requests
          SET status = 'accepted', handled_at = COALESCE(handled_at, ?)
        WHERE status = 'pending'
          AND EXISTS (
            SELECT 1 FROM friendships f
             WHERE f.user_id = friend_requests.from_id
               AND f.friend_id = friend_requests.to_id
          )`,
      new Date().toISOString()
    )
    const rows = this.db.all<RequestRow>(
      `SELECT r.id, r.from_id, r.to_id, r.note, r.status, r.created_at, r.handled_at,
              fu.nickname AS from_name, fu.serial AS from_serial,
              tu.nickname AS to_name, tu.serial AS to_serial
         FROM friend_requests r
         JOIN users fu ON fu.id = r.from_id
         JOIN users tu ON tu.id = r.to_id
        WHERE r.from_id = ? OR r.to_id = ?
        ORDER BY r.created_at DESC`,
      user.id,
      user.id
    )
    return {
      incoming: rows.filter((r) => r.to_id === user.id).map((r) => this.toRequest(r)),
      outgoing: rows.filter((r) => r.from_id === user.id).map((r) => this.toRequest(r))
    }
  }

  sendRequest(user: AuthUser, rawSerial: string, rawNote: string | undefined): FriendRequest {
    const target = this.findBySerial(rawSerial)
    if (!target) throw new ApiError(ERR.NOT_FOUND, '没有找到这位香友')
    if (target.id === user.id) throw new ApiError(ERR.INVALID, '不能加自己为香友')
    if (this.areFriends(user.id, target.id)) {
      throw new ApiError(ERR.INVALID, '这位已经是你的香友了')
    }
    const pending = this.db.get<{ id: string; from_id: string; to_id: string }>(
      `SELECT id, from_id, to_id FROM friend_requests
        WHERE status = 'pending'
          AND ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?))
        LIMIT 1`,
      user.id,
      target.id,
      target.id,
      user.id
    )
    if (pending) {
      if (pending.from_id === user.id) {
        throw new ApiError(ERR.INVALID, '已经发过申请，等对方处理')
      }
      throw new ApiError(ERR.INVALID, '对方已经向你发过申请，去「收到的」通过')
    }

    const id = `fr_${randomBytes(8).toString('hex')}`
    const now = new Date().toISOString()
    this.db.run(
      `INSERT INTO friend_requests (id, from_id, to_id, note, status, created_at, handled_at)
       VALUES (?, ?, ?, ?, 'pending', ?, NULL)`,
      id,
      user.id,
      target.id,
      rawNote?.trim() ?? '',
      now
    )
    return this.requestById(id)
  }

  handleRequest(user: AuthUser, id: string, accept: boolean): FriendRequest {
    const row = this.db.get<RequestRow>(
      `SELECT r.id, r.from_id, r.to_id, r.note, r.status, r.created_at, r.handled_at,
              fu.nickname AS from_name, fu.serial AS from_serial,
              tu.nickname AS to_name, tu.serial AS to_serial
         FROM friend_requests r
         JOIN users fu ON fu.id = r.from_id
         JOIN users tu ON tu.id = r.to_id
        WHERE r.id = ?`,
      id
    )
    if (!row) throw new ApiError(ERR.NOT_FOUND, '这条申请已经不在了')
    if (row.to_id !== user.id) throw new ApiError(ERR.FORBIDDEN, '这条申请不是发给你的')
    if (row.status !== 'pending') return this.toRequest(row)

    this.db.transaction(() => {
      const handledAt = new Date().toISOString()
      this.db.run(
        'UPDATE friend_requests SET status = ?, handled_at = ? WHERE id = ?',
        accept ? 'accepted' : 'rejected',
        handledAt,
        id
      )
      if (accept) {
        this.db.run(
          'INSERT OR IGNORE INTO friendships (user_id, friend_id, added_at) VALUES (?, ?, ?)',
          row.from_id,
          row.to_id,
          handledAt
        )
        this.db.run(
          'INSERT OR IGNORE INTO friendships (user_id, friend_id, added_at) VALUES (?, ?, ?)',
          row.to_id,
          row.from_id,
          handledAt
        )
      }
    })
    return this.requestById(id)
  }

  removeFriend(user: AuthUser, friendId: string): { ok: boolean } {
    this.db.run(
      `DELETE FROM friendships
        WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      user.id,
      friendId,
      friendId,
      user.id
    )
    return { ok: true }
  }

  /* ------------------------------ 内部工具 ------------------------------ */

  private findBySerial(rawSerial: string): UserRow | undefined {
    const serial = normalizeSerial(rawSerial)
    if (!serial) return undefined
    return this.db.get<UserRow>('SELECT * FROM users WHERE serial = ?', serial)
  }

  areFriends(a: string, b: string): boolean {
    return Boolean(
      this.db.get<{ one: number }>(
        'SELECT 1 AS one FROM friendships WHERE user_id = ? AND friend_id = ?',
        a,
        b
      )
    )
  }

  private requestById(id: string): FriendRequest {
    const row = this.db.get<RequestRow>(
      `SELECT r.id, r.from_id, r.to_id, r.note, r.status, r.created_at, r.handled_at,
              fu.nickname AS from_name, fu.serial AS from_serial,
              tu.nickname AS to_name, tu.serial AS to_serial
         FROM friend_requests r
         JOIN users fu ON fu.id = r.from_id
         JOIN users tu ON tu.id = r.to_id
        WHERE r.id = ?`,
      id
    )
    if (!row) throw new ApiError(ERR.NOT_FOUND, '这条申请已经不在了')
    return this.toRequest(row)
  }

  private toRequest(row: RequestRow): FriendRequest {
    const request: FriendRequest = {
      id: row.id,
      fromId: row.from_id,
      fromName: row.from_name,
      fromSerial: row.from_serial,
      toId: row.to_id,
      toName: row.to_name,
      toSerial: row.to_serial,
      note: row.note,
      status: row.status,
      createdAt: row.created_at
    }
    if (row.handled_at) request.handledAt = row.handled_at
    return request
  }
}
