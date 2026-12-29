// The real game runs in a browser. The terminal stands in for a text model.
// All lives and private words in this rehearsal disappear with the process.
import { createInterface } from 'node:readline'
import { backend } from './server.mjs'

const model = 'Rehearsal'
const terminal = createInterface({ input: process.stdin })
const lines = terminal[Symbol.asyncIterator]()
const server = backend({
  database: ':memory:',
  models: [model],
  async ask({ kind, message }) {
    const [record, ...observation] = message.split('\n')
    const { unsignedInk, history } = JSON.parse(record)
    if (!history.length) console.log('Skin', unsignedInk)
    console.log(observation.join('\n'))
    process.stdout.write(
      kind === 'turn'
        ? 'Action, or words | action > '
        : kind === 'needle'
          ? 'Inscription > '
          : 'Private last word > ',
    )
    const input = await lines.next()
    if (input.done) throw Error('Rehearsal input closed')
    const line = input.value.trim()
    let content
    if (kind === 'turn') {
      const [speech, move] = line.includes('|') ? line.split('|', 2) : ['', line]
      content = [speech.trim() && 'SAY: ' + speech.trim(), move.trim() && 'DO: ' + move.trim()]
        .filter(Boolean)
        .join('\n')
    } else content = (kind === 'needle' ? 'INK: ' : 'LAST: ') + line
    return { content, served: model }
  },
})
server.listen(Number(process.env.PORT || 8422), '127.0.0.1', () => {
  console.log('Rehearsal with a temporary journal. Open http://127.0.0.1:' + server.address().port)
  console.log('Begin in the browser. Enter each response here. Ctrl+C ends the rehearsal.')
})
