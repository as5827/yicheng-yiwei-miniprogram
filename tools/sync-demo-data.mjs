/**
 * 把示例数据同步进小程序工程。
 *
 * 数据源头是后端仓库的 api/src/data/seed.ts（那边是唯一的真源）。
 * 小程序为了能离线跑 Demo，带一份只读副本；接真后端后整个 demo-data.ts 可以删掉。
 *
 * 用法：node tools/sync-demo-data.mjs <seed.ts 路径>
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = process.argv[2] || 'D:/Y/ycyw/api/src/data/seed.ts'
const outDir = join(root, 'src/services')
const out = join(outDir, 'demo-data.ts')

let body
try {
  body = readFileSync(src, 'utf8')
} catch (e) {
  console.error('读不到数据源：', src)
  console.error('从后端仓库复制，或手动准备同名文件。')
  process.exit(1)
}

const header = `/**
 * 自动生成，不要手改。
 * 来源：ycyw/api/src/data/seed.ts
 * 重新生成：node tools/sync-demo-data.mjs <seed.ts 路径>
 *
 * 这是 Demo 用的只读数据；接真后端之后本文件可以删除。
 */

`

mkdirSync(outDir, { recursive: true })
writeFileSync(out, header + body, 'utf8')
console.log('written', out, Math.round(body.length / 1024) + 'KB')
