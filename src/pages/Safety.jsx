import { usePrefs } from '../context/Preferences'
import { useState } from 'react'
import { Mail, RotateCcw, ShieldCheck } from 'lucide-react'
import { Page } from '../components/UI'

const cases = [
  [
    'Срочно подтвердите бронь',
    'info@rom-cars.example',
    'До отмены заказа осталось 15 минут. Чтобы сохранить цену, переведите задаток по номеру телефона менеджера.',
    'Торопят с переводом частному лицу. Домен отличается от rom.example. Не переводите деньги и проверьте заказ через сам каталог.',
  ],
  [
    'Счёт готов',
    'orders@rom.example',
    'Учебный счёт сформирован. Проверьте сумму во вкладке с вашим заказом. Отвечать на это сообщение не нужно.',
    'Нет запроса денег или данных, нет ссылки. Откройте магазин самостоятельно. Даже знакомый адрес сам по себе ничего не гарантирует.',
    true,
  ],
  [
    'Одобрение автокредита',
    'credit@rom.example',
    'Для завершения проверки продиктуйте нашему специалисту одноразовый код из сообщения.',
    'Одноразовый код подтверждает действие владельца. Не передавайте его даже сотруднику. Адрес отправителя можно подделать.',
  ],
  [
    'Вам положен возврат',
    'bonus@rom.example.refund.example',
    'Для зачисления скидки введите реквизиты карты и защитный код на странице возврата.',
    'Основной домен здесь refund.example. Для получения перевода не нужен защитный код карты. Закройте письмо.',
  ],
  [
    'Изменение договора',
    'docs@rom.example',
    'Скачайте файл Договор.pdf.exe и запустите его для проверки пробега.',
    'Последнее расширение .exe означает программу. Не запускайте вложение, запросите документ через проверенный канал.',
  ],
  [
    'Смена платёжных данных',
    'manager@pay-rom.example',
    'Прежний счёт недействителен. Оплатите покупку по новому QR-коду из вложения, без сверки в салоне.',
    'Получатель платежа может быть подменён. Проверьте изменение реквизитов через независимый контакт продавца.',
  ],
  [
    'Памятка перед поездкой',
    'drive@rom.example',
    'Перед тест-драйвом отрегулируйте зеркала и сиденье. Пристегните ремень безопасности.',
    'Письмо содержит только рекомендации. Нет запроса данных, вложения или внешней ссылки.',
    true,
  ],
]
export function Quiz() {
  const { t } = usePrefs()

  const [answers, set] = useState([])
  const [index, move] = useState(0)
  const reset = () => {
    set([])
    move(0)
  }
  const score = answers.filter(Boolean).length
  if (index === cases.length)
    return (
      <div className="stack">
        <ShieldCheck size={48} />
        <h2>
          {t('Верно')} {score} {t('из')} {cases.length}
        </h2>
        <p>
          {t(
            'Проверяйте адрес отправителя и назначение платежа. Когда сомневаетесь, откройте магазин самостоятельно и проверьте свой заказ.',
          )}
        </p>
        <button type="button" className="btn dark" onClick={reset}>
          <RotateCcw />
          {t('Пройти снова')}
        </button>
      </div>
    )
  const [subject, from, text, why, benign = false] = cases[index]
  return (
    <div className="stack">
      <p className="caption">
        {t(
          'Тренажёр на вымышленных письмах. Он не проверяет настоящую почту и не гарантирует безопасность отправителя.',
        )}
      </p>
      <div className="between">
        <strong>
          {t('Письмо')} {index + 1} {t('из')} {cases.length}
        </strong>
        <span>
          {t('Верно ·')} {score}
        </span>
      </div>
      <div className="message stack">
        <p className="inline">
          <Mail size={17} />
          Rom.cars · {from}
        </p>
        <h3>{t(subject)}</h3>
        <p>{t(text)}</p>
      </div>
      {answers.length === index ? (
        <>
          <b>{t('Есть ли признаки фишинга?')}</b>
          <div className="actions wrap-row">
            <button type="button" className="btn dark" onClick={() => set([...answers, !benign])}>
              {t('Да, это обман')}
            </button>
            <button type="button" className="btn soft" onClick={() => set([...answers, benign])}>
              {t('Явных признаков нет')}
            </button>
          </div>
        </>
      ) : (
        <>
          <div role="status">
            <h3>
              {answers[index] ? t('Верно') : t('Неверно')} ·{' '}
              {benign ? t('нет явной угрозы') : t('фишинг')}
            </h3>
            <p>{t(why)}</p>
          </div>
          <button type="button" className="btn primary" onClick={() => move(index + 1)}>
            {index === cases.length - 1 ? t('Мой результат') : t('Следующее письмо')}
          </button>
        </>
      )}
    </div>
  )
}
export default function Safety() {
  const { t } = usePrefs()

  return (
    <Page title={t('Безопасность покупателя')}>
      <div className="panel quiz">
        <Quiz />
      </div>
    </Page>
  )
}
