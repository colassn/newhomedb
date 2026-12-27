// Produce one portable file with no fetch, external library, worker, or backend.
import { readFileSync as read, writeFileSync as write } from 'node:fs'
let s = read('dist/index.html', 'utf8')
let js = ''
s = s
  .replace(/<script[^>]+src="\.\/([^"]+)"[^>]*><\/script>/g, (_, file) => {
    js = read('dist/' + file, 'utf8')
    return ''
  })
  .replace(
    /<link rel="stylesheet"[^>]+href="\.\/([^"]+)"[^>]*>/g,
    (_, file) => '<style>' + read('dist/' + file, 'utf8') + '</style>',
  )
  .replace(
    '<head>',
    `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`,
  )
s = s.replace(/[ \t]+$/gm, '')
if (!js || !s.includes('<style>') || s.includes('./assets/')) throw Error('不完整的單檔建置')
s = s.replace('</body>', () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script></body>')
s +=
  '\n<!--\n' +
  ['Preact', 'Lucide'].map((a) => read('licenses/' + a + '.txt', 'utf8').replaceAll('--', '—')).join('\n') +
  '\n-->\n'
write('../PersonalOS-6.0.html', s)
