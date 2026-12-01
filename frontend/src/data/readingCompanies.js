// Coverage checked against the existing local statements on 2026-12-01.
// Each selected exercise had 5 scored pillars, 11 metrics, Altman-Z and prices.
// This selection concerns data availability, not investment quality or identical periods.
export const readingCompanies = [
  { ticker: 'KO', name: 'Coca-Cola', sector: 'consumer_staples', year: 2025 },
  { ticker: 'WMT', name: 'Walmart', sector: 'consumer_staples', year: 2026 },
  { ticker: 'AVGO', name: 'Broadcom', sector: 'technology', year: 2025 },
  { ticker: 'COST', name: 'Costco', sector: 'consumer_staples', year: 2026 },
  { ticker: 'CAT', name: 'Caterpillar', sector: 'industrials', year: 2025 },
  { ticker: 'CSCO', name: 'Cisco', sector: 'technology', year: 2026 },
  { ticker: 'HD', name: 'Home Depot', sector: 'consumer_discretionary', year: 2026 },
  { ticker: 'IBM', name: 'IBM', sector: 'technology', year: 2025 },
  { ticker: 'UNP', name: 'Union Pacific', sector: 'industrials', year: 2025 },
]
export const readingCompanyUrl = company => `/company/${company.ticker}?fiscal_year=${company.year}`
