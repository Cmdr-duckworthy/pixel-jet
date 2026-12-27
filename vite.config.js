// Inlines the bundle so the build is one HTML file that also opens by double-click.
export default {
  plugins: [{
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
