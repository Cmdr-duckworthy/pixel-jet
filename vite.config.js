// Inlines the bundle so the build is one HTML file that also opens by double-click.
// Hands every module's own variables to the editor on the Cheats page (tune.js) as window.tuned.vars.<file>: a getter and a setter each.
// Constants become variables for that, and a plain one can be given another value while the game starts (the script in the head of index.html)
const FIXED = /^(Arrow)?Function|^Class/, plain = e => e?.type === 'Literal' && e.regex === undefined || e?.type === 'UnaryExpression' && e.argument.type === 'Literal'
const tune = {
  name: 'tune', enforce: 'post',
  transform(code, id) {
    const file = id.match(/\/src\/([\w-]+)\.js$/)?.[1]; if (!file) return
    const cuts = [], names = []
    for (const s of this.parse(code).body) {
      const d = s.type === 'ExportNamedDeclaration' ? s.declaration : s; if (d?.type !== 'VariableDeclaration') continue
      const open = d.declarations.filter(v => v.id.type === 'Identifier' && !FIXED.test(v.init?.type)); if (!open.length) continue
      if (d.kind === 'const') cuts.push([d.start, d.start + 5, 'let'])
      for (const { id: { name }, init } of open) { names.push(name); if (plain(init)) cuts.push([init.start, init.end, `(tuned.start[${JSON.stringify(file + '.' + name)}]??${code.slice(init.start, init.end)})`]) }
    }
    if (!names.length) return
    for (const [a, b, s] of cuts.sort((a, b) => b[0] - a[0])) code = code.slice(0, a) + s + code.slice(b)
    return { code: `${code}\n;tuned.vars[${JSON.stringify(file)}]={${names.map(n => `get ${n}(){return ${n}},set ${n}(v){${n}=v}`).join()}}`, map: null }
  },
}
export default {
  plugins: [tune, {
    name: 'inline-js', enforce: 'post',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'version', content: new Date().toISOString() }, injectTo: 'head' }], // src/offline.js tells versions apart by it
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      for (const [name, f] of Object.entries(bundle)) if (f.type === 'chunk') {
        const js = f.code.replaceAll('</script', '<\\/script')
        html.source = html.source.replace(/<script type="module"[^>]*src=[^>]*><\/script>/, '')
          .replace('</body>', () => `<script type="module">${js}</script></body>`)
        delete bundle[name]
      }
    },
  }],
}
