import { usePrefs } from '../context/Preferences'
import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Images,
  ChevronLeft,
  Snowflake,
  ExternalLink,
  Star,
  ChevronDown,
  ChevronRight,
  X,
  CarFront,
  MapPin,
  Play,
  Heart,
  ChartNoAxesColumn,
  ShoppingCart,
  Check,
  ArrowRight,
} from 'lucide-react'
import { campaign } from '../lib/sale'
import { useCart, useLists } from '../context/Store'
import { localURL, videoURL, rating, nameOf, number, money, loan } from '../lib/shop'

export function Modal({ title, children, close, wide = false }) {
  const { t } = usePrefs()

  const ref = useRef(null),
    id = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className={wide ? 'modal wide' : 'modal'}
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-in">
        <div className="between modal-heading">
          <h2 id={id}>{title}</h2>
          <button type="button" aria-label={t('Закрыть')} className="icon soft" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Picture({ car, index = 0, alt, className = '', priority = false }) {
  const { t } = usePrefs()

  const [broken, setBroken] = useState(null)
  const path = car.photos[index]
  const src = car.local ? path : localURL(path, document.baseURI)
  if (!src || broken === src)
    return (
      <span className={'placeholder ' + className}>
        <CarFront size={46} />
        {t('Фото недоступно')}
      </span>
    )
  return (
    <img
      className={className}
      alt={alt ?? nameOf(car)}
      src={src}
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setBroken(src)}
    />
  )
}
export function Select({
  label,
  options,
  placeholder,
  value,
  onChange,
  required = false,
  hideLabel = false,
  ...props
}) {
  const { t } = usePrefs()

  return (
    <label className="field">
      {!hideLabel && <span>{t(label)}</span>}
      <span className="select">
        <select
          aria-label={t(label)}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          {...props}
        >
          {placeholder && <option value="">{t(placeholder)}</option>}
          {options.map((o) =>
            typeof o === 'string' ? (
              <option key={o} value={o}>
                {t(o)}
              </option>
            ) : (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ),
          )}
        </select>
        <ChevronDown size={17} />
      </span>
    </label>
  )
}
export function Field({ label, value, onChange, error, placeholder, ...props }) {
  const { t } = usePrefs()

  return (
    <label className="field">
      <span>{t(label)}</span>
      <input
        aria-label={t(label)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t(placeholder)}
        aria-invalid={!!error}
        {...props}
      />
      {error && <small className="error">{t(error)}</small>}
    </label>
  )
}
export function Empty({ title, children, action }) {
  const { t } = usePrefs()

  return (
    <div className="empty">
      <CarFront size={44} />
      <h2>{title}</h2>
      {children}
      {action || (
        <Link className="btn primary" to="/">
          {t('Перейти в каталог')} <ArrowRight />
        </Link>
      )}
    </div>
  )
}
export function Page({ title, children, action, subtitle }) {
  const { t } = usePrefs()

  return (
    <main className="wrap page">
      <div className="crumb">
        <Link to="/">{t('Каталог')}</Link>
        <ChevronRight size={15} />
        {title}
      </div>
      <div className="page-title between">
        <h1>{title}</h1>
        {action}
      </div>
      {subtitle && <p className="sub">{subtitle}</p>}
      {children}
    </main>
  )
}

export function FilmLink({ car }) {
  const { t } = usePrefs()

  if (car.local || !car.video) return null
  return (
    <a
      className="text-btn film-link"
      target="_blank"
      rel="noopener noreferrer"
      href={videoURL(car.video)}
    >
      {t('Смотреть на YouTube')} <ExternalLink size={15} />
    </a>
  )
}
export function Video({ car, close }) {
  const { t } = usePrefs()

  const [failed, setFailed] = useState(false)
  const title = nameOf(car) + ' · ' + (car.local ? t('Видео владельца') : t('Тест-драйв'))
  return (
    <Modal wide title={title} close={close}>
      {car.local ? (
        failed ? (
          <p role="alert">{t('Браузер не поддерживает этот видеокодек.')}</p>
        ) : (
          <video
            aria-label={title}
            controls
            autoPlay
            playsInline
            onError={() => setFailed(true)}
            src={car.video}
          />
        )
      ) : (
        <>
          <iframe
            className="film"
            title={title}
            src={
              'https://www.youtube-nocookie.com/embed/' +
              car.video +
              '?autoplay=1&rel=0&playsinline=1'
            }
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
          <div className="film-info between wrap-row">
            <FilmLink car={car} />
            <a href={car.source} className="text-btn" target="_blank" rel="noopener noreferrer">
              {t('Обзор MotorWeek')} <ExternalLink size={15} />
            </a>
          </div>
          <p className="caption">
            {t('Дорожный тест')} {nameOf(car)}, {car.year}{' '}
            {t('г. на английском языке. Если плеер недоступен, откройте видео на YouTube.')}
          </p>
        </>
      )}
    </Modal>
  )
}
export function Score({ car }) {
  const { t, lang } = usePrefs()

  const value = rating(car)
  return (
    <span
      className="score"
      title={car.local ? t('Отзывы в этой вкладке') : t('Включает примеры отзывов')}
    >
      <Star size={16} fill="currentColor" />
      {value ? (
        <>
          {value.toFixed(1).replace('.', lang === 'en' ? '.' : ',')}{' '}
          <span>({car.reviews.length})</span>
        </>
      ) : (
        t('Нет оценок')
      )}
    </span>
  )
}
export function PlayButton({ car, compact = false, hero = false }) {
  const { t } = usePrefs()

  const [show, setShow] = useState(false)
  if (!car.video) return null
  return (
    <>
      <button
        aria-label={(car.local ? t('Видео владельца') + ' ' : t('Тест-драйв') + ' ') + nameOf(car)}
        className={compact ? 'play mini' : hero ? 'play hero-play' : 'btn soft'}
        onClick={() => setShow(true)}
      >
        <span className="play-circle">
          <Play fill="currentColor" strokeWidth={1} />
        </span>
        {compact ? t('Видео') : car.local ? t('Видео владельца') : t('Тест-драйв')}
      </button>
      {show && <Video car={car} close={() => setShow(false)} />}
    </>
  )
}
export function SaveButton({ car, compare = false }) {
  const { t } = usePrefs()

  const { favorites, compare: compared, toggle } = useLists()
  const list = compare ? compared : favorites
  const added = list.includes(car.id)
  const title = compare
    ? added
      ? t('Убрать из сравнения')
      : t('Сравнить')
    : added
      ? t('Убрать из избранного')
      : t('В избранное')
  const full = compare && !added && compared.length >= 4
  return (
    <button
      aria-label={t(title) + ' ' + nameOf(car)}
      aria-pressed={added}
      disabled={full}
      title={full ? t('Можно сравнить до 4 авто') : t(title)}
      className={'icon save ' + (added ? 'added' : '')}
      onClick={() => toggle(compare ? 'compare' : 'favorites', car.id)}
    >
      {compare ? (
        <ChartNoAxesColumn strokeWidth={2.6} />
      ) : (
        <Heart fill={added ? 'currentColor' : 'none'} />
      )}
    </button>
  )
}
export function Buy({ car, compact = false }) {
  const { t } = usePrefs()

  const { rows, change } = useCart()
  const added = rows.some((r) => r.car.id === car.id)
  return added ? (
    <Link
      to="/cart"
      className={(compact ? 'icon' : 'btn') + ' in-cart'}
      aria-label={t('Перейти в корзину')}
    >
      <Check />
      {!compact && t('В корзине')}
    </Link>
  ) : (
    <button
      aria-label={t('В корзину') + ' ' + nameOf(car)}
      className={compact ? 'icon cart-btn' : 'btn primary'}
      onClick={() => change(car.id, 1)}
    >
      <ShoppingCart />
      {!compact && t('В корзину')}
    </button>
  )
}
export function Price({ car }) {
  return (
    <span className="price-pair">
      <strong>{money(car.price)}</strong>
      {car.discount > 0 && <del>{money(car.listPrice)}</del>}
    </span>
  )
}
export function CarCard({ car }) {
  const { t } = usePrefs()

  const [pos, move] = useState(0)
  const touch = useRef(null)
  const step = (n) => move((i) => (i + n + car.photos.length) % car.photos.length)
  return (
    <article className="car-card">
      <div
        className="car-photo"
        onTouchStart={(e) => {
          touch.current = e.touches[0]
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return
          const dx = e.changedTouches[0].clientX - touch.current.clientX
          const dy = e.changedTouches[0].clientY - touch.current.clientY
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1)
          touch.current = null
        }}
      >
        <Link to={'/car/' + car.id} tabIndex={-1} className="photo-link">
          <Picture car={car} index={pos} />
        </Link>
        <button className="peek prev" onClick={() => step(-1)} aria-label={t('Предыдущее фото')}>
          <ChevronLeft size={17} />
        </button>
        <button className="peek next" onClick={() => step(1)} aria-label={t('Следующее фото')}>
          <ChevronRight size={17} />
        </button>
        {car.discount > 0 ? (
          <span className="badge discount">
            <Snowflake size={14} />−{campaign.percent}%
          </span>
        ) : (
          <span className="badge">
            {!car.mileage ? t('Новый') : car.isPrivate ? t('От владельца') : t('С пробегом')}
          </span>
        )}
        <SaveButton car={car} />
        <PlayButton car={car} compact />
        <Link
          className="photo-count"
          to={'/car/' + car.id}
          aria-label={t('Галерея') + ' ' + nameOf(car)}
        >
          <Images size={14} />
          {pos + 1}/{car.photos.length}
        </Link>
      </div>
      <div className="card-body">
        <div className="between card-top">
          <h3>
            <Link to={'/car/' + car.id}>
              {nameOf(car)}
              <span className="year"> {car.year}</span>
            </Link>
          </h3>
          <Score car={car} />
        </div>
        <p className="card-info">
          {car.liters ? car.liters + ' ' + t('л') : t('Электро')} · {t(car.transmission)} ·{' '}
          {car.mileage ? number(car.mileage) + ' ' + t('км') : t('Новый')}
        </p>
        <div className="card-price">
          <Price car={car} />
        </div>
        <Link className="per-month" to={'/credit/' + car.id}>
          {money(loan(car.price).monthly)}
          {t('/мес.')}
        </Link>
        <div className="between card-bottom">
          <span>
            <MapPin size={16} />
            {t(car.city)}
          </span>
          <div className="actions">
            <SaveButton car={car} compare />
            <Buy car={car} compact />
          </div>
        </div>
      </div>
    </article>
  )
}
export function Grid({ cars }) {
  return (
    <div className="grid">
      {cars.map((car) => (
        <CarCard key={car.id} car={car} />
      ))}
    </div>
  )
}
