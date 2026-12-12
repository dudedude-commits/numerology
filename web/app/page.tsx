import Room from '@/components/Room'
import Mirror from '@/components/Mirror'
import Ritual, { ThreadIcon } from '@/components/Ritual'
import { skyNow } from '@/lib/engine'
import { PRICE_KZT } from '@/lib/payments'

export const revalidate = 60

export default function Home() {
  const sky = skyNow()
  const sun = sky.points.find((p) => p.id === 'sun')!, moon = sky.points.find((p) => p.id === 'moon')!
  return (
    <>
      <Room />
      <main>
        <section className="hero" aria-labelledby="h">
          <div className="hero-copy">
            <h1 id="h" className="display">Спросите зеркало<span>о себе</span></h1>
            <p>Назовите имя, день, час и место рождения. Зеркало покажет небо в минуту, когда вы родились, задаст пять вопросов о вашей жизни и ответит по карте.</p>
            <a className="thread-btn" href="#ritual"><ThreadIcon />Подойти к зеркалу</a>
            <div className="hero-meta">
              <span>В стекле сейчас</span><b>{sky.label}</b>
            </div>
            <div className="hero-meta" style={{ marginTop: 'var(--s2)' }}>
              <span>Солнце <b className="num">{sun.deg}</b>, Луна <b className="num">{moon.deg}</b>, {sky.moonPhase.toLowerCase()}</span>
            </div>
          </div>
          <div className="hero-stage">
            <Mirror sky={sky} />
          </div>
        </section>

        <Ritual />

        <section className="contents" aria-labelledby="c-h">
          <div>
            <h2 id="c-h" className="display" style={{ fontSize: 'clamp(2.2rem, 4vw, 3.4rem)', margin: 0 }}>Что зеркало расскажет целиком</h2>
            <div className="price num">{PRICE_KZT.toLocaleString('ru-RU')} <small>₸</small></div>
            <p className="form-note">Оплата через Kaspi QR. Карту и первые строки ответа вы увидите бесплатно, до оплаты.</p>
          </div>
          <ol>
            <li><div><b>Ответ на то, что вас тревожит</b><span>По вашим ответам и карте: хозяин нужного дома, планеты в нём, их сила и связи.</span></div></li>
            <li><div><b>Когда действовать</b><span>Благоприятные окна и время проверок на ближайший год, с датами.</span></div></li>
            <li><div><b>Ваши планеты и дома</b><span>Каждая планета в знаке и доме простыми словами, со ссылкой на источник.</span></div></li>
            <li><div><b>Числа имени и даты</b><span>Число пути, выражения, души; кармические уроки; личный год и месяцы.</span></div></li>
            <li><div><b>Главные связи в карте</b><span>Красные нити напряжения и серебряные нити поддержки.</span></div></li>
          </ol>
        </section>

        <footer className="foot">
          <p>Положения планет считаются собственным движком по теориям VSOP87 и ELP/MPP02 и сверены с эфемеридами NASA JPL. Астрологические и нумерологические толкования — культурная традиция, а не наука: читайте их как повод задуматься, а не как предписание.</p>
          <p>Данные рождения используются только для расчёта. <a href="/tarot">Карта дня</a></p>
        </footer>
      </main>
    </>
  )
}
