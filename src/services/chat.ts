/**
 * 会话与消息接口。
 *
 * 单聊与群聊共用 /rooms，方法与 mock 一一对应；页面只认这一层，不碰 storage。
 */

import { USE_MOCK } from './config'
import { http } from './http'
import * as mockChat from './mock-chat'
import type { Friend, Message, Room } from './types'

export const listRooms: () => Promise<Room[]> = USE_MOCK
  ? mockChat.listRooms
  : () => http.get<Room[]>('/rooms')

export const getRoom: (id: string) => Promise<Room | null> = USE_MOCK
  ? mockChat.getRoom
  : (id) => http.get<Room | null>(`/rooms/${id}`)

export const listMessages: (
  roomId: string,
  beforeSeq?: number,
  size?: number
) => Promise<Message[]> = USE_MOCK
  ? mockChat.listMessages
  : (roomId, beforeSeq, size = 30) =>
      http.get<Message[]>(`/rooms/${roomId}/messages`, { beforeSeq, size })

export const sendMessage: (roomId: string, text: string) => Promise<Message> = USE_MOCK
  ? mockChat.sendMessage
  : (roomId, text) => http.post<Message>(`/rooms/${roomId}/messages`, { text })

export const markRead: (roomId: string, seq: number) => Promise<{ ok: boolean }> = USE_MOCK
  ? mockChat.markRead
  : (roomId, seq) => http.post<{ ok: boolean }>(`/rooms/${roomId}/read`, { seq })

export const openSingleRoom: (friendId: string) => Promise<Room> = USE_MOCK
  ? mockChat.openSingleRoom
  : (friendId) => http.post<Room>('/rooms/single', { friendId })

export const createGroup: (name: string, memberIds: string[]) => Promise<Room> = USE_MOCK
  ? mockChat.createGroup
  : (name, memberIds) => http.post<Room>('/rooms/group', { name, memberIds })

export const inviteToGroup: (roomId: string, memberIds: string[]) => Promise<Room> = USE_MOCK
  ? mockChat.inviteToGroup
  : (roomId, memberIds) => http.post<Room>(`/rooms/${roomId}/members`, { memberIds })

export const leaveGroup: (roomId: string) => Promise<{ ok: boolean }> = USE_MOCK
  ? mockChat.leaveGroup
  : (roomId) => http.del<{ ok: boolean }>(`/rooms/${roomId}/members/me`)

export const listMembers: (roomId: string) => Promise<Friend[]> = USE_MOCK
  ? mockChat.listMembers
  : (roomId) => http.get<Friend[]>(`/rooms/${roomId}/members`)
