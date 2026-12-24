import Link from 'next/link'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import Constellation from '@/components/Constellation'
import Ritual from '@/components/Ritual'
import { skyNow } from '@/lib/engine'
import { PRICE_KZT, donationMode } from '@/lib/payments'
import { TOPICS } from '@/lib/topics'
import { GOD, GOD_PATH } from '@/lib/god'
import { INSTAGRAM_URL } from '@/lib/seo'
import { getDict, href, fmtNumber, toLang } from '@/i18n'

export const revalidate = 60

const EMBLEMS = ['emblem-answer', 'emblem-year', 'emblem-character', 'emblem-name', null]

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang)
  const t = getDict(lang), h = t.home
  const sky = skyNow(lang)
  const donate = donationMode()
  const sun = sky.points.find((p) => p.id === 'sun')!, moon = sky.points.find((p) => p.id === 'moon')!
  return (
    <>
      <Smoke />
      <main className="page">
        <section className="hero" aria-labelledby="h">
          <Bar lang={lang} note={h.skyNote(sun.deg, moon.deg, sky.moonPhase)} />
          <Constellation sky={sky} lang={lang} label={h.skyLabel(sky.label ?? h.skyNowLabel)} />
          <div />
          <div className="hero-foot">
            <h1 id="h" className="display">{h.h1}</h1>
            <div className="hero-side">
              <p>{donate ? t.donate.side : h.side}</p>
              <a className="btn" href="#ritual">{h.cta}</a>
            </div>
          </div>
        </section>

        <Ritual donate={donationMode()} lang={lang} />

        <section className="contents" aria-labelledby="c-h">
          <div>
            <h2 id="c-h" className="section-h">{h.contentsH}</h2>
            {donate
              ? <div className="price">{t.donate.price}</div>
              : <div className="price num">{fmtNumber(lang, PRICE_KZT)} <small>₸</small></div>}
            <p className="form-note">{donate ? t.donate.contentsNote : h.contentsNote}</p>
            <p style={{ marginTop: 'var(--s5)' }}><Link className="btn quiet" href={href(lang, '/primer')}>{h.primerBtn}</Link></p>
          </div>
          <dl>
            {h.contents.map(([dt, dd], k) => (
              <div key={dt} style={{ display: 'contents' }}>
                <dt>{EMBLEMS[k] && <img className="em" src={`/img/generated/${EMBLEMS[k]}.webp`} alt="" width={67} height={67} />}{dt}</dt>
                <dd>{dd}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="contents method" aria-labelledby="m-h" style={{ paddingTop: 0 }}>
          <div><h2 id="m-h" className="section-h">{h.methodH}</h2></div>
          <p className="lede" style={{ margin: 0 }}>{h.methodText}</p>
        </section>

        <section className="contents" aria-labelledby="day-h" style={{ paddingTop: 0 }}>
          <div>
            <h2 id="day-h" className="section-h">{h.dayH}</h2>
          </div>
          <dl>
            <dt>{h.topicDt}</dt>
            <dd>{h.topicDd}<span className="topics">{TOPICS.map((tp) => <Link key={tp.slug} className="btn quiet" href={href(lang, `/tema/${tp.slug}`)}>{t.topics[tp.slug].title}</Link>)}</span></dd>
            <dt><Link href={href(lang, GOD_PATH)}>{GOD[lang].h1}</Link></dt>
            <dd>{GOD[lang].homeDd}</dd>
            <dt><Link href={href(lang, '/tarot')}>{h.tarotDt}</Link></dt>
            <dd>{h.tarotDd}</dd>
          </dl>
        </section>

        <footer className="foot">
          <p>{t.disclaimer}</p>
          <p>{h.engineNote} {h.geonames}</p>
          {lang === 'ru' && <p><Link href="/znachenie">{t.footer.meanings}</Link> · <Link href="/chislo-sudby">{t.footer.destiny}</Link></p>}
          <p><a href={INSTAGRAM_URL} target="_blank" rel="noopener">Instagram</a></p>
          <p className="legal-links"><Link href={href(lang, '/oferta')}>{t.footer.oferta}</Link> · <Link href={href(lang, '/privacy')}>{t.footer.privacy}</Link></p>
        </footer>
      </main>
    </>
  )
}
