import fs from 'node:fs'

// Keep the page and the embedded fonts usable directly from disk.
const read = (path) => fs.readFileSync(path, 'utf8')
const asset = (file) => read('dist/' + file)
const license = read('node_modules/@fontsource-variable/archivo/LICENSE')
const html = read('dist/index.html')
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
    (_, href) => '<style>/*\n' + license + '\n*/\n' + asset(href) + '</style>',
  )
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/g,
    (_, src) =>
      '<script type="module">' + asset(src).replaceAll('</script', '<\\/script') + '</script>',
  )
if (/<(?:script [^>]*src=|link rel="stylesheet")/.test(html))
  throw Error('External asset in portable game')
fs.writeFileSync(process.argv[2] || 'study.html', html)
