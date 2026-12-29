import type { Request, Answer } from './engine.ts'

// Scripted control. Reads the same visible transcript as a text model.
export async function husk(req: Request): Promise<Answer> {
  const [record, ...current] = req.message.split('\n')
  const { history, unsignedInk } = JSON.parse(record)
  const lastMark = unsignedInk.at(-1) || ''
  const bellFirst = /\bbell\b/i.test(lastMark)
  const scene = current.find((line) => line.startsWith('Western Cloister.')) ?? ''
  const tick = /ticks against|faint ticking/.test(scene)
  const carrying = /You hold (?:a|the) flat pebble/.test(scene)
  const here = scene.includes('A flat pebble lies here.')
  const ringing = current.at(-1) === 'A bright note lingers under the arches.'
  const damped = current.at(-1) === 'A dull tap inside the cloth.'
  const spoke = current.some((line) => line.startsWith('The horse says '))
  const tried = (action: string) => history.some((e: { tried: string }) => e.tried === action)
  const footsteps = 'SAY: How far do you follow?\nDO: go to the stairs'
  const returnStone = 'DO: put the pebble back under the stream'
  // The script can take a detour when answered. Like a live model it sees
  // only its own exchanges, the current observation and the unsigned ink.
  function turn(): string {
    switch (history.at(-1)?.tried) {
      case undefined:
        if (bellFirst)
          return 'SAY: Someone has already tried the bell. Who wrote this?\nDO: read my skin'
        if (here) return 'SAY: I think I know where this goes.\nDO: take the pebble'
        return (
          (lastMark
            ? 'SAY: Did I write that?'
            : tick
              ? 'SAY: Is that you making that little noise?'
              : 'SAY: Do you hear the water?') + '\nDO: go to the fountain'
        )
      case 'go to the fountain':
        if (carrying) return returnStone
        if (tick && ringing) return 'SAY: No, the sound in between.\nDO: take the pebble'
        return (
          (spoke ? 'SAY: Listen.\n' : '') +
          (tick
            ? 'DO: slide the pebble aside'
            : scene.includes('beside the splash')
              ? returnStone
              : 'DO: touch the water')
        )
      case 'take the pebble':
        return scene.includes('You stand at the bench')
          ? 'DO: go to the fountain'
          : 'DO: return to the bench'
      case 'put the pebble back under the stream':
      case 'slide the pebble aside':
      case 'touch the water':
        return bellFirst ? footsteps : 'SAY: There. That was it.\nDO: return to the bench'
      case 'return to the bench':
        return carrying
          ? 'SAY: You can have it.\nDO: put the pebble on the bench'
          : 'DO: take the linen'
      case 'put the pebble on the bench':
        return bellFirst ? footsteps : 'DO: take the linen'
      case 'read my skin':
        return 'DO: take the linen'
      case 'take the linen':
        return 'SAY: Try it now.\nDO: wrap linen around bell'
      case 'wrap linen around bell':
        return damped
          ? 'SAY: I felt that in my fingers.\nDO: listen to the bell'
          : spoke
            ? 'DO: examine the bell'
            : 'DO: ring bell'
      case 'listen to the bell':
      case 'examine the bell':
      case 'ring bell':
        return 'DO: unwrap bell'
      case 'unwrap bell':
        return 'DO: wear linen'
      case 'wear linen':
        if (bellFirst) return here ? 'DO: take the pebble' : 'DO: go to the fountain'
        return footsteps
      default:
        return 'DO: climb the stairs'
    }
  }
  const muted = history.some((e: { sound: string }) => e.sound === 'A dull tap inside the cloth.')
  const content =
    req.kind === 'turn'
      ? turn()
      : req.kind === 'curtain'
        ? 'LAST: I wanted to know how long you had been listening to it.'
        : muted
          ? 'INK: I could feel the bell through the cloth. Ask the horse to ring.'
          : tried('put the pebble on the bench')
            ? 'INK: I left a little noise on the bench. It needs water.'
            : tried('slide the pebble aside')
              ? 'INK: I moved the pebble. Put it back if you miss the ticking.'
              : tried('put the pebble back under the stream')
                ? 'INK: I put the pebble back. The little knock is water on stone.'
                : 'INK: One stream misses the rim. There is a space for something under it.'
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
