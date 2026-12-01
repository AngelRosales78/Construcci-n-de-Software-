import { expect, test } from 'vitest'
import { userDataBaseUrl } from './userDataRouting'

const spring = 'http://127.0.0.1:58030/api/v1/'

test.each(['/companies/search/?sector=technology', '/companies/autocomplete/?q=AAPL', '/companies/sectors/', '/favorites/', '/favorites/12/', 'favorites/'])('routes implemented endpoint %s to Spring', path => {
  expect(userDataBaseUrl(path, spring)).toBe(spring.slice(0, -1))
})

test('authentication, administration and remaining features keep their Django route', () => {
  for (const path of ['/auth/token/', '/auth/refresh/', '/auth/profile/', '/admin/users/', '/auth/admin/summary/', '/companies/AAPL/assistant/', '/companies/AAPL/pillars/', '/reports/', '/user/subscription/', '/favorites/12/tags/']) {
    expect(userDataBaseUrl(path, spring)).toBeUndefined()
  }
})

test('the migration is opt-in and does not redirect absolute URLs', () => {
  expect(userDataBaseUrl('/favorites/', '')).toBeUndefined()
  expect(userDataBaseUrl('https://unknown.example/favorites/', spring)).toBeUndefined()
})

test('rejects credentials, query parameters and invalid server paths in configuration', () => {
  for (const url of ['http://user:secret@localhost/api/v1', 'http://localhost/api/v1?q=x', 'http://localhost/other', 'file:///api/v1']) {
    expect(() => userDataBaseUrl('/favorites/', url)).toThrow()
  }
})
