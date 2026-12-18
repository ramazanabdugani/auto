// The demo campaign stays active until the dealer switches it off.
export const campaign = { active: true, percent: 30 }

export function withOffer(car) {
  const original = car.listPrice ?? car.price
  const eligible = !car.isPrivate && !car.local && campaign.active
  const discount = eligible ? Math.round((original * campaign.percent) / 100) : 0
  return { ...car, listPrice: original, discount, price: original - discount }
}

export function savedTotal(rows) {
  return rows.reduce((total, { car, qty }) => total + (car.discount || 0) * qty, 0)
}
