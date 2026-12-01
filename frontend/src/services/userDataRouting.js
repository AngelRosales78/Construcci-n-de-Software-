// Incremental migration: only the endpoints implemented and verified in Spring.
// Authentication, administration, AI, payments and financial calculations stay on Django.
export function userDataBaseUrl(path, configuredUrl) {
  if (!configuredUrl) return undefined
  if (typeof path !== 'string' || !/^\/?(?:companies\/(?:search|autocomplete|sectors)\/|favorites\/(?:[1-9]\d*\/)?)($|\?)/.test(path)) return undefined
  const url = new URL(configuredUrl)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || !url.pathname.replace(/\/$/, '').endsWith('/api/v1')) {
    throw new Error('La dirección del servidor de usuarios no es válida.')
  }
  return configuredUrl.replace(/\/$/, '')
}
