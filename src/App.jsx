import { usePrefs } from './context/Preferences'
import Settings from './components/Settings'
import { defaults } from './components/Finance'
import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  ChartNoAxesColumn,
  MapPin,
  ChevronDown,
  Menu,
  Heart,
  ShoppingCart,
  Plus,
  ShieldCheck,
  Check,
} from 'lucide-react'
import { useCart, useCatalog, useLists } from './context/Store'
import { Empty, Modal } from './components/UI'
import Catalog from './pages/Catalog'
import { Car, Collection, Credit, Drives } from './pages/Showroom'
import Sell from './pages/Sell'
import { Cart, Checkout, Invoice } from './pages/Purchase'
import Safety from './pages/Safety'

function Logo() {
  const { t } = usePrefs()

  return (
    <Link className="logo" to="/" aria-label={t('Rom.cars — главная')}>
      <img width="43" height="32" alt="" src="./mark.svg" />
      Rom<span>.</span>cars
    </Link>
  )
}

function Header({ city, pick }) {
  const { t } = usePrefs()

  const [menu, open] = useState(null)
  const { count } = useCart()
  const { favorites, compare } = useLists()
  const { cars } = useCatalog()
  const { pathname } = useLocation()
  const go = useNavigate()
  useEffect(() => open(null), [pathname])
  const close = () => open(null)
  const choices = [...new Set(cars.map((c) => c.city))].sort((a, b) => a.localeCompare(b, 'ru'))
  const nav = (
    <nav>
      <NavLink to="/" end onClick={close}>
        {t('Каталог')}
      </NavLink>
      <NavLink to="/private" onClick={close}>
        {t('Частные авто')}
      </NavLink>
      <NavLink to="/credit" onClick={close}>
        {t('Автокредит')}
      </NavLink>
      <NavLink to="/drives" onClick={close}>
        {t('Тест-драйвы')}
      </NavLink>
    </nav>
  )
  const location = (
    <button className="location" onClick={() => open('city')}>
      <MapPin size={18} />
      {t(city || 'Казахстан')}
      <ChevronDown size={15} />
    </button>
  )
  return (
    <header>
      <div className="wrap bar">
        <Logo />
        {nav}
        <div className="right">
          <Settings />
          <div className="tools">
            {[
              [ChartNoAxesColumn, 'Сравнение', 'compare', compare.length],
              [Heart, 'Избранное', 'favorites', favorites.length],
              [ShoppingCart, 'Корзина', 'cart', count],
            ].map(([Icon, label, route, n]) => (
              <NavLink
                key={label}
                to={'/' + route}
                title={t(label)}
                className="icon tool"
                aria-label={t(label)}
              >
                <Icon />
                {n > 0 && <small>{n}</small>}
              </NavLink>
            ))}
          </div>
          <Link className="btn primary sell" to="/sell">
            <Plus />
            {t('Продать авто')}
          </Link>
          <button
            className="icon mobile-menu"
            aria-label={t('Открыть меню')}
            onClick={() => open('nav')}
          >
            <Menu />
          </button>
        </div>
      </div>
      {menu === 'nav' && (
        <Modal title={t('Меню')} close={close}>
          <div className="mobile-nav">
            {location}
            {nav}
            <Link to="/favorites" onClick={close}>
              {t('Избранное')}
            </Link>
            <Link to="/compare" onClick={close}>
              {t('Сравнение')}
            </Link>
            <Link className="btn primary" to="/sell" onClick={close}>
              <Plus />
              {t('Продать авто')}
            </Link>
            <Link to="/safety">{t('Безопасность покупателя')}</Link>
          </div>
        </Modal>
      )}
      {menu === 'city' && (
        <Modal title={t('Город поиска')} close={close}>
          <div className="city-list">
            {['', ...choices].map((name) => (
              <button
                className="between"
                key={name}
                onClick={() => {
                  pick(name)
                  close()
                  if (!['/', '/private'].includes(pathname)) go('/')
                }}
              >
                {t(name || 'Весь Казахстан')}
                {(city || '') === name && <Check />}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </header>
  )
}

export default function App() {
  const { t } = usePrefs()

  const [catalog, setCatalog] = useState({})
  const [owner, setOwner] = useState({})
  const [order, setOrder] = useState(null)
  const [terms, update] = useState(defaults)
  const [creditSelected, selectCredit] = useState(false)
  const { pathname } = useLocation()
  const isOwner = pathname === '/private'
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  function pick(city) {
    setCatalog((f) => ({ ...f, city }))
    setOwner((f) => ({ ...f, city }))
  }
  return (
    <>
      <Header city={(isOwner ? owner : catalog).city} pick={pick} />
      <Routes>
        <Route index element={<Catalog key="all" f={catalog} apply={setCatalog} />} />
        <Route
          path="/private"
          element={<Catalog key="owner" privateOnly f={owner} apply={setOwner} />}
        />
        <Route path="/car/:id" element={<Car />} />
        <Route path="/drives" element={<Drives />} />
        <Route
          path="/credit/:id?"
          element={<Credit terms={terms} update={update} selectCredit={selectCredit} />}
        />
        <Route path="/favorites" element={<Collection />} />
        <Route path="/compare" element={<Collection compare />} />
        <Route
          path="/sell"
          element={
            <Sell
              reset={() => {
                setCatalog({})
                setOwner({})
              }}
            />
          }
        />
        <Route path="/cart" element={<Cart />} />
        <Route
          path="/checkout"
          element={
            <Checkout
              complete={(o) => {
                setOrder(o)
                selectCredit(false)
              }}
              terms={terms}
              update={update}
              creditSelected={creditSelected}
            />
          }
        />
        <Route path="/invoice" element={<Invoice order={order} update={setOrder} />} />
        <Route path="/safety" element={<Safety />} />
        <Route path="*" element={<Empty title={t('Страница не найдена')} />} />
      </Routes>
      <footer>
        <div className="wrap">
          <div className="between foot-main">
            <Logo />
            <Link to="/safety">
              <ShieldCheck />
              {t('Безопасность покупателя')}
            </Link>
            {order && <Link to="/invoice">{t('Последний счёт')}</Link>}
            <Link to="/sell">{t('Продать авто')}</Link>
            <Link to="/private">{t('Частные объявления')}</Link>
          </div>
          <div className="between foot-note">
            <span>{t('© 2026 Rom.cars · Казахстан')}</span>
            <span>{t('Учебный автосалон. Цены условные, оплата имитируется.')}</span>
          </div>
        </div>
      </footer>
    </>
  )
}
