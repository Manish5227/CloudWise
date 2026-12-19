export const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
export const money = (value) => '₹' + inr.format(value)
export const hour = (value) => String(value).padStart(2, '0') + ':00'
export const number = (value) => inr.format(value)
export const times = (hours) => hours.map(hour).join(', ') || 'None'
