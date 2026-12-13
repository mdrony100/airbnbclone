/**
 * Tiny page assembler.
 *
 * Each file in src/pages/ starts with a meta comment, followed by the page body:
 *
 *   <!--meta {"title":"...","description":"...","page":"home","scripts":["home.js"]}-->
 *   <section>...</section>
 *
 * The body is wrapped in src/partials/layout.html (or layout-<meta.layout>.html)
 * with the shared header and footer, and written to template/<name>.html. Those output files are plain
 * static HTML with no server dependency, which is what a backend integrates.
 *
 * Run with: npm run build:pages   (or npm run build to also compile CSS)
 */

import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(root, 'src')
const partialsDir = join(srcDir, 'partials')
const pagesDir = join(srcDir, 'pages')

async function readPartials() {
  const files = await readdir(partialsDir)
  const partials = {}
  for (const file of files) {
    if (!file.endsWith('.html')) continue
    partials[file.replace(/\.html$/, '')] = await readFile(join(partialsDir, file), 'utf8')
  }
  return partials
}

function parsePage(source) {
  const match = source.match(/^\s*<!--meta([\s\S]*?)-->/)
  if (!match) throw new Error('Page is missing its <!--meta {...}--> block')
  const meta = JSON.parse(match[1].trim())
  const body = source.slice(match[0].length).trim()
  return { meta, body }
}

function fill(template, tokens) {
  return template.replace(/\{\{(\w+)\}\}/g, (whole, key) => (key in tokens ? tokens[key] : whole))
}

async function build() {
  const partials = await readPartials()
  const files = (await readdir(pagesDir)).filter((f) => f.endsWith('.html'))
  await mkdir(root, { recursive: true })

  for (const file of files) {
    const source = await readFile(join(pagesDir, file), 'utf8')
    const { meta, body } = parsePage(source)
    const name = file.replace(/\.html$/, '')

    const scripts = (meta.scripts || [])
      .map((s) => `<script type="module" src="assets/js/${s}"></script>`)
      .join('\n')

    // Two passes: expand partials used inside the page body (e.g. {{searchbar}}),
    // then wrap the result in the layout.
    const tokens = {
      ...partials,
      title: meta.title,
      description: meta.description || '',
      page: meta.page || name,
      bodyClass: meta.bodyClass || '',
      scripts,
    }
    // Pages can pick a different chrome, e.g. "dashboard" for the account area.
    const layoutName = meta.layout && partials[`layout-${meta.layout}`] ? `layout-${meta.layout}` : 'layout'
    const html = fill(partials[layoutName], { ...tokens, body: fill(body, tokens) })

    await writeFile(join(root, `${name}.html`), html, 'utf8')
    console.log(`  built ${name}.html`)
  }
  console.log(`\n${files.length} pages written to template/`)
}

build().catch((error) => {
  console.error(error)
  process.exit(1)
})
