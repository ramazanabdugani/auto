import { usePrefs } from '../context/Preferences'
import { useRef, useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import { Modal, Picture } from './UI'
import { nameOf } from '../lib/shop'

export default function Gallery({ car }) {
  const { t } = usePrefs()

  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const total = car.photos.length
  const start = useRef(null)
  const change = (delta) => setIndex((i) => (i + delta + total) % total)
  const title =
    nameOf(car) +
    ' · ' +
    (car.local ? t('Фото') : index < 3 ? t('Кузов') : t('Салон')) +
    ' ' +
    (index + 1) +
    ' ' +
    t('из') +
    ' ' +
    total
  const thumbRow = useRef(null)
  useEffect(() => {
    const row = thumbRow.current
    if (row.scrollWidth > row.clientWidth) {
      const thumb = row.children[index]
      row.scrollLeft = thumb.offsetLeft - (row.clientWidth - thumb.offsetWidth) / 2
    }
  }, [index])
  function keys(e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      change(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  function swipe(e) {
    if (!start.current) return
    const dx = e.changedTouches[0].clientX - start.current.clientX
    const dy = e.changedTouches[0].clientY - start.current.clientY
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) change(dx < 0 ? 1 : -1)
    start.current = null
  }
  function stage(large) {
    return (
      <div
        className="stage"
        onTouchStart={(e) => {
          start.current = e.touches.length === 1 ? e.touches[0] : null
        }}
        onTouchEnd={swipe}
      >
        {large ? (
          <Picture car={car} index={index} alt={title} className="zoom" priority />
        ) : (
          <button
            className="detail-photo"
            onClick={() => setZoom(true)}
            aria-label={t('Увеличить фото')}
          >
            <Picture car={car} index={index} alt={title} priority />
            <Maximize2 className="expand" />
          </button>
        )}
        <button className="icon prev" aria-label={t('Предыдущее фото')} onClick={() => change(-1)}>
          <ChevronLeft />
        </button>
        <button className="icon next" aria-label={t('Следующее фото')} onClick={() => change(1)}>
          <ChevronRight />
        </button>
        <span className="counter" aria-live="polite">
          {index + 1} / {total}
        </span>
      </div>
    )
  }
  return (
    <section className="gallery" aria-label={t('Фото автомобиля')} onKeyDown={keys}>
      {stage(false)}
      <div className="thumbs" ref={thumbRow}>
        {car.photos.map((photo, i) => (
          <button
            key={photo}
            aria-label={t('Фото') + ' ' + (i + 1)}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            <Picture car={car} alt="" index={i} />
          </button>
        ))}
      </div>
      {!car.local && (
        <p className="photo-caption caption">
          {t('Фото модели · MotorWeek. Комплектация может отличаться.')}
        </p>
      )}
      {zoom && (
        <Modal wide title={title} close={() => setZoom(false)}>
          {stage(true)}
        </Modal>
      )}
    </section>
  )
}
