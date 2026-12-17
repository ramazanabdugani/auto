const format = new Intl.NumberFormat('ru-RU')
export const number = (n) => format.format(n)
export const money = (n) => number(n) + ' ₸'
export const nameOf = (car) => car.brand + ' ' + car.model
export const engine = (car) => (car.liters ? car.liters + ' л' : 'Электро')
export const cities = [
  'Алматы',
  'Астана',
  'Шымкент',
  'Караганда',
  'Актобе',
  'Атырау',
  'Павлодар',
  'Тараз',
  'Семей',
  'Костанай',
  'Усть-Каменогорск',
  'Кызылорда',
  'Туркестан',
  'Актау',
  'Уральск',
  'Кокшетау',
  'Петропавловск',
  'Талдыкорган',
]
export const videoURL = (id) => 'https://www.youtube.com/watch?v=' + id
export function rating(car) {
  const all = car.reviews
  return all.length ? all.reduce((sum, item) => sum + item.stars, 0) / all.length : 0
}
export function loan(total, percent = 20, months = 60, rate = 16) {
  const down = Math.round((total * percent) / 100)
  const principal = total - down,
    r = rate / 1200
  const monthly = r ? (principal * r) / (1 - (1 + r) ** -months) : principal / months
  const paid = Math.round(monthly * months)
  return {
    down,
    principal,
    monthly: Math.round(monthly),
    interest: paid - principal,
    total: paid + down,
  }
}

export function localURL(path, base) {
  if (typeof path !== 'string' || !path) return null
  try {
    const root = new URL('./', base),
      url = new URL(path, root)
    return ['http:', 'https:'].includes(url.protocol) &&
      url.origin === root.origin &&
      !url.username &&
      !url.password &&
      url.pathname.startsWith(root.pathname)
      ? url.href
      : null
  } catch {
    return null
  }
}
export function parseCatalog(raw) {
  if (!Array.isArray(raw)) throw new Error('Ожидался список автомобилей')
  const ids = new Set(),
    videos = new Set()
  for (const c of raw) {
    if (
      !c ||
      typeof c.id !== 'string' ||
      'local' in c ||
      'photo' in c ||
      'listPrice' in c ||
      'discount' in c ||
      !/^car-[\w-]+$/.test(c.id) ||
      ids.has(c.id) ||
      ![
        'brand',
        'model',
        'body',
        'city',
        'color',
        'transmission',
        'fuel',
        'drive',
        'description',
        'image',
        'liters',
        'video',
      ].every((k) => typeof c[k] === 'string') ||
      !['price', 'stock', 'power', 'year', 'mileage'].every(
        (k) => Number.isSafeInteger(c[k]) && c[k] >= 0,
      ) ||
      c.price < 1 ||
      c.stock < 1 ||
      typeof c.isPrivate !== 'boolean' ||
      !Array.isArray(c.photos) ||
      c.photos.length < 5 ||
      new Set(c.photos).size !== c.photos.length ||
      c.image !== c.photos[0] ||
      !c.photos.every((p) => typeof p === 'string' && /^images\/[\w-]+\.webp$/.test(p)) ||
      !/^[a-zA-Z0-9_-]{11}$/.test(c.video) ||
      videos.has(c.video) ||
      typeof c.source !== 'string' ||
      !/^https:\/\/motorweek\.org\/road-tests\/[a-z0-9-]+\/$/.test(c.source) ||
      !Array.isArray(c.reviews) ||
      !c.reviews.every(
        (r) =>
          r &&
          !r.mine &&
          typeof r.author === 'string' &&
          typeof r.text === 'string' &&
          Number.isInteger(r.stars) &&
          r.stars >= 1 &&
          r.stars <= 5,
      )
    )
      throw new Error('Проверьте поля в каталоге')
    ids.add(c.id)
    videos.add(c.video)
  }
  return raw
}
export function readCart(text, cars) {
  try {
    const entries = JSON.parse(text)
    if (!Array.isArray(entries)) return []
    const seen = new Set()
    const clean = []
    for (const row of entries) {
      const item = cars.find((c) => c.id === row?.id && !c.local)
      if (
        !item ||
        seen.has(item.id) ||
        !Number.isInteger(row.qty) ||
        row.qty < 1 ||
        row.qty > item.stock
      )
        continue
      clean.push({ id: item.id, qty: row.qty })
      seen.add(item.id)
    }
    return clean
  } catch {
    return []
  }
}
export function cartRows(items, cars) {
  return items.flatMap(({ id, qty }) => {
    const car = cars.find((c) => c.id === id)
    return car && Number.isInteger(qty) && qty > 0 && qty <= car.stock
      ? [{ car, qty, cost: car.price * qty }]
      : []
  })
}
export function filterCars(cars, f) {
  const query = f.q?.trim().toLowerCase() || ''
  return cars.filter(
    (c) =>
      (!query || nameOf(c).toLowerCase().includes(query)) &&
      (!f.sale || c.discount > 0) &&
      (!f.condition || (f.condition === 'new' ? c.mileage === 0 : c.mileage > 0)) &&
      (!f.seller || (f.seller === 'private' ? c.isPrivate : !c.isPrivate)) &&
      (!f.min || c.price >= Number(f.min)) &&
      (!f.max || c.price <= Number(f.max)) &&
      (!f.year || c.year >= Number(f.year)) &&
      (!f.km || c.mileage <= Number(f.km)) &&
      ['brand', 'model', 'city', 'fuel', 'drive', 'body', 'transmission'].every(
        (k) => !f[k] || c[k] === f[k],
      ),
  )
}
export function customerErrors(fields) {
  const errors = {}
  if (
    !/^\p{L}[\p{L} '\u2019-]{1,59}$/u.test(fields.name.trim()) ||
    fields.name.trim().replace(/[^\p{L}]/gu, '').length < 2
  )
    errors.name = 'Введите имя, минимум две буквы'
  if (
    !/^\+?[\d() -]+$/.test(fields.phone) ||
    !/^[78][67]\d{9}$/.test(fields.phone.replace(/\D/g, ''))
  )
    errors.phone = 'Укажите 11 цифр, начиная с +7 7 или +7 6'
  if (!cities.includes(fields.city)) errors.city = 'Выберите город'
  return errors
}
