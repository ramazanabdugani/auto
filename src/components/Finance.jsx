import { usePrefs } from '../context/Preferences'
import { loan, money } from '../lib/shop'
import { Select } from './UI'
export const defaults = { percent: 20, months: 60, rate: 16 }
export function Breakdown({ rows }) {
  const { t } = usePrefs()

  return (
    <dl className="breakdown">
      {rows.map(([label, value, id]) => (
        <div key={id || label}>
          <dt>{t(label)}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
export default function Finance({ total, terms, update }) {
  const { t } = usePrefs()

  const { percent, months, rate } = terms
  const calc = loan(total, percent, months, rate)
  return (
    <div className="stack finance">
      <div className="payment">
        <p>{t('Ежемесячный платёж')}</p>
        <strong>{money(calc.monthly)}</strong>
      </div>
      <label className="range">
        <span className="between">
          {t('Первый взнос ·')} {percent}%<b>{money(calc.down)}</b>
        </span>
        <input
          type="range"
          min="10"
          max="90"
          step="5"
          value={percent}
          onChange={(e) => update({ ...terms, percent: +e.target.value })}
        />
      </label>
      <div className="pair">
        <Select
          label={t('Срок кредита')}
          options={[12, 24, 36, 48, 60, 72, 84].map((n) => ({
            value: n,
            label: n + ' ' + t('мес.'),
          }))}
          value={months}
          onChange={(m) => update({ ...terms, months: +m })}
        />
        <Select
          label={t('Ставка в год')}
          options={[8, 10, 12, 14, 16, 18, 20, 22, 24].map((n) => ({ value: n, label: n + '%' }))}
          value={rate}
          onChange={(r) => update({ ...terms, rate: +r })}
        />
      </div>
      <Breakdown
        rows={[
          [t('Сумма кредита'), money(calc.principal)],
          [t('Переплата'), money(calc.interest)],
          [t('Всего с первым взносом'), money(calc.total)],
        ]}
      />
      <p className="caption">
        {t(
          'Пример аннуитетного расчёта с округлением до тенге. Комиссии и страховка не учтены. Банк в расчёте не участвует.',
        )}
      </p>
    </div>
  )
}
