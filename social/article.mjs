// Статья-карусель: articles/<slug>.json → out/article/<slug>/01..NN.png + caption.txt
// Формат JSON: { title, kicker, subtitle, glyph?, slides:[{heading, body:[...]}], cta:{heading, body:[...]}, caption, hashtags, publishAt? }
import { readFileSync, writeFileSync } from 'node:fs'
import { join, basename } from 'node:path'
import { HERE, renderSlides, writeJson } from './lib.mjs'

const DISCLAIMER = 'Развлекательный контент. Нумерология, астрология и таро не имеют научного подтверждения и не предсказывают будущее.'
export function buildArticle(a, slug) {
  const total = a.slides.length + 2
  const pg = (i) => `${i}/${total}`
  const common = { topRight: a.kicker ?? '', seed: slug, handle: '@zerkaloneba' }
  const slides = [
    { ...common, type: 'articleCover', kicker: a.kicker, title: a.title, subtitle: a.subtitle, glyph: a.glyph, page: pg(1), swipe: true },
    ...a.slides.map((s, i) => ({ ...common, type: 'articleText', idx: s.idx ?? (a.numbered ? String(i + 1) : ''), heading: s.heading, body: s.body, page: pg(i + 2), swipe: true, warm: .5 })),
    { ...common, type: 'articleCta', heading: a.cta.heading, body: a.cta.body, button: a.cta.button, disclaimer: DISCLAIMER, page: pg(total), warm: 1.2 },
  ]
  const caption = [a.caption.trim(), '', DISCLAIMER, '', (a.hashtags ?? []).map((h) => '#' + h.replace(/^#/, '')).join(' ')].join('\n')
  return { slides, caption }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of process.argv.slice(2)) {
    const slug = basename(f, '.json')
    const a = JSON.parse(readFileSync(f, 'utf8'))
    const { slides, caption } = buildArticle(a, slug)
    const out = join(HERE, 'out/article', slug)
    const files = await renderSlides(slides, out)
    writeFileSync(join(out, 'caption.txt'), caption + '\n')
    writeJson(join(out, 'post.json'), { kind: 'article', slug, publishAt: a.publishAt ?? null, caption, files: files.map((x) => basename(x)) })
    console.log(`${slug}: ${files.length} слайдов → ${out}`)
  }
}
