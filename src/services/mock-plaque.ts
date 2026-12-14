/**
 * 香牌 Demo 数据层：本地实现「我的香牌 / 查牌 / 绑定 / 解绑」。
 *
 * 绑定关系存在「当前身份」的键上（storage.get/set 自带用户前缀），
 * 换账号就看不到上一个人绑的牌，和收藏、问答历史的隔离方式一致。
 * 香牌本身是设备无关的公共数据，来自 demo-plaques。
 */

import { storage } from '../platform/storage'
import { plaques } from './demo-plaques'
import { ApiError } from './error'
import { ERR } from './types-extra'
import type { BoundPlaque, IncensePlaque } from './types'

const KEY_BOUND = 'plaque:bound'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const delay = () => sleep(150 + Math.random() * 200)

interface Binding {
  uid: string
  boundAt: string
}

/** 用户手输容易带空格和小写，统一成牌背的大写格式再查 */
const normalize = (uid: string) => uid.trim().toUpperCase()

function readBindings(): Binding[] {
  const saved = storage.get<Binding[] | null>(KEY_BOUND, null)
  return Array.isArray(saved) ? saved : []
}

function saveBindings(rows: Binding[]) {
  storage.set(KEY_BOUND, rows)
}

function findPlaque(uid: string): IncensePlaque {
  const hit = plaques.find((p) => p.uid === normalize(uid))
  if (!hit) throw new ApiError(ERR.NOT_FOUND, '没查到这块香牌，核对一下牌背上的 UID')
  return hit
}

/** 全部可售香牌，绑定页「没有实物时选城市体验」用 */
export async function listCatalog(): Promise<IncensePlaque[]> {
  await delay()
  return plaques
}

export async function listPlaques(): Promise<BoundPlaque[]> {
  await delay()
  return readBindings()
    .map((b) => {
      const plaque = plaques.find((p) => p.uid === b.uid)
      return plaque ? { ...plaque, boundAt: b.boundAt } : null
    })
    .filter((p): p is BoundPlaque => p !== null)
    .sort((a, b) => (a.boundAt < b.boundAt ? 1 : -1))
}

export async function getPlaque(uid: string): Promise<IncensePlaque> {
  await delay()
  return findPlaque(uid)
}

export async function bindPlaque(uid: string): Promise<BoundPlaque> {
  await sleep(220)
  const plaque = findPlaque(uid)
  const rows = readBindings()

  const exists = rows.find((b) => b.uid === plaque.uid)
  if (exists) throw new ApiError(ERR.INVALID, '这块香牌已经绑在账号上了，去我的香牌看看')

  const boundAt = new Date().toISOString()
  saveBindings([{ uid: plaque.uid, boundAt }, ...rows])
  return { ...plaque, boundAt }
}

export async function unbindPlaque(uid: string): Promise<{ ok: boolean }> {
  await sleep(150)
  const target = normalize(uid)
  const rows = readBindings()
  if (!rows.some((b) => b.uid === target)) {
    throw new ApiError(ERR.NOT_FOUND, '这块香牌不在你的账号下')
  }
  saveBindings(rows.filter((b) => b.uid !== target))
  return { ok: true }
}
