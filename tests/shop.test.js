import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  rating,
  videoURL,
  cartRows,
  customerErrors,
  filterCars,
  loan,
  localURL,
  parseCatalog,
  readCart,
} from '../src/lib/shop.js'
const cars = parseCatalog(JSON.parse(readFileSync('public/data/cars.json', 'utf8')))
const first = cars[0]
const id = first.id
test('Уникальные id, карточки и локальные медиа', () => {
  assert.equal(cars.length, 57)
  const photos = new Set(),
    ids = new Set()
  for (const car of cars) {
    assert.ok(car.photos.length >= 5)
    assert.equal(car.photos[0], car.image)
    for (const path of car.photos) {
      assert.ok(existsSync('public/' + path))
      photos.add(readFileSync('public/' + path).toString('base64'))
    }
    ids.add(car.video)
    assert.ok(car.source.includes('/' + car.year + '-'))
    assert.ok(videoURL(car.video).endsWith('?v=' + car.video))
    assert.ok(rating(car) > 0 && rating(car) <= 5)
  }
  assert.equal(photos.size, cars.flatMap((c) => c.photos).length)
  assert.equal(ids.size, cars.length)
  assert.equal(rating({ reviews: [] }), 0)
  assert.equal(rating({ reviews: [{ stars: 4 }, { stars: 5 }] }), 4.5)
  for (const fields of [
    { video: '../hostile' },
    { photos: [] },
    { reviews: [{ author: 'a', text: 'b', stars: 6 }] },
    { source: 'https://motorweek.org.example.org/' },
  ]) {
    assert.throws(() => parseCatalog([{ ...first, ...fields }]))
  }
  assert.throws(() => parseCatalog([first, first]))
  assert.throws(() => parseCatalog([{ ...first, price: -100 }]))
  assert.throws(() => parseCatalog([{ ...first, local: true, photo: 'file.img' }]))
  assert.throws(() => parseCatalog({ cars }))
  assert.deepEqual(parseCatalog([]), [])
})
test('Пути к ресурсам ограничены HTTP(S) и текущей папкой', () => {
  const base = 'https://rom.example/cars/#/cart'
  for (const path of [
    'javascript:alert(1)',
    'data:text/html,',
    'file:///tmp/',
    '//cdn.example/a',
    '../elsewhere',
    '',
    null,
  ]) {
    assert.equal(localURL(path, base), null)
  }
  assert.equal(localURL('images/1.webp', base), 'https://rom.example/cars/images/1.webp')
})
test('Неверное количество, неизвестные id, дубликаты и испорченный JSON', () => {
  for (const raw of ['not json', '{}', 'null', '[null]', '[{}]'])
    assert.deepEqual(readCart(raw, cars), [])
  for (const qty of [-5, 0, 3.2, 'abc', '1', null, 4, 1e20]) {
    assert.deepEqual(readCart(JSON.stringify([{ id, qty }]), cars), [])
  }
  const row = { id, qty: 1 }
  assert.deepEqual(readCart(JSON.stringify([row, row, { id: 'missing', qty: 1 }]), cars), [row])
})
test('Цена в хранилище игнорируется, сумма считается из текущего каталога', () => {
  const saved = readCart(JSON.stringify([{ id, qty: 2, price: 1, cost: 0 }]), cars)
  assert.deepEqual(saved, [{ id, qty: 2 }])
  assert.equal(cartRows(saved, cars)[0].cost, first.price * 2)
  assert.equal(cartRows(saved, [{ ...first, price: 100 }])[0].cost, 200)
})
test('Локальное объявление не восстанавливается из корзины', () => {
  assert.deepEqual(readCart(JSON.stringify([{ id, qty: 1 }]), [{ ...first, local: true }]), [])
})
test('Город, цена, состояние, марка, поиск и продавец работают совместно', () => {
  const found = filterCars(cars, {
    city: first.city,
    condition: 'new',
    brand: first.brand,
    q: first.model.toLowerCase(),
    max: String(first.price),
  })
  assert.equal(found[0].id, id)
  assert.equal(filterCars(cars, { seller: 'private' }).length, 19)
  assert.equal(filterCars(cars, { min: '999999999' }).length, 0)
})
test('Ежемесячный платёж, проценты, первый взнос и нулевая ставка', () => {
  const calc = loan(18990000, 20, 60, 16)
  assert.equal(calc.monthly, 369440)
  assert.equal(calc.down, 3798000)
  assert.equal(calc.interest + 18990000, calc.total)
  assert.deepEqual(loan(12000000, 10, 12, 0), {
    monthly: 900000,
    down: 1200000,
    principal: 10800000,
    interest: 0,
    total: 12000000,
  })
})
test('Проверка имени, казахстанского телефона и города', () => {
  const ok = { name: 'Әли', phone: '+7 (700) 000-00-00', city: 'Алматы' }
  assert.deepEqual(customerErrors(ok), {})
  assert.equal(Object.keys(customerErrors({ name: '1', phone: 'abc', city: '' })).length, 3)
})
