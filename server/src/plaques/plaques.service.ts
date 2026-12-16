import { Injectable } from '@nestjs/common'
import { ApiError, ERR } from '../common/api-error'
import { parseJson } from '../common/json'
import type { BoundPlaque, IlloName, IncensePlaque, Tone } from '../common/models'
import { normalizeUid } from '../common/serial'
import type { AuthUser } from '../auth/user.types'
import { DatabaseService } from '../database/database.service'

interface PlaqueRow {
  uid: string
  city_id: number
  city_name: string
  name: string
  scent: string
  note: string
  story: string | null
  cover: string | null
  narration: string | null
  care: string
  unlocks_json: string
  illo: string
  tone: string
  batch: string
  sort_order: number
}

interface BindingRow extends PlaqueRow {
  bound_at: string
}

@Injectable()
export class PlaquesService {
  constructor(private readonly db: DatabaseService) {}

  listCatalog(): IncensePlaque[] {
    return this.db
      .all<PlaqueRow>('SELECT * FROM plaques ORDER BY sort_order ASC')
      .map((row) => this.toPlaque(row))
  }

  listPlaques(user: AuthUser): BoundPlaque[] {
    return this.db
      .all<BindingRow>(
        `SELECT p.*, b.bound_at AS bound_at
           FROM plaque_bindings b
           JOIN plaques p ON p.uid = b.uid
          WHERE b.user_id = ?
          ORDER BY b.bound_at DESC`,
        user.id
      )
      .map((row) => ({ ...this.toPlaque(row), boundAt: row.bound_at }))
  }

  getPlaque(uid: string): IncensePlaque {
    return this.toPlaque(this.findPlaque(uid))
  }

  bind(user: AuthUser, rawUid: string): BoundPlaque {
    const plaque = this.findPlaque(rawUid)
    const exists = this.db.get<{ one: number }>(
      'SELECT 1 AS one FROM plaque_bindings WHERE user_id = ? AND uid = ?',
      user.id,
      plaque.uid
    )
    if (exists) {
      throw new ApiError(ERR.INVALID, '这块香牌已经绑在账号上了，去我的香牌看看')
    }
    const boundAt = new Date().toISOString()
    this.db.run(
      'INSERT INTO plaque_bindings (user_id, uid, bound_at) VALUES (?, ?, ?)',
      user.id,
      plaque.uid,
      boundAt
    )
    return { ...this.toPlaque(plaque), boundAt }
  }

  unbind(user: AuthUser, rawUid: string): { ok: boolean } {
    const uid = normalizeUid(rawUid)
    const exists = this.db.get<{ one: number }>(
      'SELECT 1 AS one FROM plaque_bindings WHERE user_id = ? AND uid = ?',
      user.id,
      uid
    )
    if (!exists) throw new ApiError(ERR.NOT_FOUND, '这块香牌不在你的账号下')
    this.db.run('DELETE FROM plaque_bindings WHERE user_id = ? AND uid = ?', user.id, uid)
    return { ok: true }
  }

  private findPlaque(rawUid: string): PlaqueRow {
    const row = this.db.get<PlaqueRow>('SELECT * FROM plaques WHERE uid = ?', normalizeUid(rawUid))
    if (!row) throw new ApiError(ERR.NOT_FOUND, '没查到这块香牌，核对一下牌背上的 UID')
    return row
  }

  private toPlaque(row: PlaqueRow): IncensePlaque {
    const plaque: IncensePlaque = {
      uid: row.uid,
      cityId: row.city_id,
      cityName: row.city_name,
      name: row.name,
      scent: row.scent,
      note: row.note,
      care: row.care,
      unlocks: parseJson<string[]>(row.unlocks_json, []),
      illo: row.illo as IlloName,
      tone: row.tone as Tone,
      batch: row.batch
    }
    if (row.cover) plaque.cover = row.cover
    if (row.narration) plaque.narration = row.narration
    if (row.story) plaque.story = row.story
    return plaque
  }
}
