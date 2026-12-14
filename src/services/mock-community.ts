/**
 * 香友会 Demo 数据层：帖子、评论、点赞、收藏，以及发帖。
 *
 * 两点约定：
 *   1. 评论、互动、用户发的帖子都存在设备级键上（不加用户前缀）——
 *      这些内容本来就要多用户共享，换账号也能看到别人留下的评论和帖子；
 *   2. 计数直接从记录算，不额外维护数字，避免某一处数字对不上。
 *
 * 帖子 = 种子帖（demo-community）+ 用户发的帖（本地存储），
 * 接真后端后这一段整体换成接口即可。
 */

import { getAuth, userSerial } from '../platform/auth'
import { storage } from '../platform/storage'
import { cities } from './demo-data'
import { posts as seedPosts, seedComments, seedInteractions } from './demo-community'
import { ApiError } from './error'
import { ERR } from './types-extra'
import type {
  InteractionKind,
  InteractionRecord,
  Post,
  PostComment,
  PostInput,
  PostWithState
} from './types'

/**
 * 键名带 v2：上一版社群 Demo 在旧键里留下过帖子 id 对不上的评论，
 * 不换键会读到旧数据，出现「有种子评论但列表 0 条」的假象。
 */
const KEY_COMMENTS = 'community:comments:v2'
const KEY_INTERACTIONS = 'community:interactions:v2'
const KEY_POSTS = 'community:posts:v2'

/** 发帖可选标签，和发帖页的选项保持一致 */
const TAGS = ['香事', '见闻', '提问']
const ILLOS = ['vessel', 'mask', 'mountain', 'gate', 'tower', 'grain'] as const
const TONES = ['clay', 'celadon', 'ochre', 'plum', 'paper'] as const

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const delay = () => sleep(150 + Math.random() * 200)

let seq = 0
const nextId = (prefix: string) => `${prefix}_${Date.now()}_${++seq}`

/** 当前身份：游客用「香友+编号后四位」，登录用户用昵称 */
function currentUser() {
  const auth = getAuth()
  const serial = userSerial(auth.userId)
  return {
    id: auth.userId,
    name: auth.isGuest ? `香友${serial.slice(-4)}` : auth.nickname
  }
}

/** 发帖时自动带上正在浏览的城市，和首页的城市上下文一致 */
function currentCityName(): string {
  const pref = storage.get<{ currentCityId: number | null } | null>('city:context', null)
  const id = pref?.currentCityId ?? cities[0]?.id ?? 1
  return cities.find((c) => c.id === id)?.name ?? '河南'
}

function readComments(): PostComment[] {
  const saved = storage.deviceGet<PostComment[] | null>(KEY_COMMENTS, null)
  if (saved) return saved
  storage.deviceSet(KEY_COMMENTS, seedComments)
  return seedComments
}

function readInteractions(): InteractionRecord[] {
  const saved = storage.deviceGet<InteractionRecord[] | null>(KEY_INTERACTIONS, null)
  if (saved) return saved
  storage.deviceSet(KEY_INTERACTIONS, seedInteractions)
  return seedInteractions
}

function readUserPosts(): Post[] {
  const saved = storage.deviceGet<Post[] | null>(KEY_POSTS, null)
  return Array.isArray(saved) ? saved : []
}

function allPosts(): Post[] {
  return [...readUserPosts(), ...seedPosts]
}

function findPost(id: string): Post {
  const hit = allPosts().find((p) => p.id === id)
  if (!hit) throw new ApiError(ERR.NOT_FOUND, '帖子不存在或已删除')
  return hit
}

function withState(post: Post, userId: string): PostWithState {
  const comments = readComments().filter((c) => c.postId === post.id)
  const likes = readInteractions().filter((r) => r.postId === post.id && r.kind === 'like')
  const collects = readInteractions().filter((r) => r.postId === post.id && r.kind === 'collect')
  return {
    ...post,
    likes: likes.length,
    collects: collects.length,
    comments: comments.length,
    liked: likes.some((r) => r.userId === userId),
    collected: collects.some((r) => r.userId === userId)
  }
}

export async function listPosts(): Promise<PostWithState[]> {
  await delay()
  const { id } = currentUser()
  return allPosts()
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((p) => withState(p, id))
}

export async function getPost(id: string): Promise<PostWithState> {
  await delay()
  const { id: userId } = currentUser()
  return withState(findPost(id), userId)
}

/** 发帖：标题与正文做长度校验，插画和色调按 id 稳定散列，作者与城市由服务端补 */
export async function createPost(input: PostInput): Promise<PostWithState> {
  await sleep(260)
  const title = input.title.trim()
  const body = input.body.trim()
  if (title.length < 2 || title.length > 30) throw new ApiError(ERR.INVALID, '标题控制在 2-30 个字')
  if (body.length < 5 || body.length > 500) throw new ApiError(ERR.INVALID, '正文控制在 5-500 个字')

  const me = currentUser()
  const id = nextId('p')
  let h = 7
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997

  const post: Post = {
    id,
    authorName: me.name,
    authorSeal: me.name.slice(0, 1),
    cityName: currentCityName(),
    tag: TAGS.includes(input.tag) ? input.tag : TAGS[0],
    title,
    body,
    illo: ILLOS[h % ILLOS.length],
    tone: TONES[(h >> 3) % TONES.length],
    createdAt: new Date().toISOString()
  }

  storage.deviceSet(KEY_POSTS, [post, ...readUserPosts()])
  return withState(post, me.id)
}

export async function listComments(postId: string): Promise<PostComment[]> {
  await delay()
  return readComments()
    .filter((c) => c.postId === postId)
    .sort((a, b) => (a.at < b.at ? 1 : -1))
}

export async function addComment(postId: string, text: string): Promise<PostComment> {
  await sleep(180)
  const post = findPost(postId)
  const content = text.trim()
  if (!content) throw new ApiError(ERR.INVALID, '评论不能为空')
  if (content.length > 120) throw new ApiError(ERR.INVALID, '评论太长了，控制在 120 字以内')

  const me = currentUser()
  const row: PostComment = {
    id: nextId('cm'),
    postId: post.id,
    postTitle: post.title,
    userId: me.id,
    userName: me.name,
    text: content,
    at: new Date().toISOString()
  }
  storage.deviceSet(KEY_COMMENTS, [row, ...readComments()])
  return row
}

/** 点赞 / 收藏共用一套记录，on 决定是加还是删 */
export async function toggleInteraction(
  postId: string,
  kind: InteractionKind,
  on: boolean
): Promise<{ on: boolean; total: number }> {
  await sleep(120)
  const post = findPost(postId)
  const me = currentUser()
  const rows = readInteractions().filter(
    (r) => !(r.postId === postId && r.kind === kind && r.userId === me.id)
  )

  if (on) {
    rows.unshift({
      id: nextId(kind === 'like' ? 'lk' : 'cl'),
      kind,
      postId: post.id,
      postTitle: post.title,
      userId: me.id,
      userName: me.name,
      at: new Date().toISOString()
    })
  }

  storage.deviceSet(KEY_INTERACTIONS, rows)
  const total = rows.filter((r) => r.postId === postId && r.kind === kind).length
  return { on, total }
}
