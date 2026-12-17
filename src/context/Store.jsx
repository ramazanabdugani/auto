import { usePrefs } from './Preferences'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { cartRows, readCart, parseCatalog } from '../lib/shop'
import { withOffer } from '../lib/sale'
import { LoaderCircle, CircleAlert } from 'lucide-react'

const CatalogContext = createContext(null)
const CartContext = createContext(null)
const ListsContext = createContext(null)
export const useCatalog = () => useContext(CatalogContext)
export const useCart = () => useContext(CartContext)
export const useLists = () => useContext(ListsContext)
const storageKey = 'rom.cart.v1'

function CartProvider({ cars, children }) {
  const [items, setItems] = useState(() => {
    try {
      return readCart(localStorage.getItem(storageKey), cars)
    } catch {
      return []
    }
  })
  const [persistent, setPersistent] = useState(true)
  const rows = useMemo(() => cartRows(items, cars), [items, cars])
  useEffect(() => {
    const saved = rows.filter((row) => !row.car.local).map(({ car, qty }) => ({ id: car.id, qty }))
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved))
    } catch {
      setPersistent(false)
    }
  }, [rows])
  const change = useCallback(
    (id, qty) => {
      const car = cars.find((c) => c.id === id)
      if (!car || !Number.isInteger(qty) || qty < 0 || qty > car.stock) return
      setItems((prev) =>
        !qty
          ? prev.filter((row) => row.id !== id)
          : prev.some((row) => row.id === id)
            ? prev.map((row) => (row.id === id ? { id, qty } : row))
            : [...prev, { id, qty }],
      )
    },
    [cars],
  )
  const clear = useCallback(() => setItems([]), [])
  const value = useMemo(
    () => ({
      rows,
      change,
      clear,
      persistent,
      total: rows.reduce((s, r) => s + r.cost, 0),
      count: rows.reduce((s, r) => s + r.qty, 0),
    }),
    [rows, change, clear, persistent],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

function ListsProvider({ children }) {
  const [favorites, setFavorites] = useState([])
  const [compare, setCompare] = useState([])
  const value = useMemo(
    () => ({
      favorites,
      compare,
      toggle: (list, id) => {
        const update = list === 'compare' ? setCompare : setFavorites
        update((prev) =>
          prev.includes(id)
            ? prev.filter((i) => i !== id)
            : list === 'compare' && prev.length >= 4
              ? prev
              : [...prev, id],
        )
      },
    }),
    [favorites, compare],
  )
  return <ListsContext.Provider value={value}>{children}</ListsContext.Provider>
}

export function Store({ children }) {
  const { t } = usePrefs()

  const [stock, setStock] = useState(null)
  const [reviews, setReviews] = useState({})
  const [ads, setAds] = useState([])
  const [error, setError] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const res = await fetch(import.meta.env.BASE_URL + 'data/cars.json', {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const cars = parseCatalog(await res.json())
        if (!controller.signal.aborted) setStock(cars.map(withOffer))
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])
  const catalog = useMemo(
    () => ({
      cars: [...ads, ...(stock || [])].map((car) =>
        reviews[car.id] ? { ...car, reviews: [reviews[car.id], ...car.reviews] } : car,
      ),
      review: (id, entry) => setReviews((old) => ({ ...old, [id]: entry })),

      post: (car) => setAds((old) => [car, ...old]),
      remove: (id) => {
        setAds((old) => old.filter((c) => c.id !== id))
        setReviews((old) => {
          const copy = { ...old }
          delete copy[id]
          return copy
        })
      },
    }),
    [ads, stock, reviews],
  )
  if (error || stock?.length === 0)
    return (
      <main className="empty">
        <CircleAlert size={38} />
        <h1>{error ? t('Не удалось загрузить каталог') : t('Каталог пока пуст')}</h1>
        <button
          className="btn primary"
          onClick={() => {
            setStock(null)
            setError(false)
            retry((i) => i + 1)
          }}
        >
          {t('Повторить загрузку')}
        </button>
      </main>
    )
  if (!stock)
    return (
      <main className="empty" role="status">
        <LoaderCircle className="spin" />
        {t('Загружаем автомобили…')}
      </main>
    )
  return (
    <CatalogContext.Provider value={catalog}>
      <CartProvider cars={catalog.cars}>
        <ListsProvider>{children}</ListsProvider>
      </CartProvider>
    </CatalogContext.Provider>
  )
}
