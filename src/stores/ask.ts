/**
 * 会话状态。
 *
 * 一条消息的 role 只有 ai / user 两种；AI 消息额外带 state：
 *   ok       正常作答，sources 是引用的资料
 *   low      资料不足，已拒答
 *   offscope 超出河南范围，已拒答
 * 页面按 state 渲染不同气泡，"拒答"不是错误，不要走错误提示。
 *
 * 发送失败（限流 42901、网络异常）不写进会话，把错误抛给页面弹提示。
 */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { chat } from '../services/api'
import type { AnswerState, Source } from '../services/types'

export interface Message {
  id: number
  role: 'ai' | 'user'
  text: string
  sources?: Source[]
  state?: AnswerState
  /** 开场白不显示「复制 / 有用 / 没用」 */
  welcome?: boolean
}

let seq = 0
const nextId = () => ++seq

export const useAskStore = defineStore('ask', () => {
  const messages = ref<Message[]>([
    {
      id: nextId(),
      role: 'ai',
      text: '我是牌牌，河南文化导览助手。只回答与河南有关的问题，资料不足时我会直接说不知道，不编造。',
      welcome: true
    }
  ])
  const sending = ref(false)
  const conversationId = ref<string | undefined>(undefined)
  const cityId = ref<number | null>(null)

  const asked = computed(() => messages.value.filter((m) => m.role === 'user').length)

  /** 当前浏览城市变了，检索范围跟着变 */
  function syncCity(id: number | null) {
    cityId.value = id
  }

  async function ask(text: string) {
    const question = text.trim()
    if (!question || sending.value) return

    messages.value.push({ id: nextId(), role: 'user', text: question })
    sending.value = true
    try {
      const res = await chat({ conversationId: conversationId.value, question, cityId: cityId.value })
      conversationId.value = res.conversationId
      messages.value.push({
        id: nextId(),
        role: 'ai',
        text: res.answer,
        sources: res.sources,
        state: res.state
      })
    } finally {
      sending.value = false
    }
  }

  function reset() {
    conversationId.value = undefined
    messages.value = [
      { id: nextId(), role: 'ai', text: '新会话开始。检索范围会跟随你当前浏览的城市。' }
    ]
  }

  return { messages, sending, conversationId, cityId, asked, syncCity, ask, reset }
})
