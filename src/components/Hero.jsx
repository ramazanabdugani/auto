import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Snowflake, Pause, Play, Volume2, VolumeX,
} from 'lucide-react'
import { useCatalog } from '../context/Store'
import { usePrefs } from '../context/Preferences'
import { nameOf, money } from '../lib/shop'
import { campaign } from '../lib/sale'
import { Modal, PlayButton } from './UI'

const banners = [
  { id: 'car-273', image: 'winter', tag: 'Новогодняя акция', promo: true },
  { id: 'car-72', image: 'charyn', tag: 'Для путешествий' },
  { id: 'car-320', image: 'astana', tag: 'От владельца' },
]

function ShowroomPromo({ name }) {
  const { lang } = usePrefs()
  const video = useRef(null)
  const [motion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduced, setReduced] = useState(motion.matches)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [failed, setFailed] = useState(false)
  const [play, pause, soundOn, soundOff] = {
    ru: ['Воспроизвести ролик', 'Приостановить ролик', 'Включить звук', 'Выключить звук'],
    kk: ['Видеоны ойнату', 'Видеоны кідірту', 'Дыбысты қосу', 'Дыбысты өшіру'],
    en: ['Play video', 'Pause video', 'Unmute', 'Mute'],
  }[lang]

  useEffect(() => {
    function change(event) {
      setPlaying(false)
      setMuted(true)
      setReduced(event.matches)
    }
    motion.addEventListener('change', change)
    return () => motion.removeEventListener('change', change)
  }, [motion])

  function togglePlayback() {
    const player = video.current
    if (player.paused) player.play().catch(() => setPlaying(false))
    else player.pause()
  }

  if (failed) return <img className="panorama" src="./images/winter.webp" alt={name} />
  return (
    <>
      <div className="panorama promo-frame">
        <video
          key={String(reduced)}
          ref={video}
          aria-label={name}
          poster="./images/showroom-poster.jpg"
          autoPlay={!reduced}
          muted={muted}
          loop
          playsInline
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={(event) => {
            if (event.target === event.currentTarget) setFailed(true)
          }}
        >
          <source src="./videos/showroom-promo.mp4" type="video/mp4" />
          <source
            src="./videos/showroom-promo.webm"
            type="video/webm"
            onError={() => setFailed(true)}
          />
        </video>
      </div>
      <div className="banner-nav promo-controls">
        <button
          type="button"
          className="icon"
          aria-label={muted ? soundOn : soundOff}
          onClick={() => setMuted(!muted)}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button
          type="button"
          className="icon"
          aria-label={playing ? pause : play}
          onClick={togglePlayback}
        >
          {playing ? <Pause /> : <Play />}
        </button>
      </div>
    </>
  )
}

export default function Hero({ onOffer }) {
  const { cars } = useCatalog()
  const { t } = usePrefs()
  const [index, setIndex] = useState(0)
  const [rules, show] = useState(false)
  const touch = useRef(null)
  const slides = banners
    .map((b) => ({ ...b, car: cars.find((c) => c.id === b.id) }))
    .filter((b) => b.car && (!b.promo || b.car.discount))
  if (!slides.length) return null
  const { car, image, tag, promo } = slides[index % slides.length]
  const go = (delta) => setIndex((i) => (i + delta + slides.length) % slides.length)
  return (
    <>
      <section
        className={'showcase ' + image}
        aria-label={t('Специальные предложения')}
        onTouchStart={(e) => {
          touch.current = e.touches[0]
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return
          const dx = e.changedTouches[0].clientX - touch.current.clientX
          const dy = e.changedTouches[0].clientY - touch.current.clientY
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1)
          touch.current = null
        }}
      >
        {promo ? (
          <ShowroomPromo name={nameOf(car)} />
        ) : (
          <img
            className="panorama"
            fetchPriority="high"
            src={'./images/' + image + '.webp'}
            alt={nameOf(car)}
            key={image}
          />
        )}
        <div className="banner-inner wrap">
          <div className="banner-text" aria-live="polite">
            <div className="season">
              {promo && <Snowflake size={19} />}
              {t(tag)}
            </div>
            {promo ? (
              <>
                <h1>
                  {t('Скидка')} <span>−{campaign.percent}%</span>
                </h1>
                <p>{t('На все автомобили автосалона Rom.cars')}</p>
                <div className="actions">
                  <button className="btn primary" onClick={onOffer}>
                    {t('Выбрать авто')}
                    <ArrowRight />
                  </button>
                  <button className="terms" onClick={() => show(true)}>
                    {t('Условия акции')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1>{image === 'charyn' ? 'Defender 110' : 'Porsche 911'}</h1>
                <p>
                  {car.year} · {money(car.price)}{' '}
                  {car.discount > 0 && <del>{money(car.listPrice)}</del>}
                </p>
                <div className="actions">
                  <Link className="btn primary" to={'/car/' + car.id}>
                    {t('Подробнее')} <ArrowUpRight />
                  </Link>
                  <PlayButton car={car} hero />
                </div>
              </>
            )}
          </div>
          <div className="banner-bottom">
            <div className="steps">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  aria-current={i === index}
                  aria-label={t('Показать') + ' ' + nameOf(s.car)}
                  onClick={() => setIndex(i)}
                >
                  <span />
                </button>
              ))}
            </div>
            <Link className="banner-model" to={'/car/' + car.id}>
              {nameOf(car)}
              <ArrowUpRight size={16} />
            </Link>
            <div className="banner-nav">
              <button
                className="icon"
                aria-label={t('Предыдущее предложение')}
                onClick={() => go(-1)}
              >
                <ChevronLeft />
              </button>
              <button
                className="icon"
                aria-label={t('Следующее предложение')}
                onClick={() => go(1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
      </section>
      {rules && (
        <Modal title={t('Новогодняя акция')} close={() => show(false)}>
          <div className="stack">
            <div className="offer-line">
              <Snowflake /> {t('Скидка')} {campaign.percent}%
            </div>
            <p>
              {t(
                'Скидка действует на новые и подержанные автомобили салона. Частные объявления в акции не участвуют.',
              )}
            </p>
            <p>
              {t(
                'Цена уже снижена в каталоге. Скидка действует при оплате наличными, переводом и в кредит. Промокод не нужен.',
              )}
            </p>
            <button
              className="btn primary"
              onClick={() => {
                show(false)
                onOffer()
              }}
            >
              {t('Выбрать авто')} <ArrowRight />
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
