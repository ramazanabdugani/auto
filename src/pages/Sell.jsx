import { usePrefs } from '../context/Preferences'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ImagePlus, X, Video } from 'lucide-react'
import { useCatalog } from '../context/Store'
import { Page, Field, Select } from '../components/UI'
import { cities } from '../lib/shop'

const currentYear = new Date().getFullYear()
const initial = {
  brand: '',
  model: '',
  year: String(currentYear),
  mileage: '',
  price: '',
  city: 'Алматы',
  body: 'Седан',
  fuel: 'Бензин',
  drive: 'Передний',
  transmission: 'Автомат',
  power: '',
  liters: '',
  color: '',
  description: '',
}
const choices = {
  city: cities,
  body: [
    'Седан',
    'Хэтчбек',
    'Кроссовер',
    'Внедорожник',
    'Пикап',
    'Купе',
    'Лифтбек',
    'Универсал',
    'Минивэн',
    'Кабриолет',
  ],
  fuel: ['Бензин', 'Гибрид', 'Дизель', 'Электро', 'Газ'],
  drive: ['Передний', 'Полный', 'Задний'],
  transmission: ['Автомат', 'Механика', 'Робот', 'Вариатор', 'Редуктор'],
}
export default function Sell({ reset }) {
  const { t } = usePrefs()

  const [form, set] = useState(initial)
  const [error, warn] = useState('')
  const [photos, save] = useState([])
  const [video, setVideo] = useState('')
  const [busy, loading] = useState(false)
  const upload = useRef(new Set())
  function discard(url) {
    URL.revokeObjectURL(url)
    upload.current.delete(url)
  }
  const { post } = useCatalog()
  const go = useNavigate()
  useEffect(
    () => () => {
      upload.current.forEach((url) => URL.revokeObjectURL(url))
    },
    [],
  )
  const change = (key) => (val) => {
    warn('')
    set((f) => ({
      ...f,
      [key]: val,
      ...(key === 'fuel'
        ? val === 'Электро'
          ? { liters: '', transmission: 'Редуктор' }
          : { transmission: 'Автомат' }
        : {}),
    }))
  }
  const field = (key, label, placeholder, extra = {}) => (
    <Field
      label={label}
      placeholder={placeholder}
      maxLength={25}
      value={form[key]}
      onChange={change(key)}
      required
      {...extra}
    />
  )
  const numeric = (key, label, hint, min, max, step = 1) =>
    field(key, label, hint, { type: 'number', min, max, step })
  const select = (key, label) => (
    <Select label={label} options={choices[key]} value={form[key]} onChange={change(key)} />
  )
  async function addPhoto(event) {
    const files = Array.from(event.target.files)
    event.target.value = ''
    if (!files.length) return
    warn('')
    if (photos.length + files.length > 10) return warn('Можно добавить до 10 фотографий.')
    if (
      files.some(
        (f) =>
          f.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(f.type),
      )
    )
      return warn('Выберите JPG, PNG или WebP до 5 МБ на фото.')
    loading(true)
    const urls = files.map((file) => URL.createObjectURL(file))
    urls.forEach((url) => upload.current.add(url))
    try {
      for (const url of urls) {
        const image = new Image()
        image.src = url
        await image.decode()
        if (image.width * image.height > 32000000) throw new Error()
      }
      save((items) => [...items, ...urls])
    } catch {
      urls.forEach(discard)
      warn('Проверьте, что фото открываются и не превышают 32 Мп.')
    } finally {
      loading(false)
    }
  }
  function addVideo(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (
      !['video/mp4', 'video/webm'].includes(file.type) ||
      !file.size ||
      file.size > 150 * 1024 * 1024
    )
      return warn('Нужно видео MP4 или WebM до 150 МБ.')
    warn('')
    if (video) discard(video)
    const url = URL.createObjectURL(file)
    upload.current.add(url)
    setVideo(url)
  }
  function submit(event) {
    event.preventDefault()
    if (
      ['brand', 'model', 'color'].some(
        (key) => !form[key].trim() || !/^([\p{L}\d][\p{L}\d .-]*)$/u.test(form[key].trim()),
      )
    )
      return warn('Для марки, модели и цвета используйте буквы, цифры, дефис, точку и пробел')
    if (form.description.trim().length < 10)
      return warn('Расскажите об автомобиле хотя бы в 10 символах')
    if (busy) return
    if (photos.length < 4) return warn('Добавьте хотя бы 4 фотографии автомобиля.')
    const car = {
      ...form,
      id: 'local-' + crypto.getRandomValues(new Uint32Array(4)).join('-'),
      brand: form.brand.trim(),
      model: form.model.trim(),
      color: form.color.trim(),
      description: form.description.trim(),
      year: +form.year,
      price: +form.price,
      power: +form.power,
      mileage: +form.mileage,
      stock: 1,
      photos,
      video,
      reviews: [],
      local: true,
      isPrivate: true,
    }
    upload.current.clear()
    post(car)
    reset()
    go('/car/' + car.id, { replace: true })
  }
  return (
    <Page
      title={t('Продать авто')}
      subtitle={t(
        'Объявление увидите только вы в этой вкладке. После обновления страницы оно исчезнет. Не указывайте личные данные. Изображения и видео остаются на вашем устройстве.',
      )}
    >
      <form className="split" onSubmit={submit}>
        <div className="stack">
          <h2>{t('Об автомобиле')}</h2>
          <div className="pair">
            {field('brand', t('Марка'), 'Toyota')}
            {field('model', t('Модель'), 'Camry')}
            {numeric('year', t('Год выпуска'), '2022', 1950, currentYear)}
            {numeric('mileage', t('Пробег, км'), '35 000', 0, 3000000)}
            {select('body', t('Тип кузова'))}
            {field('color', t('Цвет'), t('Белый'))}
            {select('fuel', t('Топливо'))}
            {select('drive', t('Привод'))}
            {form.fuel !== 'Электро' && (
              <>
                {numeric('liters', t('Объём двигателя, л'), '2.5', 0.1, 16, 0.1)}
                {select('transmission', t('Коробка передач'))}
              </>
            )}
            {numeric('power', t('Мощность, л.с.'), '200', 1, 3000)}
            {select('city', t('Город'))}
          </div>
          <label className="field">
            {t('Описание')}
            <textarea
              value={form.description}
              minLength={10}
              maxLength={900}
              placeholder={t('Состояние и особенности автомобиля')}
              required
              onChange={(e) => change('description')(e.target.value)}
            />
          </label>
        </div>
        <div className="panel stack">
          <h2>{t('Фото и видео')}</h2>
          <p className="caption">
            {t(
              'Добавьте 4–10 снимков. Покажите машину спереди, сбоку, сзади и внутри. Нажмите на миниатюру, чтобы сделать её обложкой.',
            )}
          </p>
          {photos.length > 0 && (
            <div className="uploads">
              {photos.map((url, i) => (
                <div key={url}>
                  <button
                    type="button"
                    aria-label={t('Сделать обложкой фото') + ' ' + (i + 1)}
                    aria-pressed={i === 0}
                    onClick={() => save([url, ...photos.filter((p) => p !== url)])}
                  >
                    <img src={url} alt={t('Фото') + ' ' + (i + 1)} />
                  </button>
                  <button
                    type="button"
                    aria-label={t('Убрать фото') + ' ' + (i + 1)}
                    onClick={() => {
                      discard(url)
                      save(photos.filter((p) => p !== url))
                    }}
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <label className="upload">
            <ImagePlus size={28} />
            {busy ? t('Проверяем фото…') : t('Добавить фото ·') + ' ' + photos.length + '/10'}
            <small>{t('JPG, PNG или WebP до 5 МБ')}</small>
            <input
              aria-label={t('Фото автомобиля')}
              type="file"
              multiple
              disabled={busy || photos.length >= 10}
              accept="image/jpeg,image/png,image/webp"
              onChange={addPhoto}
            />
          </label>
          {video ? (
            <>
              <video
                className="own-clip"
                controls
                playsInline
                src={video}
                onError={() => {
                  discard(video)
                  setVideo('')
                  warn('Браузер не смог воспроизвести этот файл. Выберите другой ролик.')
                }}
              />
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  discard(video)
                  setVideo('')
                }}
              >
                {t('Убрать видео')}
              </button>
            </>
          ) : (
            <label className="upload video-upload">
              <Video size={26} />
              {t('Добавить видео · по желанию')}
              <small>{t('MP4 или WebM до 150 МБ')}</small>
              <input
                aria-label={t('Видео автомобиля')}
                type="file"
                accept="video/mp4,video/webm"
                onChange={addVideo}
              />
            </label>
          )}
          {numeric('price', t('Цена, ₸'), '12 500 000', 100000, 999999999)}
          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}
          <button className="btn primary" disabled={busy}>
            {t('Разместить объявление')}
          </button>
        </div>
      </form>
    </Page>
  )
}
