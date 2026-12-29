// Which real photo goes with which car. The pictures are in public/cars, the list with every author and license is src/data/carphotos.json.
import file from '../data/carphotos.json'

export interface CarPhoto {
  car: string
  /** Last model year this photo covers. The newest generation has none */
  to?: number
  /** Only for these trims, written the way a car id has them */
  trims?: string[]
  pic?: string
  /** What the photo shows: its year, and the factory paint a listing should use */
  year: number; paint: string
  by: string; license: string; licenseUrl: string; page: string
}
export const PHOTOS = file.photos as CarPhoto[]
export const PHOTO_CHANGES = file.changes
const OLDER = file.older as Record<string, string>

/** The photo for a car id like camry/le/2019. A photo of the exact trim wins over one of the generation. */
export function findPhoto(photos: CarPhoto[], modelId: string): CarPhoto | undefined {
  const [car, trim, made] = (OLDER[modelId] ?? modelId).split('/')
  const year = parseInt(made ?? '') || 9999
  const fits = photos.filter(p => p.car === car && year <= (p.to ?? 9999)).sort((a, b) => (a.to ?? 9999) - (b.to ?? 9999))
  const first = fits[0]?.to ?? 9999
  return fits.find(p => (p.to ?? 9999) === first && p.trims?.includes(trim)) ?? fits.find(p => (p.to ?? 9999) === first && !p.trims)
}
const known = new Map<string, CarPhoto | undefined>()
export function photoOf(modelId: string): CarPhoto | undefined {
  if (!known.has(modelId)) known.set(modelId, findPhoto(PHOTOS, modelId))
  return known.get(modelId)
}
export const picName = (p: CarPhoto) => p.pic ?? `${p.car}-${p.to ?? 'now'}`
/** A car with a photo comes in the color of its photo, so the words and the picture always agree. */
export const paintShown = (modelId: string, color: string) => photoOf(modelId)?.paint ?? color
