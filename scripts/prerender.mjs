// Runs after `vite build`. Writes one HTML file per section with its own title, description
// and readable content, plus sitemap.xml and robots.txt, so search engines don't depend on JavaScript.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { PAGES, SITE, render } from '../dist-ssr/entry-server.js'

const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const template = readFileSync('dist/index.html', 'utf8')

function swap(html, find, to) {
  if (!find.test(html)) throw new Error(`prerender: ${find} not found in index.html`)
  return html.replace(find, () => to)
}

for (const page of PAGES) {
  const url = SITE + page.path
  const title = esc(page.title), description = esc(page.description)
  const head = [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Leonida Log" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]
  if (page.path === '/') {
    head.push(`<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Leonida Log', url: SITE + '/' })}</script>`)
  }
  let html = swap(template, /<title>[^<]*<\/title>/, `<title>${title}</title>\n    ${head.join('\n    ')}`)
  html = swap(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${description}" />`)
  html = swap(html, /<div id="root"><\/div>/, `<div id="root">${render(page.view)}</div>`)
  writeFileSync(page.path === '/' ? 'dist/index.html' : `dist${page.path}.html`, html)
}

writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map(p => `  <url><loc>${SITE}${p.path}</loc></url>`).join('\n')}
</urlset>
`)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
rmSync('dist-ssr', { recursive: true, force: true })
console.log(`prerendered ${PAGES.length} pages, sitemap.xml and robots.txt`)
