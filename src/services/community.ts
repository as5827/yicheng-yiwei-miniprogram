/**
 * 香友会接口（帖子、发帖、评论、点赞、收藏）。
 *
 * 和 services/user.ts 一样只做一层转发：USE_MOCK 打开时走本地实现，
 * 关掉就换成 /community 下的真实接口，页面不用改。
 */

import { USE_MOCK } from './config'
import { http } from './http'
import * as mock from './mock-community'
import type { InteractionKind, PostComment, PostInput, PostWithState } from './types'

export const listPosts: () => Promise<PostWithState[]> = USE_MOCK
  ? mock.listPosts
  : () => http.get<PostWithState[]>('/community/posts')

export const getPost: (id: string) => Promise<PostWithState> = USE_MOCK
  ? mock.getPost
  : (id) => http.get<PostWithState>(`/community/posts/${id}`)

export const createPost: (input: PostInput) => Promise<PostWithState> = USE_MOCK
  ? mock.createPost
  : (input) => http.post<PostWithState>('/community/posts', input)

export const listComments: (postId: string) => Promise<PostComment[]> = USE_MOCK
  ? mock.listComments
  : (postId) => http.get<PostComment[]>(`/community/posts/${postId}/comments`)

export const addComment: (postId: string, text: string) => Promise<PostComment> = USE_MOCK
  ? mock.addComment
  : (postId, text) => http.post<PostComment>(`/community/posts/${postId}/comments`, { text })

export const toggleInteraction: (
  postId: string,
  kind: InteractionKind,
  on: boolean
) => Promise<{ on: boolean; total: number }> = USE_MOCK
  ? mock.toggleInteraction
  : (postId, kind, on) =>
      on
        ? http.post<{ on: boolean; total: number }>(`/community/posts/${postId}/${kind}s`)
        : http.del<{ on: boolean; total: number }>(`/community/posts/${postId}/${kind}s`)
