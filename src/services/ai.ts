/**
 * 问答与会话接口（对应技术方案 5.3「AI」一行）。
 *
 * 会话列表在真实后端是 GET /ai/conversations，这里由 mock 落到本地存储。
 */

import { USE_MOCK } from './config'
import { http } from './http'
import * as mock from './mock'
import type { ChatResult, ChatSession, FeedbackRating } from './types'

export const chat: (input: {
  conversationId?: string
  question: string
  cityId: number | null
}) => Promise<ChatResult> = USE_MOCK ? mock.chat : (input) => http.post<ChatResult>('/ai/chat', input)

export const listConversations: () => Promise<ChatSession[]> = USE_MOCK
  ? mock.listConversations
  : () => http.get<ChatSession[]>('/ai/conversations')

export const getConversation: (id: string) => Promise<ChatSession | null> = USE_MOCK
  ? mock.getConversation
  : (id) => http.get<ChatSession>(`/ai/conversations/${id}`)

export const saveConversation: (session: ChatSession) => Promise<ChatSession> = USE_MOCK
  ? mock.saveConversation
  : (session) => http.post<ChatSession>('/ai/conversations', session)

export const deleteConversation: (id: string) => Promise<{ ok: boolean }> = USE_MOCK
  ? mock.deleteConversation
  : (id) => http.del<{ ok: boolean }>(`/ai/conversations/${id}`)

/** 答案反馈：后台 AI 质量模块据此挑错误答案 */
export const submitFeedback: (messageKey: string, rating: FeedbackRating) => Promise<{ ok: boolean }> = USE_MOCK
  ? mock.submitFeedback
  : (messageKey, rating) => http.post<{ ok: boolean }>('/ai/feedback', { messageKey, rating })
