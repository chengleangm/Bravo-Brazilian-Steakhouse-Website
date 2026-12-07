export type CateringPackage = {
  name: string
  price: string
  svc: string
  min: number
  accent: boolean
  badge?: string
  visible?: boolean
  features: string[]
}
export type CateringContent = { heroImage: string; packages: CateringPackage[] }
export function validCateringContent(value: unknown): value is CateringContent {
  if (!value || typeof value !== 'object') return false
  const data = value as CateringContent
  return typeof data.heroImage === 'string' && Array.isArray(data.packages) && data.packages.length <= 30 && data.packages.every(p =>
    p && typeof p.name === 'string' && p.name.trim().length > 0 && p.name.length <= 120 &&
    typeof p.price === 'string' && p.price.trim().length > 0 && p.price.length <= 40 &&
    typeof p.svc === 'string' && Number.isInteger(p.min) && p.min > 0 &&
    typeof p.accent === 'boolean' && (p.badge === undefined || typeof p.badge === 'string') &&
    (p.visible === undefined || typeof p.visible === 'boolean') && Array.isArray(p.features) && p.features.length <= 50 && p.features.every(f => typeof f === 'string' && f.length <= 500))
}
export function visiblePackages(packages: CateringPackage[]) { return packages.filter(p => p.visible !== false) }
