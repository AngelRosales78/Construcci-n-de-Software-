export const hasIndicatorValue = value =>
  (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value))

export const countAvailableIndicators = company => ['market_cap', 'per', 'roe', 'beta', 'dividend_yield']
  .filter(key => hasIndicatorValue(company[key])).length

export const hasIndicators = company => countAvailableIndicators(company) > 0

// Presentation only: keep API values and financial calculations unchanged.
export const formatFinancialNumber = (value, decimals = 2) => {
  if (!hasIndicatorValue(value)) return 'Sin datos'
  const amount = Number(value)
  // A small available value must not be presented as an exact zero.
  const options = amount !== 0 && Math.abs(amount) < 10 ** -decimals
    ? { maximumSignificantDigits: 2 }
    : { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
  return amount.toLocaleString('es-ES', options)
}

// A reporting date is a calendar day, not a browser-local timestamp.
export const formatFinancialDate = (value, fallback = 'Fecha sin informar') => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)) return fallback
  if (value.length>10 && !Number.isFinite(Date.parse(value))) return fallback
  const iso = value.slice(0, 10)
  const date = new Date(`${iso}T00:00:00Z`)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return fallback
  return `${date.getUTCDate()} ${['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'][date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

export const formatMarketValue = value => {
  if (!hasIndicatorValue(value)) return 'Sin datos'
  const amount = Number(value)
  const divisor = Math.abs(amount) >= 1e12 ? 1e12 : Math.abs(amount) >= 1e9 ? 1e9 : 1
  const unit = divisor === 1e12 ? ' billones' : divisor === 1e9 ? ' mil millones' : ''
  return `USD ${formatFinancialNumber(amount / divisor)}${unit}`
}

const sectorNames = {
  technology: 'Tecnología', healthcare: 'Salud', financials: 'Finanzas', energy: 'Energía',
  industrials: 'Industria', materials: 'Materiales', utilities: 'Servicios públicos',
  real_estate: 'Bienes raíces', communication_services: 'Comunicaciones',
  consumer_discretionary: 'Consumo discrecional', consumer_staples: 'Consumo básico',
}
export const sectorLabel = (value, fallback) => sectorNames[value] || fallback || value
