import { usePrefs } from '../context/Preferences'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Minus, Plus, Printer, ShieldCheck, Trash2, CircleCheck } from 'lucide-react'
import { useCart } from '../context/Store'
import { cities, customerErrors, loan, money, nameOf } from '../lib/shop'
import { Page, Empty, Picture, Field, Select, Modal } from '../components/UI'
import Finance, { Breakdown } from '../components/Finance'
import { Quiz } from './Safety'

import { savedTotal } from '../lib/sale'
function Discount({ total, saved }) {
  const { t } = usePrefs()

  if (!saved) return null
  return (
    <div className="summary-prices">
      <div className="between">
        <span>{t('До скидки')}</span>
        <span>{money(total + saved)}</span>
      </div>
      <div className="between">
        <span>{t('Новогодняя скидка')}</span>
        <strong>−{money(saved)}</strong>
      </div>
    </div>
  )
}
const methods = ['Наличные', 'Перевод', 'Кредит']
function Items({ rows, edit }) {
  const { t } = usePrefs()

  return (
    <div className="cart-list">
      {rows.map(({ car, qty, cost }) => (
        <div className="cart-row" key={car.id}>
          <Picture car={car} />
          <div className="stack small-gap">
            <Link to={'/car/' + car.id}>
              <strong>{nameOf(car)}</strong>
            </Link>
            <span className="caption">
              {car.year} · {t(car.city)} · {car.local ? car.color : t(car.color)}
            </span>
            {edit ? (
              <div className="quantity">
                {car.stock > 1 ? (
                  <>
                    <button
                      aria-label={t('Уменьшить')}
                      disabled={qty === 1}
                      onClick={() => edit(car.id, qty - 1)}
                    >
                      <Minus />
                    </button>
                    {qty}
                    <button
                      aria-label={t('Увеличить')}
                      disabled={qty >= car.stock}
                      onClick={() => edit(car.id, qty + 1)}
                    >
                      <Plus />
                    </button>
                  </>
                ) : (
                  <span>{t('1 шт.')}</span>
                )}
                <button
                  aria-label={t('Удалить') + ' ' + nameOf(car)}
                  onClick={() => edit(car.id, 0)}
                >
                  <Trash2 />
                </button>
              </div>
            ) : (
              <span>
                {qty} × {money(car.price)}
              </span>
            )}
          </div>
          <div className="row-cost">
            {car.discount > 0 && <del>{money(car.listPrice * qty)}</del>}
            <b>{money(cost)}</b>
          </div>
        </div>
      ))}
    </div>
  )
}
export function Cart() {
  const { t } = usePrefs()

  const { rows, change, total, count, persistent } = useCart()
  return (
    <Page title={t('Корзина')}>
      {!count ? (
        <Empty title={t('Корзина пока пуста')} />
      ) : (
        <div className="split">
          <div>
            {!persistent && (
              <p className="notice">
                {t('Хранилище отключено. Корзина доступна до обновления страницы.')}
              </p>
            )}
            {rows.some((r) => r.car.local) && (
              <p className="notice">
                {t('Ваши объявления в корзине исчезнут после обновления страницы.')}
              </p>
            )}
            <Items rows={rows} edit={change} />
            <Link className="btn outline" to="/">
              {t('Продолжить выбор')}
            </Link>
          </div>
          <div className="stack panel">
            <h2>{t('Ваш заказ')}</h2>
            <Discount total={total} saved={savedTotal(rows)} />
            <Breakdown
              rows={[
                [t('Автомобили'), count + ' ' + t('шт.')],
                [t('Итого'), money(total)],
              ]}
            />
            <Link to="/checkout" className="btn primary">
              {t('Оформить заказ')}
            </Link>
            <p className="caption">
              {t('Можно выбрать наличные, банковский перевод или автокредит.')}
            </p>
            <Link to="/safety" className="text-btn">
              <ShieldCheck />
              {t('Безопасность покупателя')}
            </Link>
          </div>
        </div>
      )}
    </Page>
  )
}

export function Checkout({ complete, terms, update, creditSelected }) {
  const { t } = usePrefs()

  const { rows, total, count, clear } = useCart()
  const [fields, set] = useState({ name: '', phone: '', city: '' })
  const [errors, warn] = useState({})
  const [method, pick] = useState(creditSelected ? 'Кредит' : methods[0])
  const [show, open] = useState(false)
  const go = useNavigate()
  function change(k, v) {
    set({ ...fields, [k]: v })
    warn({ ...errors, [k]: '' })
  }
  function submit(e) {
    e.preventDefault()
    const check = customerErrors(fields)
    warn(check)
    if (Object.keys(check).length) return
    const credit =
      method === 'Кредит'
        ? { ...terms, ...loan(total, terms.percent, terms.months, terms.rate) }
        : null
    const stamp = new Date()
    const order = {
      id: 'RC-' + stamp.getTime().toString(36).toUpperCase(),
      date: stamp.toLocaleDateString('ru-RU'),
      rows: rows.map(({ car, qty, cost }) => ({
        id: car.id,
        title: nameOf(car) + ' · ' + car.year,
        price: car.price,
        qty,
        cost,
      })),
      total,
      saved: savedTotal(rows),
      credit,
      method,
      city: fields.city,
      paid: false,
    }
    complete(order)
    clear()
    go('/invoice', { replace: true })
  }
  if (!count)
    return (
      <Page title={t('Оформление заказа')}>
        <Empty title={t('Корзина пуста')} />
      </Page>
    )
  return (
    <Page title={t('Оформление заказа')}>
      <form noValidate autoComplete="off" onSubmit={submit} className="split">
        <div className="stack">
          <h2>{t('Покупатель')}</h2>
          <p className="caption">
            {t(
              'Только для демонстрации. Используйте вымышленные данные. Имя и телефон не попадут в счёт.',
            )}
          </p>
          <div className="pair">
            <Field
              label={t('Имя')}
              placeholder={t('Аян')}
              value={fields.name}
              maxLength={60}
              error={errors.name}
              onChange={(v) => change('name', v)}
            />
            <Field
              label={t('Телефон')}
              placeholder="+7 700 000 00 00"
              value={fields.phone}
              maxLength={20}
              type="tel"
              error={errors.phone}
              onChange={(v) => change('phone', v)}
            />
          </div>
          <div>
            <Select
              label={t('Город получения')}
              options={cities}
              value={fields.city}
              placeholder={t('Выберите город')}
              onChange={(v) => change('city', v)}
            />
            {errors.city && <small className="error">{t(errors.city)}</small>}
          </div>
          <h2>{t('Способ оплаты')}</h2>
          <div className="methods">
            {methods.map((m) => (
              <button
                className="btn"
                key={m}
                type="button"
                aria-pressed={method === m}
                onClick={() => pick(m)}
              >
                {t(m)}
                {method === m && <Check />}
              </button>
            ))}
          </div>
          {method === 'Кредит' ? (
            <Finance total={total} terms={terms} update={update} />
          ) : (
            <p>
              {method === 'Наличные'
                ? t('Оплата при получении автомобиля в салоне.')
                : t('Сформируйте учебный счёт для безналичной оплаты.')}
            </p>
          )}
          <button type="button" className="text-btn" onClick={() => open(true)}>
            <ShieldCheck />
            {t('Как проверить письмо об оплате?')}
          </button>
        </div>
        <div className="panel stack">
          <div className="between">
            <h2>{t('Ваш заказ')}</h2>
            <Link to="/cart" className="text-btn">
              {t('Изменить')}
            </Link>
          </div>
          <Breakdown
            rows={rows.map((r) => [
              nameOf(r.car) + ' · ' + r.car.year + ' × ' + r.qty,
              money(r.cost),
              r.car.id,
            ])}
          />
          <Discount total={total} saved={savedTotal(rows)} />
          <div className="between">
            <b>{t('Стоимость')}</b>
            <strong>{money(total)}</strong>
          </div>
          {method === 'Кредит' && (
            <div className="between">
              <b>{t('Первый взнос')}</b>
              <strong>{money(loan(total, terms.percent, terms.months, terms.rate).down)}</strong>
            </div>
          )}
          <button className="btn primary">{t('Сформировать счёт')}</button>
          {Object.values(errors).some(Boolean) && (
            <small className="error" role="alert">
              {t('Проверьте поля покупателя.')}
            </small>
          )}
          <p className="caption">
            {t(
              'Деньги не списываются. Заказ и счёт доступны в этой вкладке до перезагрузки или следующего заказа.',
            )}
          </p>
        </div>
      </form>
      {show && (
        <Modal title={t('Безопасность покупателя')} close={() => open(false)}>
          <Quiz />
        </Modal>
      )}
    </Page>
  )
}

export function Invoice({ order, update }) {
  const { t } = usePrefs()

  if (!order)
    return (
      <Page title={t('Счёт')}>
        <Empty title={t('Активного счёта нет')}>{t('Сформируйте новый счёт из корзины.')}</Empty>
      </Page>
    )
  const { id, date, rows, method, total, credit, city, paid } = order
  return (
    <Page title={t('Счёт на оплату')}>
      <article className="panel receipt stack">
        <div className="between wrap-row">
          <h2>Rom.cars</h2>
          <span className="stamp">{t('Учебный счёт')}</span>
        </div>
        <h3>
          № {id} {t('от')} {date}
        </h3>
        <p>
          {t('Получение в г.')} {t(city)} · {t(method)}
        </p>
        {rows.map((row) => (
          <div className="between line" key={row.id}>
            <div>
              <b>{row.title}</b>
              <p>
                {row.qty} × {money(row.price)}
              </p>
            </div>
            <strong>{money(row.cost)}</strong>
          </div>
        ))}
        <Discount total={total} saved={order.saved} />
        <div className="between wrap-row">
          <h3>{t('Стоимость авто')}</h3>
          <h2>{money(total)}</h2>
        </div>
        {credit && (
          <Breakdown
            rows={[
              [t('Первый взнос'), money(credit.down)],
              [t('Сумма кредита'), money(credit.principal)],
              [
                t('Срок и ставка'),
                credit.months + ' ' + t('мес. ·') + ' ' + credit.rate + t('% годовых'),
              ],
              [t('Ежемесячный платёж'), money(credit.monthly)],
              [t('Переплата'), money(credit.interest)],
              [t('Итого с процентами'), money(credit.total)],
            ]}
          />
        )}
        <h3>
          {paid ? t('Внесено') : t('К оплате')} · {money(credit ? credit.down : total)}
        </h3>
        <p>
          {t(
            'Имитация оплаты. Документ не имеет юридической силы. Реальные переводы и списания не выполняются.',
          )}
        </p>
        {paid && (
          <div role="status" className="inline success">
            <CircleCheck />
            {credit ? t('Первый взнос принят') : t('Оплата подтверждена')} {t('· демо')}
          </div>
        )}
        <div className="actions wrap-row">
          {!paid && (
            <button className="btn primary" onClick={() => update({ ...order, paid: true })}>
              {credit ? t('Внести первый взнос') : t('Оплатить')} {t('· демо')}
            </button>
          )}
          <button className="btn soft" onClick={() => window.print()}>
            <Printer />
            {t('Печать / PDF')}
          </button>
          <Link className="text-btn" to="/">
            {t('В каталог')}
          </Link>
        </div>
      </article>
    </Page>
  )
}
