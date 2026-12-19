export const SHOPEE_URL = 'https://vn.shp.ee/XpoEZdFf'

export function formatContactPhone(phone?: string | null) {
  if (!phone) return ''
  const digits = phone.replace(/\D/g, '')
  if (digits === '0909695136') return '090 969 5136'
  return phone
}
