/**
 * 好友接口。
 *
 * 照 services/user.ts 的写法：一侧 mock、一侧 http，页面与 store 只认这个方法名。
 * 按编号精确找人，没有模糊搜索与推荐，后端也只提供 /friends/search?serial=。
 */

import { USE_MOCK } from './config'
import { http } from './http'
import * as mockFriend from './mock-friend'
import type { Friend, FriendRequest } from './types'

export const searchBySerial: (serial: string) => Promise<Friend | null> = USE_MOCK
  ? mockFriend.searchBySerial
  : (serial) => http.get<Friend | null>('/friends/search', { serial })

export const listFriends: () => Promise<Friend[]> = USE_MOCK
  ? mockFriend.listFriends
  : () => http.get<Friend[]>('/friends')

export const listRequests: () => Promise<{
  incoming: FriendRequest[]
  outgoing: FriendRequest[]
}> = USE_MOCK
  ? mockFriend.listRequests
  : () => http.get<{ incoming: FriendRequest[]; outgoing: FriendRequest[] }>('/friends/requests')

export const sendRequest: (serial: string, note: string) => Promise<FriendRequest> = USE_MOCK
  ? mockFriend.sendRequest
  : (serial, note) => http.post<FriendRequest>('/friends/requests', { serial, note })

export const handleRequest: (id: string, accept: boolean) => Promise<FriendRequest> = USE_MOCK
  ? mockFriend.handleRequest
  : (id, accept) => http.post<FriendRequest>(`/friends/requests/${id}`, { accept })

export const removeFriend: (id: string) => Promise<{ ok: boolean }> = USE_MOCK
  ? mockFriend.removeFriend
  : (id) => http.del<{ ok: boolean }>(`/friends/${id}`)
