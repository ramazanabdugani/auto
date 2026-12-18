import { usePrefs } from '../context/Preferences'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, Trash2, Play, X, MapPin } from 'lucide-react'
import { useCatalog, useCart, useLists } from '../context/Store'
import { campaign } from '../lib/sale'
import { money, number, nameOf, loan } from '../lib/shop'
import {
  Page,
  Modal,
  Empty,
  Field,
  Select,
  Picture,
  Grid,
  Buy,
  SaveButton,
  Score,
  Price,
  FilmLink,
  PlayButton,
  Video,
} from '../components/UI'
import Gallery from '../components/Gallery'
import Reviews from '../components/Reviews'
import Finance, { Breakdown } from '../components/Finance'

const features = (car, t) => [
  [t('Кузов'), t(car.body)],
  [t('Год выпуска'), car.year],
  [t('Пробег'), number(car.mileage) + ' ' + t('км')],
  [t('Топливо'), t(car.fuel)],
  [t('Двигатель'), car.liters ? car.liters + ' ' + t('л') : t('Электрический')],
  [t('Мощность'), car.power ? car.power + ' ' + t('л.с.') : t('Не указана')],
  [t('Коробка передач'), t(car.transmission)],
  [t('Привод'), t(car.drive)],
  [t('Цвет'), car.local ? car.color : t(car.color)],
  [t('Город'), t(car.city)],
  [t('Продавец'), car.isPrivate ? t('Владелец') : t('Автосалон')],
]
function Booking({ car, close }) {
  const { t } = usePrefs()

  const [saved, finish] = useState(false)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('10:00')
  const tomorrow = new Date(Date.now() + 86400000)
  const first = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Almaty' }).format(tomorrow)
  return (
    <Modal title={t('Запись на тест-драйв')} close={close}>
      {saved ? (
        <div className="stack">
          <h3>
            {nameOf(car)} · {t(car.city)}
          </h3>
          <p>
            {t('Пробная запись на')} {date.split('-').reverse().join('.')} {t('в')} {time}
            {t('. Данные остались в этой вкладке, у дилера время не забронировано.')}
          </p>
          <button className="btn primary" onClick={close}>
            {t('Готово')}
          </button>
        </div>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            finish(true)
          }}
        >
          <h3>
            {nameOf(car)} · {t(car.city)}
          </h3>
          <div className="pair">
            <Field
              label={t('Дата')}
              value={date}
              onChange={setDate}
              type="date"
              min={first}
              required
            />
            <Select
              label={t('Время')}
              options={['10:00', '12:00', '14:00', '16:00', '18:00']}
              value={time}
              onChange={setTime}
            />
          </div>
          <p className="caption">{t('Демонстрация записи. Уведомления дилеру не отправляются.')}</p>
          <button className="btn primary">{t('Подтвердить время')}</button>
        </form>
      )}
    </Modal>
  )
}

export function Car() {
  const { id } = useParams()
  return <Details key={id} id={id} />
}
function Details({ id }) {
  const { t } = usePrefs()

  const { cars, remove } = useCatalog()
  const { change } = useCart()
  const lists = useLists()
  const go = useNavigate()
  const car = cars.find((c) => c.id === id)
  const [modal, show] = useState('')
  const close = () => show('')
  if (!car)
    return (
      <Empty title={t('Объявление недоступно')}>
        {t('Возможно, объявление было удалено или создано в другой вкладке.')}
      </Empty>
    )
  const similar = cars.filter((c) => c.body === car.body && nameOf(c) !== nameOf(car)).slice(0, 4)
  function unpublish() {
    change(id, 0)
    for (const key of ['favorites', 'compare']) if (lists[key].includes(id)) lists.toggle(key, id)
    car.photos.forEach((url) => URL.revokeObjectURL(url))
    if (car.video) URL.revokeObjectURL(car.video)
    remove(id)
    go('/private', { replace: true })
  }
  return (
    <Page
      title={nameOf(car) + ' · ' + car.year}
      action={
        <div className="actions">
          <SaveButton car={car} compare />
          <SaveButton car={car} />
        </div>
      }
    >
      {car.local && (
        <div className="notice between">
          {t('Ваше объявление видно только в этой вкладке до обновления страницы.')}
          <button className="text-btn" onClick={() => show('remove')}>
            <Trash2 />
            {t('Снять')}
          </button>
        </div>
      )}
      <div className="split details">
        <div>
          <Gallery car={car} />
          <div className="spec-table">
            <h2 className="section-title">{t('Характеристики')}</h2>
            <Breakdown rows={features(car, t)} />
            <h2 className="section-title">{t('Описание')}</h2>
            <p className="description">{car.local ? car.description : t(car.description)}</p>
          </div>
        </div>
        <aside className="panel stack">
          <p className="inline muted">
            <MapPin size={17} />
            {t(car.city)} · {car.isPrivate ? t('Частное объявление') : t('Автосалон Rom.cars')}
          </p>
          <button className="go-reviews" onClick={() => document.getElementById('reviews').focus()}>
            <Score car={car} /> {t('Отзывы')}
          </button>
          <div className="purchase-price">
            <h2 className="price">
              <Price car={car} />
            </h2>
            {car.discount > 0 && (
              <div className="offer-line">
                {t('Новогодняя скидка')} −{campaign.percent}% · {t('Экономия')}{' '}
                {money(car.discount)}
              </div>
            )}
          </div>
          <Link className="credit-line between" to={'/credit/' + id}>
            {t('В кредит от')} {money(loan(car.price).monthly)}
            {t('/мес.')}
            <ArrowRight size={17} />
          </Link>
          <Buy car={car} />
          <PlayButton car={car} />
          {!car.local && (
            <>
              <div className="external-note">
                <FilmLink car={car} />
                <p className="caption">
                  {t('MotorWeek · на английском. Плеер YouTube подключится по нажатию.')}
                </p>
              </div>
              <button className="btn outline" onClick={() => show('book')}>
                <CalendarDays /> {t('Записаться на тест-драйв')}
              </button>
            </>
          )}
          <p className="caption">
            {t('Оплата наличными, переводом или в кредит. Заказ оформляется в учебном режиме.')}
          </p>
          <Link className="text-btn" to="/safety">
            {t('Как распознать мошенников')}
          </Link>
        </aside>
      </div>
      <Reviews car={car} />
      {similar.length > 0 && (
        <>
          <h2 className="section-title">{t('Похожие автомобили')}</h2>
          <Grid cars={similar} />
        </>
      )}
      {modal === 'book' && <Booking car={car} close={close} />}
      {modal === 'remove' && (
        <Modal title={t('Снять объявление?')} close={close}>
          <div className="stack">
            <p>{t('Карточка и фото исчезнут из каталога и списков.')}</p>
            <button className="btn primary" onClick={unpublish}>
              {t('Снять объявление')}
            </button>
          </div>
        </Modal>
      )}
    </Page>
  )
}
export function Credit({ terms, update, selectCredit }) {
  const { t } = usePrefs()

  const { id } = useParams()
  const { cars } = useCatalog()
  const { rows, change } = useCart()
  const go = useNavigate()
  const car = cars.find((c) => c.id === (id || 'car-273')) || cars[0]
  return (
    <Page
      title={t('Автокредит')}
      subtitle={t(
        'Выберите автомобиль и рассчитайте платёж в тенге. Условия можно изменить при оформлении.',
      )}
    >
      <div className="split">
        <div className="stack">
          <Select
            label={t('Автомобиль')}
            options={cars.map((c) => ({
              value: c.id,
              label: `${nameOf(c)} · ${c.year} · ${money(c.price)} · ${t(c.city)}`,
            }))}
            value={car.id}
            onChange={(v) => go('/credit/' + v, { replace: true })}
          />
          <Link to={'/car/' + car.id} className="detail-photo">
            <Picture car={car} />
          </Link>
          <div className="between wrap-row">
            <h2>{nameOf(car)}</h2>
            <h2>
              <Price car={car} />
            </h2>
          </div>
        </div>
        <div className="panel stack">
          <Finance total={car.price} terms={terms} update={update} />
          <button
            className="btn primary"
            onClick={() => {
              if (!rows.some((r) => r.car.id === car.id)) change(car.id, 1)
              selectCredit(true)
              go('/checkout')
            }}
          >
            {t('Оформить в кредит')}
          </button>
          {rows.some((r) => r.car.id !== car.id || r.qty > 1) && (
            <small>{t('При оформлении пересчитаем кредит на всю корзину.')}</small>
          )}
          <Link className="btn soft" to={'/car/' + car.id}>
            {t('К автомобилю')}
          </Link>
        </div>
      </div>
    </Page>
  )
}
export function Drives() {
  const { t } = usePrefs()

  const { cars } = useCatalog()
  const [current, play] = useState(null)
  const [query, search] = useState('')
  const [body, choose] = useState('')
  const videos = cars.filter((c) => c.video)
  const choices = videos.filter(
    (c) =>
      (!body || c.body === body) &&
      (nameOf(c) + ' ' + c.year).toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <Page
      title={t('Тест-драйвы')}
      subtitle={t(
        'Кузов, салон и поведение на дороге в тестах MotorWeek на английском языке. Плеер YouTube загрузится только после нажатия.',
      )}
    >
      <div className="film-filters pair">
        <Field
          type="search"
          label={t('Поиск видео')}
          value={query}
          placeholder={t('Марка, модель или год')}
          onChange={search}
        />
        <Select
          label={t('Кузов')}
          options={[...new Set(videos.map((c) => c.body))].sort()}
          placeholder={t('Все кузова')}
          value={body}
          onChange={choose}
        />
      </div>
      <h2 className="section-title">
        {t('Видео ·')} {choices.length}
      </h2>
      {!choices.length && (
        <Empty
          title={t('Видео не найдены')}
          action={
            <button
              className="btn primary"
              onClick={() => {
                choose('')
                search('')
              }}
            >
              {t('Сбросить фильтры')}
            </button>
          }
        />
      )}
      <div className="grid">
        {choices.map((c) => (
          <article className="car-card" key={c.id}>
            <button
              className="drive-photo"
              onClick={() => play(c)}
              aria-label={t('Смотреть видео') + ' ' + nameOf(c)}
            >
              <Picture car={c} />
              <span>
                <Play fill="white" />
              </span>
            </button>
            <Link className="between drive-link" to={'/car/' + c.id}>
              <span>
                {nameOf(c)} <small className="year">{c.year}</small>
              </span>
              <ArrowRight />
            </Link>
          </article>
        ))}
      </div>
      {current && <Video car={current} close={() => play(null)} />}
    </Page>
  )
}
export function Collection({ compare = false }) {
  const { t } = usePrefs()

  const { cars } = useCatalog()
  const lists = useLists()
  const kind = compare ? 'compare' : 'favorites'
  const items = lists[kind].map((id) => cars.find((c) => c.id === id)).filter(Boolean)
  return (
    <Page
      title={compare ? t('Сравнение') : t('Избранное')}
      subtitle={
        compare
          ? t(
              'Добавьте до четырёх автомобилей кнопкой с диаграммой. Совпадающие параметры можно скрыть.',
            )
          : t('Отмеченные автомобили доступны до перезагрузки страницы.')
      }
    >
      {!items.length ? (
        <Empty
          title={compare ? t('Добавьте автомобиль для сравнения') : t('В избранном пока пусто')}
        />
      ) : compare ? (
        <Comparison items={items} />
      ) : (
        <Grid cars={items} />
      )}
    </Page>
  )
}
function Comparison({ items }) {
  const { t } = usePrefs()

  const { toggle } = useLists()
  const [different, set] = useState(false)
  return (
    <>
      <label className="inline">
        <input type="checkbox" checked={different} onChange={(e) => set(e.target.checked)} />
        {t('Только различия')}
      </label>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>{t('Автомобиль')}</th>
              {items.map((c) => (
                <th key={c.id}>
                  <div className="compare-head">
                    <button
                      className="icon soft"
                      aria-label={t('Удалить') + ' ' + nameOf(c)}
                      onClick={() => toggle('compare', c.id)}
                    >
                      <X />
                    </button>
                    <Link to={'/car/' + c.id}>
                      <Picture car={c} />
                      {nameOf(c)}
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>{t('Цена')}</th>
              {items.map((c) => (
                <td key={c.id}>
                  <Price car={c} />
                </td>
              ))}
            </tr>
            <tr>
              <th>{t('Оценка')}</th>
              {items.map((c) => (
                <td key={c.id}>
                  <Score car={c} />
                </td>
              ))}
            </tr>
            {features(items[0], t).map(([key], i) => {
              const values = items.map((c) => features(c, t)[i][1])
              if (different && new Set(values).size === 1) return null
              return (
                <tr key={key}>
                  <th>{t(key)}</th>
                  {items.map((c, j) => (
                    <td key={c.id}>{values[j]}</td>
                  ))}
                </tr>
              )
            })}
            <tr>
              <th>{t('Заказ')}</th>
              {items.map((c) => (
                <td key={c.id}>
                  <Buy car={c} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </>
  )
}
