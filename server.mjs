// Локальный сервер готовой сборки. Для GitHub Pages достаточно файлов dist.
import { createServer } from 'node:http'
import { createReadStream, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pipeline } from 'node:stream'
import { parseCatalog } from './src/lib/shop.js'

const root = fileURLToPath(new URL('./dist/', import.meta.url))
const port = Number(process.env.PORT || 3000)
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  mp4: 'video/mp4',
  webm: 'video/webm',
  woff2: 'font/woff2',
}
// Список разрешённых файлов строится один раз из артефактов Vite.
const files = new Map()
for (const item of readdirSync(root, { recursive: true })) {
  const path = join(root, item),
    type = types[item.split('.').pop()]
  if (type && statSync(path).isFile()) files.set('/' + item.split(sep).join('/'), { path, type })
}
const catalog = parseCatalog(JSON.parse(readFileSync(join(root, 'data/cars.json'), 'utf8')))
const data = Buffer.from(JSON.stringify(catalog))

createServer((request, response) => {
  const method = request.method
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Content-Security-Policy', "frame-ancestors 'none'")
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (method !== 'GET' && method !== 'HEAD')
    return response.writeHead(405, { Allow: 'GET, HEAD' }).end()
  const route = request.url.split('?')[0]
  const file = files.get(route === '/' ? '/index.html' : route)
  if (!file) return response.writeHead(404).end()
  response.setHeader('Content-Type', file.type)
  if (route === '/data/cars.json') {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Length', data.length)
    return response.end(method === 'GET' ? data : undefined)
  }
  const size = statSync(file.path).size
  let start = 0,
    end = size - 1
  // Плеер может запросить фрагмент файла при перемотке.
  if (file.type === 'video/mp4' || file.type === 'video/webm') {
    response.setHeader('Accept-Ranges', 'bytes')
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '')
    if (range) {
      start = Number(range[1])
      if (range[2]) end = Math.min(end, Number(range[2]))
      if (start > end) return response.writeHead(416, { 'Content-Range': 'bytes */' + size }).end()
      response.statusCode = 206
      response.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
    }
  }
  response.setHeader('Content-Length', end - start + 1)
  if (method === 'HEAD') return response.end()
  pipeline(createReadStream(file.path, { start, end }), response, (err) => {
    if (err) response.destroy()
  })
}).listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log(`Rom.cars · http://localhost:${port}/`),
)
