const GITHUB_REPO = (process.env.DOCS_REPO_URL ?? '').replace(/\/+$/, '')
const BRANCH = 'main'
const DENY = new Set([])

import { readFile, writeFile, mkdir, rm, readdir, stat, copyFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, resolve, basename, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const siteDir = resolve(here, '..')
const outRoot = resolve(siteDir, 'docs')

function findRepoRoot(from) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(resolve(dir, 'corpus'))) return dir
    if (dirname(dir) === dir) return undefined
  }
}

const repoRoot = findRepoRoot(siteDir)

async function discoverCorpus() {
  const corpus = resolve(repoRoot, 'corpus')
  const pages = []
  const wikiDir = resolve(corpus, 'wiki')
  if (existsSync(wikiDir)) {
    const files = (await readdir(wikiDir)).filter((f) => f.endsWith('.md')).sort()
    for (const f of files) pages.push({ slug: basename(f, '.md'), src: `corpus/wiki/${f}` })
  }
  for (const root of ['status.md', 'log.md']) {
    const slug = basename(root, '.md')
    if (existsSync(resolve(corpus, root)) && !pages.some((p) => p.slug === slug)) {
      pages.push({ slug, src: `corpus/${root}` })
    }
  }
  return pages
    .filter((p) => !DENY.has(p.slug))
    .map(({ slug, src }) => ({ kind: 'wiki', src, out: `wiki/${slug}.md` }))
}

async function discoverGuides() {
  const dir = resolve(repoRoot, 'docs')
  if (!existsSync(dir)) return []
  return (await readdir(dir))
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
    .map((f) => ({ kind: 'guides', src: `docs/${f}`, out: `guides/${f}` }))
}

async function copyImages() {
  const dir = resolve(repoRoot, 'docs/images')
  if (!existsSync(dir)) return 0
  const target = resolve(outRoot, 'guides/images')
  await mkdir(target, { recursive: true })
  let n = 0
  for (const f of await readdir(dir)) {
    if (!/\.(svg|webp|png|jpe?g|gif)$/i.test(f)) continue
    await copyFile(resolve(dir, f), resolve(target, f))
    n++
  }
  return n
}

function splitFrontmatter(raw) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
  if (!m) return { fm: {}, body: raw }
  const fm = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_-]+):\s*(.*)$/.exec(line)
    if (kv) fm[kv[1]] = kv[2].trim()
  }
  return { fm, body: raw.slice(m[0].length) }
}

function extractTitle(body, fallback) {
  const m = /^#\s+(.+?)\s*$/m.exec(body)
  if (m && body.slice(0, m.index).trim() === '') {
    return { title: m[1].trim(), body: body.slice(m.index + m[0].length).replace(/^\r?\n/, '') }
  }
  return { title: fallback, body }
}

async function rewriteLinks(body, page, known, warnings) {
  const blocks = []
  let fence = null
  for (const line of body.split('\n')) {
    const open = /^\s*(`{3,}|~{3,})/.exec(line)
    const inCode = fence !== null || open !== null
    if (open) fence = fence === null ? open[1][0] : open[1][0] === fence ? null : fence
    const last = blocks.at(-1)
    if (last && last.code === inCode) last.lines.push(line)
    else blocks.push({ code: inCode, lines: [line] })
  }

  const out = []
  for (const { code, lines } of blocks) {
    let text = lines.join('\n')
    if (!code) {
      const matches = [...text.matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)/g)]
      for (const [whole, bang, label, target, title = ''] of matches) {
        const next = await rewriteTarget(target, page, known, bang === '!', warnings)
        if (next === null) text = text.replace(whole, () => label)
        else if (next !== target) text = text.replace(whole, () => `${bang}[${label}](${next}${title})`)
      }
    }
    out.push(text)
  }
  return out.join('\n')
}

function fileLink(fromOut, toOut, hash) {
  let rel = posix.relative(posix.dirname(fromOut), toOut)
  if (!rel.startsWith('.')) rel = `./${rel}`
  return `${rel}${hash}`
}

async function rewriteTarget(target, page, known, isImage, warnings) {
  if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) return target
  const [pathPart, anchor] = target.split('#')
  const hash = anchor ? `#${anchor}` : ''
  const repoRel = posix.normalize(posix.join(posix.dirname(page.src), decodeURI(pathPart))).replace(/\/$/, '')

  if (repoRel.startsWith('..')) {
    warnings.push(`${page.src}: link leaves the repo, kept as text: ${target}`)
    return null
  }

  if (isImage && repoRel.startsWith('docs/images/')) {
    return fileLink(page.out, `guides/images/${repoRel.slice('docs/images/'.length)}`, '')
  }
  if (!isImage && known.has(repoRel)) return fileLink(page.out, known.get(repoRel), hash)

  const abs = resolve(repoRoot, repoRel)
  let kind = 'blob'
  try {
    if ((await stat(abs)).isDirectory()) kind = 'tree'
  } catch {
    warnings.push(`${page.src}: link target does not exist: ${target}`)
  }
  if (!GITHUB_REPO) return null
  if (isImage) return `${GITHUB_REPO}/raw/${BRANCH}/${repoRel}`
  return `${GITHUB_REPO}/${kind}/${BRANCH}/${repoRel}${hash}`
}

const yamlEscape = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'

async function render(page, known, warnings) {
  const raw = await readFile(resolve(repoRoot, page.src), 'utf8')
  const { fm, body: afterFm } = splitFrontmatter(raw)
  const stem = basename(page.out, '.md')
  const fallbackTitle = stem.replace(/(^|-)([a-z])/g, (_, s, c) => (s ? ' ' : '') + c.toUpperCase())
  const { title, body } = extractTitle(afterFm, fallbackTitle)
  const description = (fm.summary || '').replace(/\s+/g, ' ').slice(0, 160)
  const updated = fm.updated ? ` · updated ${fm.updated}` : ''
  const source = page.kind === 'wiki' ? '`corpus/`' : '`docs/`'
  const banner = [
    `:::note[Rendered from ${page.src}${updated}]`,
    `Generated on every docs build. Edit the source in ${source}, not here.`,
    ':::',
  ]

  const front = [
    '---',
    `title: ${yamlEscape(title)}`,
    description ? `description: ${yamlEscape(description)}` : null,
    'toc_max_heading_level: 3',
    '---',
    '',
    ...banner,
    '',
  ]
    .filter((l) => l !== null)
    .join('\n')

  const rendered = await rewriteLinks(body, page, known, warnings)
  const outFile = resolve(outRoot, page.out)
  await mkdir(dirname(outFile), { recursive: true })
  await writeFile(outFile, front + rendered.trimStart(), 'utf8')
}

async function main() {
  if (!repoRoot) {
    console.error(`sync-corpus: no corpus/ above ${siteDir}`)
    process.exit(1)
  }
  const wiki = await discoverCorpus()
  const guides = await discoverGuides()
  const known = new Map([...wiki, ...guides].map((p) => [p.src, p.out]))

  for (const dir of ['wiki', 'guides']) {
    const abs = resolve(outRoot, dir)
    if (existsSync(abs)) await rm(abs, { recursive: true, force: true })
    await mkdir(abs, { recursive: true })
  }

  const warnings = []
  for (const page of [...wiki, ...guides]) await render(page, known, warnings)
  const images = await copyImages()
  for (const w of warnings) console.warn(`  ! ${w}`)
  console.log(`sync-corpus: wrote ${wiki.length} wiki page(s), ${guides.length} guide(s), ${images} image(s)`)
  if (!GITHUB_REPO) console.log('sync-corpus: DOCS_REPO_URL unset, so links to source files render as text')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
