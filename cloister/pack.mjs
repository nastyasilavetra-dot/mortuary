import fs from 'node:fs'
const html = fs.readFileSync('dist/index.html', 'utf8')
const js = fs
  .readFileSync(
    'dist/assets/' + fs.readdirSync('dist/assets').find((x) => x.endsWith('.js')),
    'utf8',
  )
  .replaceAll('</script', '<\\/script')
fs.writeFileSync(
  process.argv[2] || 'study.html',
  html.replace(/<script .*?<\/script>/, () => '<script type="module">' + js + '</script>'),
)
