import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { empty, session, Invalid, Unavailable } from './engine.ts'
import { provider } from './minds.ts'

export function backend({ database, models, ask }) {
  const db = new DatabaseSync(database)
  db.exec(
    'CREATE TABLE IF NOT EXISTS journal (id INTEGER PRIMARY KEY,revision INTEGER NOT NULL,book TEXT NOT NULL)',
  )
  db.prepare('INSERT OR IGNORE INTO journal VALUES (1,0,?)').run(JSON.stringify(empty()))
  const initial = JSON.parse(db.prepare('SELECT book FROM journal WHERE id=1').get().book)
  if (initial.version !== 'cloister/1') throw Error('Unknown save version')
  const write = db.prepare('UPDATE journal SET revision=?,book=? WHERE id=1 AND revision=?')
  const game = session(initial, models, ask, (b) => {
    if (!write.run(b.revision, JSON.stringify(b), b.revision - 1).changes)
      throw new Invalid('Journal changed in another process. Restart this server.')
  })
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
  const file = new URL('../cloister/dist/game.html', import.meta.url)
  const room = existsSync(file)
    ? readFileSync(file, 'utf8').replace('<html lang="en"', '<html lang="en" data-server')
    : html
  const server = createServer(async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort
    function send(status, body, type = 'application/json') {
      res.writeHead(status, {
        'Content-Type': type + '; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
      })
      res.end(type === 'application/json' ? JSON.stringify(body) : body)
    }
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== 'http://' + host)
    )
      return send(403, { error: 'Local requests only' })
    if (req.method === 'GET') {
      if (req.url === '/') return send(200, room, 'text/html')
      if (req.url === '/console') return send(200, html, 'text/html')
      if (req.url === '/api/state') return send(200, game.read())
      if (req.url === '/api/archive') return send(200, game.archive())
    }
    if (req.method !== 'POST' || req.url !== '/api/command')
      return send(404, { error: 'Unknown route' })
    if (req.headers['content-type']?.split(';')[0] !== 'application/json')
      return send(415, { error: 'JSON required' })
    let input
    try {
      let payload = ''
      req.setEncoding('utf8')
      for await (const part of req) {
        payload += part
        if (payload.length > 8192) return send(413, { error: 'Request too large' })
      }
      input = JSON.parse(payload)
    } catch {
      return send(400, { error: 'Invalid JSON' })
    }
    try {
      const state = await game.submit(input?.revision, input)
      send(200, state)
    } catch (e) {
      const status = e instanceof Invalid ? 409 : e instanceof Unavailable ? 503 : 500
      send(status, { error: status === 500 ? 'Journal error. Check local storage.' : e.message })
    }
  })
  server.once('close', () => db.close())
  return server
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const env = process.env
  const dir = env.MORTUARY_HOME || join(homedir(), '.mortuary')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const endpoint = env.MORTUARY_ENDPOINT || 'https://openrouter.ai/api/v1/chat/completions'
  const key = env.MORTUARY_KEY || (env.MORTUARY_ENDPOINT ? '' : env.OPENROUTER_API_KEY) || ''
  const models = [
    'Husk',
    ...(env.MORTUARY_MODELS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ]
  if (models.length > 1 && !key && !env.MORTUARY_ENDPOINT)
    throw Error('Set OPENROUTER_API_KEY or a local endpoint.')
  if (models.some((m) => ['openrouter/free', 'openrouter/auto'].includes(m)))
    throw Error('Choose named models for this study.')
  const server = backend({
    database: join(dir, 'cloister-1.sqlite'),
    models,
    ask: provider(endpoint, key),
  })
  server.listen(Number(env.PORT ?? 8421), '127.0.0.1', () =>
    console.log('Mortuary · http://127.0.0.1:' + server.address().port),
  )
}
