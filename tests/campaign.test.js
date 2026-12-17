import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseCatalog, cartRows, filterCars, loan } from '../src/lib/shop.js'
import { campaign, withOffer, savedTotal } from '../src/lib/sale.js'

const raw = parseCatalog(JSON.parse(readFileSync('public/data/cars.json', 'utf8')))
const cars = raw.map(withOffer)
const m5 = cars.find((car) => car.id === 'car-171')
const lexus = cars.find((car) => car.id === 'car-263')

test('Акция применяется один раз и только к машинам салона', () => {
  const eligible = cars.filter((car) => !car.isPrivate)
  const discounted = filterCars(cars, { sale: true })
  assert.equal(eligible.length, 38)
  assert.equal(discounted.length, campaign.active ? 38 : 0)
  for (const [i, car] of cars.entries()) {
    assert.equal(raw[i].price, car.listPrice)
    assert.equal(
      car.discount,
      car.isPrivate || !campaign.active ? 0 : Math.round((car.listPrice * campaign.percent) / 100),
    )
    assert.equal(car.price + car.discount, car.listPrice)
    assert.deepEqual(withOffer(car), car)
  }
  assert.equal(withOffer({ price: 500001, local: true }).price, 500001)
  assert.equal(lexus.price, 57900000)
  assert.throws(() => parseCatalog([{ ...raw[0], discount: 5 }]))
  assert.throws(() => parseCatalog([{ ...raw[0], listPrice: 3000 }]))
})

test('Фильтр цены, смешанная корзина и кредит учитывают скидку', () => {
  const rows = cartRows(
    [
      { id: m5.id, qty: 2 },
      { id: lexus.id, qty: 1 },
    ],
    cars,
  )
  const total = rows.reduce((sum, row) => sum + row.cost, 0)
  assert.equal(total + savedTotal(rows), m5.listPrice * 2 + lexus.listPrice)
  if (campaign.active && campaign.percent === 30) {
    assert.equal(m5.price, 62930000)
    assert.equal(filterCars([m5], { max: '62930000', sale: true }).length, 1)
    assert.equal(filterCars([m5], { max: '62929999' }).length, 0)
    assert.equal(total, 183760000)
    assert.equal(savedTotal(rows), 53940000)
    assert.equal(loan(m5.price).down, 12586000)
    assert.equal(loan(m5.price).monthly, 1224268)
  }
})

test('Оба словаря перевода охватывают характеристики, описания и примеры отзывов', () => {
  const [kk, en] = ['kk', 'en'].map((lang) =>
    JSON.parse(readFileSync('src/lib/' + lang + '.json', 'utf8')),
  )
  assert.deepEqual(Object.keys(kk).sort(), Object.keys(en).sort())
  for (const car of cars) {
    const keys = [
      car.city,
      car.fuel,
      car.body,
      car.color,
      car.transmission,
      car.drive,
      car.description,
      ...car.reviews.map((r) => r.text),
    ]
    for (const key of keys) assert.ok(kk[key] && en[key], key)
  }
})
