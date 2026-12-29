// Developer convenience. Only the portable build needs the cloister build tools.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const { build } = createRequire(new URL('../cloister/package.json', import.meta.url))('esbuild')
const entry = new URL('./browser.ts', import.meta.url)
const result = await build({
  stdin: {
    contents: readFileSync(entry, 'utf8'),
    resolveDir: fileURLToPath(new URL('.', entry)),
    loader: 'ts',
  },
  write: false,
  bundle: true,
  format: 'iife',
  target: 'es2022',
})
const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
// Optional private example lives only in the produced HTML.
const example = process.argv[3]
  ? 'window.example=' +
    JSON.stringify(JSON.parse(readFileSync(process.argv[3], 'utf8'))).replaceAll('<', '\\u003c') +
    ';'
  : ''
writeFileSync(
  process.argv[2] || 'Mortuary-Engine.html',
  html.replace('/* portable */', () => example + result.outputFiles[0].text),
)
