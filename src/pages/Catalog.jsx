import { usePrefs } from '../context/Preferences'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownWideNarrow,
  ChevronDown,
  SlidersHorizontal,
  X,
  Plus,
  Search,
  MapPin,
  Tags,
} from 'lucide-react'
import { campaign } from '../lib/sale'
import Hero from '../components/Hero'
import { Empty, Field, Grid, Modal, Select } from '../components/UI'
import { useCatalog } from '../context/Store'
import { filterCars, number, rating } from '../lib/shop'

const orders = [
  { value: 'default', label: 'По умолчанию' },
  { value: 'cheap', label: 'Сначала дешевле' },
  { value: 'pricey', label: 'Сначала дороже' },
  { value: 'young', label: 'Сначала новее' },
  { value: 'rating', label: 'По рейтингу' },
  { value: 'km', label: 'Меньше пробег' },
]
const sortBy = {
  rating: (a, b) => rating(b) - rating(a),
  cheap: (a, b) => a.price - b.price,
  pricey: (a, b) => b.price - a.price,
  young: (a, b) => b.year - a.year,
  km: (a, b) => a.mileage - b.mileage,
}
const labels = {
  brand: 'Марка',
  model: 'Модель',
  body: 'Тип кузова',
  fuel: 'Топливо',
  drive: 'Привод',
  transmission: 'Коробка передач',
  city: 'Город',
}
const distinct = (cars, key) =>
  [...new Set(cars.map((c) => c[key]))].sort((a, b) => a.localeCompare(b, 'ru'))
const priceLabel = (f, t) =>
  [f.min ? t('от') + ' ' + number(+f.min) : '', f.max ? t('до') + ' ' + number(+f.max) : '']
    .filter(Boolean)
    .join(' ') + ' ₸'

function Filters({ priceOnly, cars, active, apply, close, privateOnly }) {
  const { t } = usePrefs()

  const [draft, set] = useState(active)
  const [error, warn] = useState('')
  const update = (key, val) => {
    set((f) => ({ ...f, [key]: val, ...(key === 'brand' ? { model: '' } : {}) }))
    warn('')
  }
  const count = filterCars(cars, draft).length
  function choose(key, options = distinct(cars, key)) {
    return (
      <Select
        key={key}
        label={labels[key]}
        options={options}
        value={draft[key] || ''}
        placeholder={t('Все')}
        onChange={(v) => update(key, v)}
      />
    )
  }
  function amount(key, label, placeholder) {
    return (
      <Field
        type="text"
        inputMode="numeric"
        label={label}
        placeholder={placeholder}
        maxLength={10}
        value={draft[key] || ''}
        onChange={(v) => update(key, v.replace(/[^0-9]/g, ''))}
      />
    )
  }
  function submit(e) {
    e.preventDefault()
    if (draft.min && draft.max && +draft.min > +draft.max)
      return warn('Минимальная цена больше максимальной')
    apply(draft)
    close()
  }
  return (
    <Modal title={priceOnly ? t('Цена, ₸') : t('Все фильтры')} close={close}>
      <form className="stack" onSubmit={submit}>
        {!priceOnly && (
          <>
            <Field
              label={t('Поиск')}
              placeholder={t('Введите марку или модель')}
              value={draft.q || ''}
              maxLength={60}
              onChange={(v) => update('q', v)}
            />
            <div className="pair">
              {choose('brand')}
              {choose(
                'model',
                distinct(
                  cars.filter((c) => !draft.brand || draft.brand === c.brand),
                  'model',
                ),
              )}
            </div>
          </>
        )}
        <div className="pair">
          {amount('min', t('Цена от, ₸'), t('Любая'))}
          {amount('max', t('Цена до, ₸'), t('Любая'))}
        </div>
        {priceOnly ? (
          <div className="chips">
            {[10, 15, 20, 30].map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => {
                  update('min', '')
                  update('max', String(n * 1e6))
                }}
              >
                {t('до')} {n} {t('млн')}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="pair">
              <Select
                label={t('Год от')}
                options={[...new Set(cars.map((c) => String(c.year)))].sort().reverse()}
                value={draft.year || ''}
                placeholder={t('Любой')}
                onChange={(v) => update('year', v)}
              />
              {amount('km', t('Пробег до, км'), t('Любой'))}
            </div>
            <div className="pair">
              {['body', 'fuel', 'transmission', 'drive', 'city'].map((k) => choose(k))}
              {!privateOnly && (
                <Select
                  label={t('Продавец')}
                  placeholder={t('Все')}
                  value={draft.seller || ''}
                  options={[
                    { value: 'private', label: t('Владелец') },
                    { value: 'dealer', label: t('Автосалон') },
                  ]}
                  onChange={(v) => {
                    update('seller', v)
                    if (v === 'private') update('sale', false)
                  }}
                />
              )}
            </div>
          </>
        )}
        {error && (
          <div role="alert" className="error">
            {t(error)}
          </div>
        )}
        <div className="actions form-foot">
          <button
            type="button"
            className="btn soft"
            onClick={() => {
              warn('')
              set(priceOnly ? { ...draft, min: '', max: '' } : {})
            }}
          >
            {t('Сбросить')}
          </button>
          <button className="btn primary">
            <Search size={18} />
            {t('Показать')} {count} {t('авто')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Catalog({ privateOnly = false, f, apply }) {
  const { t } = usePrefs()

  const { cars } = useCatalog()
  const stock = privateOnly ? cars.filter((c) => c.isPrivate) : cars
  const [dialog, setDialog] = useState(null)
  const [limit, setLimit] = useState(12)
  const edit = (patch) => {
    setLimit(12)
    apply({ ...f, ...patch })
  }
  const result = filterCars(stock, f)
  if (sortBy[f.order]) result.sort(sortBy[f.order])
  const reset = () => {
    apply({})
    setLimit(12)
  }
  const extra = {
    q: f.q,
    city: f.city,
    year: f.year && t('от') + ' ' + f.year + ' ' + t('г.'),
    km: f.km && t('до') + ' ' + number(+f.km) + ' ' + t('км'),
    fuel: f.fuel,
    drive: f.drive && t(f.drive),
    transmission: f.transmission,
    seller: f.seller && (f.seller === 'private' ? t('Владелец') : t('Автосалон')),
  }
  const filtered = Object.keys(f).some((k) => k !== 'order' && !!f[k])
  return (
    <main className={privateOnly ? 'wrap owner-list' : 'home'}>
      {!privateOnly ? (
        <Hero
          onOffer={() => {
            setLimit(12)
            apply({ sale: true })
            requestAnimationFrame(() =>
              document
                .getElementById('catalog')
                .scrollIntoView({
                  behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'instant'
                    : 'smooth',
                }),
            )
          }}
        />
      ) : (
        <div className="private-intro between">
          <div>
            <h1>{t('Частные объявления')}</h1>
            <p>{t('Автомобили от владельцев по всему Казахстану')}</p>
          </div>
          <Link to="/sell" className="btn primary">
            <Plus />
            {t('Разместить объявление')}
          </Link>
        </div>
      )}
      <section className={privateOnly ? 'catalog' : 'catalog wrap'} id="catalog">
        <div className="catalog-head">
          <h2>
            {privateOnly ? t('От владельцев') : t('Каталог автомобилей')}
            <span aria-live="polite" className="count">
              {result.length}
            </span>
          </h2>
          <div className="switch">
            {[
              ['', t('Все')],
              ['new', t('Новые')],
              ['used', t('С пробегом')],
            ].map(([val, title]) => (
              <button
                key={val}
                aria-pressed={(f.condition || '') === val}
                onClick={() => edit({ condition: val })}
              >
                {title}
              </button>
            ))}
          </div>
          {!privateOnly && campaign.active && (
            <button
              className="sale-filter"
              aria-pressed={!!f.sale}
              onClick={() =>
                edit({ sale: !f.sale, seller: f.seller === 'private' ? '' : f.seller })
              }
            >
              <Tags size={17} />
              {t('Со скидкой')}
            </button>
          )}
          <div className="order">
            <ArrowDownWideNarrow size={19} />
            <Select
              hideLabel
              label={t('Сортировка')}
              value={f.order || 'default'}
              options={orders}
              onChange={(v) => edit({ order: v })}
            />
          </div>
        </div>
        <div className="filters">
          <div className="city-filter">
            <MapPin size={19} />
            <Select
              hideLabel
              label={t('Город')}
              options={distinct(stock, 'city')}
              placeholder={t('Весь Казахстан')}
              value={f.city || ''}
              onChange={(city) => edit({ city })}
            />
          </div>
          <Select
            label={t('Марка')}
            placeholder={t('Все марки')}
            hideLabel
            value={f.brand || ''}
            onChange={(brand) => edit({ brand, model: '' })}
            options={distinct(stock, 'brand')}
          />
          <Select
            label={t('Модель')}
            placeholder={t('Все модели')}
            hideLabel
            value={f.model || ''}
            onChange={(model) => edit({ model })}
            options={distinct(
              stock.filter((c) => !f.brand || f.brand === c.brand),
              'model',
            )}
          />
          <button className="input-btn" onClick={() => setDialog('price')}>
            <span>{f.min || f.max ? priceLabel(f, t) : t('Цена, ₸')}</span>
            <ChevronDown size={17} />
          </button>
          <Select
            label={t('Тип кузова')}
            placeholder={t('Тип кузова')}
            hideLabel
            value={f.body || ''}
            onChange={(body) => edit({ body })}
            options={distinct(stock, 'body')}
          />
          <button className="btn dark" onClick={() => setDialog('full')}>
            <SlidersHorizontal />
            {t('Все фильтры')}
          </button>
        </div>
        {filtered && (
          <div className="chips active-chips">
            {Object.entries(extra)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <button key={k} onClick={() => edit({ [k]: '' })}>
                  {k === 'q' ? v : t(v)}
                  <X size={15} />
                </button>
              ))}
            <button className="clear" onClick={reset}>
              <X size={15} />
              {t('Сбросить всё')}
            </button>
          </div>
        )}
        {dialog && (
          <Filters
            active={f}
            priceOnly={dialog === 'price'}
            cars={stock}
            privateOnly={privateOnly}
            apply={(d) => {
              setLimit(12)
              apply(d)
            }}
            close={() => setDialog(null)}
          />
        )}
        {result.length ? (
          <>
            <Grid cars={result.slice(0, limit)} />
            {result.length > limit && (
              <button className="btn soft more" onClick={() => setLimit((n) => n + 12)}>
                {t('Показать ещё')} {Math.min(result.length - limit, 12)} {t('авто')}{' '}
                <ChevronDown />
              </button>
            )}
          </>
        ) : (
          <Empty
            title={t('Нет подходящих автомобилей')}
            action={
              <button className="btn primary" onClick={reset}>
                {t('Сбросить фильтры')}
              </button>
            }
          >
            {t('Попробуйте выбрать другой город или увеличить бюджет.')}
          </Empty>
        )}
      </section>
    </main>
  )
}
