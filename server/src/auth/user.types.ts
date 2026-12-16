import type { Me } from '../common/models'

/** users 表原始行（SQLite 用 0/1 存布尔） */
export interface UserRow {
  id: string
  nickname: string
  avatar: string
  is_guest: number
  serial: string
  city_name: string
  seal: string
  platform: string | null
  platform_id: string | null
  joined_at: string | null
  created_at: string
}

/** 请求上下文里的当前用户 */
export interface AuthUser {
  id: string
  nickname: string
  avatar: string
  isGuest: boolean
  serial: string
  cityName: string
  seal: string
  platform: string | null
  platformId: string | null
  joinedAt: string | null
  createdAt: string
}

export function toAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    nickname: row.nickname,
    avatar: row.avatar,
    isGuest: row.is_guest === 1,
    serial: row.serial,
    cityName: row.city_name,
    seal: row.seal,
    platform: row.platform,
    platformId: row.platform_id,
    joinedAt: row.joined_at,
    createdAt: row.created_at
  }
}

export function toMe(user: AuthUser): Me {
  const me: Me = {
    id: user.id,
    nickname: user.nickname,
    avatar: user.avatar,
    isGuest: user.isGuest,
    serial: user.serial
  }
  if (user.joinedAt) me.joinedAt = user.joinedAt
  return me
}
