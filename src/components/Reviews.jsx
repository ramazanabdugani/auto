import { usePrefs } from '../context/Preferences'
import { useState } from 'react'
import { Star, Pencil, Trash2, MessageSquarePlus } from 'lucide-react'
import { useCatalog } from '../context/Store'
import { Modal, Score } from './UI'
import { nameOf } from '../lib/shop'

function ReviewForm({ car, own, close }) {
  const { t } = usePrefs()

  const { review } = useCatalog()
  const [text, setText] = useState(own?.text || '')
  const [stars, rate] = useState(own?.stars || 0)
  const [error, warn] = useState('')
  function submit(e) {
    e.preventDefault()
    if (!stars) return warn('Выберите оценку от 1 до 5.')
    if (text.trim().length < 5) return warn('Напишите хотя бы 5 символов.')
    review(car.id, { author: 'Вы', mine: true, stars, text: text.trim() })
    close()
  }
  return (
    <Modal title={own ? t('Изменить отзыв') : t('Новый отзыв')} close={close}>
      <form className="stack" onSubmit={submit}>
        <h3>
          {nameOf(car)} · {car.year}
        </h3>
        <div className="vote" role="group" aria-label={t('Ваша оценка')}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              aria-label={t('Оценка') + ' ' + n}
              aria-pressed={stars === n}
              onClick={() => {
                rate(n)
                warn('')
              }}
            >
              <Star fill={stars >= n ? 'currentColor' : 'none'} />
            </button>
          ))}
          <span>
            {
              [
                t('Оцените авто'),
                t('Плохо'),
                t('Ниже среднего'),
                t('Нормально'),
                t('Хорошо'),
                t('Отлично'),
              ][stars]
            }
          </span>
        </div>
        <label className="field">
          {t('Ваш отзыв')}
          <textarea
            required
            minLength={5}
            maxLength={600}
            value={text}
            placeholder={t('Что понравилось? Как машина ведёт себя на дороге?')}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <p className="caption">
          {t('Без личных данных. Отзыв будет виден вам в этой вкладке до перезагрузки страницы.')}
        </p>
        {error && (
          <p className="error" role="alert">
            {t(error)}
          </p>
        )}
        <button className="btn primary">
          {own ? t('Сохранить изменения') : t('Добавить отзыв')}
        </button>
      </form>
    </Modal>
  )
}

export default function Reviews({ car }) {
  const { t } = usePrefs()

  const { review } = useCatalog()
  const own = car.reviews.find((item) => item.mine)
  const [open, toggle] = useState(false)
  return (
    <section className="reviews" id="reviews" tabIndex={-1}>
      <div className="between wrap-row">
        <div className="inline">
          <h2>{t('Отзывы клиентов')}</h2>
          <Score car={car} />
        </div>
        <button className="btn soft" onClick={() => toggle(true)}>
          {own ? <Pencil /> : <MessageSquarePlus />}
          {own ? t('Изменить отзыв') : t('Оставить отзыв')}
        </button>
      </div>
      {!car.local && (
        <p className="caption">
          {t('Демонстрационные отзывы отмечены как примеры и учтены в рейтинге.')}
        </p>
      )}
      {!car.reviews.length && (
        <p className="caption">{t('Станьте первым, кто оценит этот автомобиль.')}</p>
      )}
      <div className="review-list">
        {car.reviews.map((item) => (
          <article className="review" key={item.author}>
            <div className="between">
              <strong>{item.mine ? t(item.author) : item.author}</strong>
              {item.mine ? (
                <button
                  className="text-btn"
                  aria-label={t('Удалить отзыв')}
                  onClick={() => review(car.id, null)}
                >
                  <Trash2 />
                  {t('Удалить')}
                </button>
              ) : (
                <small>{t('Пример')}</small>
              )}
            </div>
            <div className="stars" aria-label={item.stars + ' ' + t('из 5')}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={16}
                  fill="currentColor"
                  color={n <= item.stars ? '#ed9507' : '#d9dce1'}
                />
              ))}
            </div>
            <p>{item.mine ? item.text : t(item.text)}</p>
          </article>
        ))}
      </div>
      {open && <ReviewForm car={car} own={own} close={() => toggle(false)} />}
    </section>
  )
}
