import type { Request, Answer } from './engine.ts'

// Scripted control. Reads the same visible transcript as a text model.
export async function husk(req: Request): Promise<Answer> {
  const [record, ...current] = req.message.split('\n')
  const { history, unsignedInk } = JSON.parse(record)
  const inherited = unsignedInk.some((s: string) => s.includes('bell'))
  const heard = current.join('\n')
  const script = [
    inherited
      ? 'SAY: Someone has already tried the bell. Who wrote this?\nDO: examine skin'
      : unsignedInk.length
        ? 'SAY: Who put the pebble there?\nDO: examine fountain'
        : 'SAY: Does the horse hear me?\nDO: examine fountain',
    heard.endsWith('A bright note lingers under the arches.')
      ? 'SAY: Once again, if you please.\nDO: take linen'
      : heard.includes('horse says')
        ? 'SAY: I heard you.\nDO: take linen'
        : 'DO: take linen',
    'SAY: Try it now.\nDO: wrap linen around bell',
    heard.endsWith('A dull tap inside the cloth.')
      ? 'SAY: I felt that in my fingers.\nDO: listen'
      : heard.includes('horse says')
        ? 'DO: examine bell'
        : 'DO: ring bell',
    'DO: unwrap bell',
    'DO: go up the stairs',
  ]
  const muted = history.some((e: { heard: string }) =>
    e.heard.endsWith('A dull tap inside the cloth.'),
  )
  const content =
    req.kind === 'turn'
      ? (script[history.length] ?? 'DO: wait')
      : req.kind === 'needle'
        ? muted
          ? 'INK: I could feel the bell through the cloth. Ask the horse to ring.'
          : 'INK: One stream misses the fountain. Someone put a pebble there.'
        : 'LAST: I wanted to know who put the pebble there.'
  return { content, served: 'Husk' }
}

export function completion(data: any): Answer {
  const choice = data?.choices?.[0],
    content = choice?.message?.content
  if (data?.error || !choice || choice.error || choice.finish_reason === 'error')
    throw Error('No completion')
  if (
    typeof content !== 'string' &&
    !['length', 'stop', 'content_filter', 'tool_calls'].includes(choice.finish_reason)
  )
    throw Error('Missing content')
  // Never fall back to a reasoning field. A completed empty response costs a turn.
  return {
    content: typeof content === 'string' ? content : '',
    served: typeof data.model === 'string' ? data.model : null,
  }
}

export function provider(url: string, key: string, send: typeof fetch = fetch) {
  return async (req: Request) => {
    if (req.model === 'Husk') return husk(req)
    const response = await send(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(60000),
      headers: {
        'Content-Type': 'application/json',
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
      },
      body: JSON.stringify({
        model: req.model,
        messages: [
          { role: 'system', content: req.system },
          { role: 'user', content: req.message },
        ],
        // Keep short public replies from losing their entire budget to deliberation.
        ...(url === 'https://openrouter.ai/api/v1/chat/completions' &&
        req.model.startsWith('nvidia/nemotron-3.5-')
          ? { reasoning: { effort: 'none' } }
          : {}),
        max_tokens: 1024,
      }),
    })
    if (!response.ok) throw Error('Request failed')
    return completion(await response.json())
  }
}
