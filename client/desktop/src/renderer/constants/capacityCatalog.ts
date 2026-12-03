// Kapasite kataloğu — KAPASITE_KATALOGU_KADIR.xlsx (makine kapasitesi 200 kN baz alınır).
//
// Çember ölçü ekranında İLERİ öncesi kontrol:
//   1. Min. çap      — Ø < Makine Min.  → ENGELLER
//   2. Deformasyon   — Ø < Kesit Min.   → UYARIR (operatör yine de devam edebilir)
//   3. Pekleşme      — Mph > 30 kNm iken adım (G) > 30 mm → ENGELLER
//   4. (2026-11-30) Stage — katalog profilin büküleceği stage'leri yazıyorsa ve seçilen stage onlardan değilse → ENGELLER
// Katalogda 200 kN'da ✗ olan satırlar (kapasite yetersiz) doğrudan engellenir.
//
// 2026-11-30 (kullanıcı): LAMA'ya ek olarak Excel'in diğer 9 sayfası (ayar CapacityCatalogAllProfilesEnabled, vars. AÇIK;
// kapalı = eski: sadece lama, stage kontrolü yok). Satırlar Excel'den otomatik üretildi (80×10 lama eski koddan).
// Excel STAGE sütunu teorik moment kollarıyla yazılmış (435 / 465 / 495 mm) — makinedeki fiziksel stage'ler
// doğru (kullanıcı): 495 → Stage 1, 465 → Stage 2, 435 → Stage 3.
//
// Profil → Excel sayfası / yön (yön ekranı: profileDirections.ts):
//   LAMA (i-single)             yatay = KOLAY, dikine = ZOR                 ölçü: max(A,B) × min(A,B)
//   DOLU KARE (square-filled)   yön yok                                     ölçü: A (B girildiyse o da)
//   DOLU MİL (circle-filled)    yön yok                                     ölçü: A = Ø
//   BORU (circle)               DİKİŞLİ / ETLİ (yön ekranındaki boru tipi)  ölçü: A = Ø, S = et
//   KARE KUTU (square-out)      yön yok                                     ölçü: A × S (B gizli)
//   DİKDÖRTGEN KUTU (square-in) yatay = ZAYIF (kolay), dikine = GÜÇLÜ (zor) ölçü: max(A,B) × min(A,B) × S
//   UPN (c-channel)             dik / ters = KOLAY, yan = ZOR               ölçü: max(A,B) = profil no (NPU80 → 80)
//   IPN (i-bar), HEB (h-bar)    yatay = KOLAY, dikine = ZOR                 ölçü: max(A,B) = profil no
//   "NPU180+" gibi satırlar: o ölçü ve üstü. Katalogda olmayan ölçü / profil (köşebent, T) → kontrol yok.

import { t } from '@/i18n'
import type { BendingDirectionId, BendingProfileId, PipeTypeId } from '@/store/bendingJobStore'

export type CapacityAxis = 'kolay' | 'zor'

type Family =
  | 'LAMA'
  | 'KARE_DOLU'
  | 'YUVARLAK_DOLU'
  | 'ETLI_BORU'
  | 'DIKISLI_BORU'
  | 'DIKDORTGEN_KUTU'
  | 'KARE_KUTU'
  | 'NPU'
  | 'NPI'
  | 'HEB'

interface CapacityRow {
  family: Family
  /** Katalogdaki ad, ör. "80×20", "Ø60.3×3", "NPU80" */
  name: string
  /** Ölçüler (mm): lama [genişlik, kalınlık], boru [Ø, et], kutu [en, boy, et], U/I/H [profil no] */
  dims: number[]
  /** Yön ekseni — yön olmayan profillerde null */
  axis: CapacityAxis | null
  /** 200 kN ile bükülebilir mi (katalogda 465 / 495 sütunlarından biri ✓) */
  capable: boolean
  /** Ø Makine Min. (mm) — katalogda "—" ise null, kontrol atlanır */
  machineMinDiameter: number | null
  /** Ø Kesit Min. / deformasyon (mm) — yoksa null */
  sectionMinDiameter: number | null
  /** Plastik sınır Mpl (kNm) — pekleşme Mph = Mpl × 1.1; yoksa null */
  mplKnm: number | null
  /** Büküleceği stage'ler (makine stage numarası) — boşsa stage kontrolü yok */
  stages: number[] | null
  /** "NPU180+" — bu ölçü ve üstü */
  orLarger: boolean
}

const row = (
  family: Family,
  name: string,
  dims: number[],
  axis: CapacityAxis | null,
  capable: boolean,
  machineMinDiameter: number | null,
  sectionMinDiameter: number | null,
  mplKnm: number | null,
  stages: number[] | null,
  orLarger = false,
): CapacityRow => ({ family, name, dims, axis, capable, machineMinDiameter, sectionMinDiameter, mplKnm, stages, orLarger })

const ROWS: CapacityRow[] = [
  row('LAMA', '50×10', [50, 10], 'kolay', true, 500, 500, 0.44, [1, 2, 3]),
  row('LAMA', '50×10', [50, 10], 'zor', true, 500, 625, 2.22, [1, 2, 3]),
  row('LAMA', '80×10', [80, 10], 'kolay', true, 500, 500, 0.71, null),
  row('LAMA', '80×10', [80, 10], 'zor', true, 500, 1000, 5.68, null),
  row('LAMA', '80×20', [80, 20], 'kolay', true, 500, 500, 2.84, [1, 2, 3]),
  row('LAMA', '80×20', [80, 20], 'zor', true, 500, 1000, 11.36, [1, 2, 3]),
  row('LAMA', '100×20', [100, 20], 'kolay', true, 500, 500, 3.55, [1, 2, 3]),
  row('LAMA', '100×20', [100, 20], 'zor', true, 500, 1250, 17.75, [1, 2, 3]),
  row('LAMA', '100×25', [100, 25], 'kolay', true, 500, 500, 5.55, [1, 2, 3]),
  row('LAMA', '100×25', [100, 25], 'zor', true, 600, 1250, 22.19, [1, 2, 3]),
  row('LAMA', '120×25', [120, 25], 'kolay', true, 500, 500, 6.66, [1, 2, 3]),
  row('LAMA', '120×25', [120, 25], 'zor', true, 800, 1500, 31.95, [1, 2, 3]),
  row('LAMA', '130×30', [130, 30], 'kolay', true, 500, 500, 10.38, [1, 2, 3]),
  row('LAMA', '130×30', [130, 30], 'zor', true, null, 1625, 45, [1]),
  row('LAMA', '150×30', [150, 30], 'kolay', true, 500, 500, 12, [1, 2]),
  row('LAMA', '150×30', [150, 30], 'zor', false, null, 1875, 59.91, null),
  row('LAMA', '200×30', [200, 30], 'kolay', true, 500, 500, 16, null),
  row('LAMA', '200×30', [200, 30], 'zor', false, null, 1875, 106.5, null),
  row('LAMA', '200×50', [200, 50], 'kolay', true, null, 625, 44.38, [1]),
  row('LAMA', '200×50', [200, 50], 'zor', false, null, 1250, 177.5, null),
  row('KARE_DOLU', '20×20', [20, 20], null, true, 500, 500, 0.71, [1, 2, 3]),
  row('KARE_DOLU', '25×25', [25, 25], null, true, 500, 500, 0.92, [1, 2, 3]),
  row('KARE_DOLU', '30×30', [30, 30], null, true, 500, 500, 2.4, [1, 2, 3]),
  row('KARE_DOLU', '40×40', [40, 40], null, true, 500, 500, 5.68, [1, 2, 3]),
  row('KARE_DOLU', '50×50', [50, 50], null, true, 500, 625, 11.09, [1, 2, 3]),
  row('KARE_DOLU', '60×60', [60, 60], null, true, 500, 750, 19.17, [1, 2, 3]),
  row('KARE_DOLU', '70×70', [70, 70], null, true, 600, 875, 30.44, [1, 2, 3]),
  row('KARE_DOLU', '75×75', [75, 75], null, true, 750, 940, 38, [1, 2, 3]),
  row('KARE_DOLU', '80×80', [80, 80], null, true, 1000, 1000, 45.44, null),
  row('KARE_DOLU', '85×85', [85, 85], null, false, null, 1060, 54.5, null),
  row('KARE_DOLU', '90×90', [90, 90], null, false, null, 1125, 64.7, null),
  row('KARE_DOLU', '100×100', [100, 100], null, false, null, 1250, 88.75, null),
  row('YUVARLAK_DOLU', 'Ø20', [20], null, true, 500, 500, 0.47, [1, 2, 3]),
  row('YUVARLAK_DOLU', 'Ø30', [30], null, true, 500, 500, 1.6, [1, 2, 3]),
  row('YUVARLAK_DOLU', 'Ø40', [40], null, true, 500, 500, 3.79, [1, 2, 3]),
  row('YUVARLAK_DOLU', 'Ø50', [50], null, true, 500, 625, 7.4, [1, 2, 3]),
  row('YUVARLAK_DOLU', 'Ø60', [60], null, true, 500, 750, 12.78, [1, 2, 3]),
  row('YUVARLAK_DOLU', 'Ø70', [70], null, true, 700, 875, 20.29, [1, 2, 3]),
  row('YUVARLAK_DOLU', 'Ø80', [80], null, true, 800, 1000, 30.29, [1, 2, 3]),
  row('YUVARLAK_DOLU', 'Ø90', [90], null, true, 1125, 1125, 43.13, [1]),
  row('YUVARLAK_DOLU', 'Ø100', [100], null, false, 500, 1250, 59.17, null),
  row('YUVARLAK_DOLU', 'Ø110', [110], null, false, 500, 1375, 78.75, null),
  row('ETLI_BORU', 'Ø139.7×6', [139.7, 6], null, true, 2100, 1750, 38.1, [1, 2]),
  row('ETLI_BORU', 'Ø168.3×4', [168.3, 4], null, true, 2100, 2100, 38.34, [1, 2]),
  row('ETLI_BORU', 'Ø168.3×6', [168.3, 6], null, false, null, 2100, 56.13, null),
  row('ETLI_BORU', 'Ø219.1×8', [219.1, 8], null, false, null, 2740, 126.6, null),
  row('DIKISLI_BORU', 'Ø60.3×3', [60.3, 3], null, true, 750, 750, 3.5, [1, 2, 3]),
  row('DIKISLI_BORU', 'Ø76.1×3', [76.1, 3], null, true, 900, 950, 5.7, [1, 2, 3]),
  row('DIKISLI_BORU', 'Ø88.9×3', [88.9, 3], null, true, 1000, 1110, 7.86, [1, 2, 3]),
  row('DIKISLI_BORU', 'Ø101.6×3', [101.6, 3], null, true, 1275, 1275, 10.36, [1, 2, 3]),
  row('DIKISLI_BORU', 'Ø114.3×3', [114.3, 3], null, true, 1430, 1430, 13.2, [1, 2, 3]),
  row('DIKISLI_BORU', 'Ø114.3×5', [114.3, 5], null, true, 1430, 1430, 21.22, [1, 2, 3]),
  row('DIKISLI_BORU', 'Ø127x4', [127, 4], null, true, 1590, 1590, 21.49, [1, 2, 3]),
  row('DIKISLI_BORU', 'Ø139.7×4', [139.7, 4], null, true, 1750, 1750, 26.16, [1, 2]),
  row('DIKISLI_BORU', 'Ø152.4×5', [152.4, 5], null, true, 1910, 1910, 38.58, [1]),
  row('DIKISLI_BORU', 'Ø168,3×4', [168.3, 4], null, true, 2100, 2100, 38.34, [1]),
  row('DIKISLI_BORU', 'Ø193.7×5', [193.7, 5], null, false, null, 2420, 63.22, null),
  row('DIKISLI_BORU', 'Ø219.1×5', [219.1, 5], null, false, null, 2740, 81.38, null),
  row('DIKDORTGEN_KUTU', '80×40×3', [80, 40, 3], 'zor', true, 2000, 1000, 6.2, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '80×40×3', [80, 40, 3], 'kolay', true, 1000, 500, 3.8, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '100×50×3', [100, 50, 3], 'zor', true, 2500, 1250, 9.9, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '100×50×3', [100, 50, 3], 'kolay', true, 1500, 625, 6, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '120×60×3', [120, 60, 3], 'zor', true, 3000, 1500, 14.4, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '120×60×3', [120, 60, 3], 'kolay', true, 1500, 750, 8.84, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '120×60×5', [120, 60, 5], 'zor', true, 5000, 1500, 23, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '120×60×5', [120, 60, 5], 'kolay', true, 1500, 750, 13.9, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '140×70×4', [140, 70, 4], 'zor', true, 5000, 1750, 25.9, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '140×70×4', [140, 70, 4], 'kolay', true, 2000, 875, 15.9, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '160×80×4', [160, 80, 4], 'zor', true, 6000, 2000, 34.1, [1, 2]),
  row('DIKDORTGEN_KUTU', '160×80×4', [160, 80, 4], 'kolay', true, 2000, 1000, 20.95, [1, 2, 3]),
  row('DIKDORTGEN_KUTU', '180×90×5', [180, 90, 5], 'zor', false, null, 2250, 53.6, null),
  row('DIKDORTGEN_KUTU', '180×90×5', [180, 90, 5], 'kolay', true, 2250, 1125, 32.84, [1, 2]),
  row('DIKDORTGEN_KUTU', '200×100×5', [200, 100, 5], 'zor', false, null, 2500, 66.7, null),
  row('DIKDORTGEN_KUTU', '200×100×5', [200, 100, 5], 'kolay', true, 2500, 1250, 40.9, null),
  row('DIKDORTGEN_KUTU', '200×100×8', [200, 100, 8], 'zor', false, null, 2500, 102.6, null),
  row('KARE_KUTU', '40×40×3', [40, 40, 3], null, true, 1000, 500, 2.2, [1, 2, 3]),
  row('KARE_KUTU', '50×50×3', [50, 50, 3], null, true, 1250, 625, 3.53, [1, 2, 3]),
  row('KARE_KUTU', '60×60×3', [60, 60, 3], null, true, 1500, 750, 5.2, [1, 2, 3]),
  row('KARE_KUTU', '80×80×3', [80, 80, 3], null, true, 2000, 1000, 9.5, [1, 2, 3]),
  row('KARE_KUTU', '80×80×5', [80, 80, 5], null, true, 2000, 1000, 15, [1, 2, 3]),
  row('KARE_KUTU', '100×100×4', [100, 100, 4], null, true, 4000, 1250, 19.64, [1, 2, 3]),
  row('KARE_KUTU', '120×120×4', [120, 120, 4], null, true, 5000, 1500, 28.7, [1, 2, 3]),
  row('KARE_KUTU', '120×120×6', [120, 120, 6], null, true, 7000, 1500, 41.6, [1]),
  row('KARE_KUTU', '140×140×5', [140, 140, 5], null, false, null, 1750, 48.5, null),
  row('KARE_KUTU', '160×160×5', [160, 160, 5], null, false, null, 2000, 64, null),
  row('KARE_KUTU', '200×200×6', [200, 200, 6], null, false, null, 2500, 120.3, null),
  row('NPU', 'NPU50', [50], 'zor', true, 650, 625, 4.65, [1, 2]),
  row('NPU', 'NPU65', [65], 'zor', true, 850, 813, 7.7, [1, 2]),
  row('NPU', 'NPU80', [80], 'zor', true, 1500, 1000, 11.47, [1, 2]),
  row('NPU', 'NPU100', [100], 'zor', true, 2500, 1250, 17.4, [1, 2]),
  row('NPU', 'NPU120', [120], 'zor', true, 3000, 1500, 25.77, [1, 2]),
  row('NPU', 'NPU140', [140], 'zor', true, 5000, 1750, 36.56, [1]),
  row('NPU', 'NPU160', [160], 'zor', false, null, 2000, 49, null),
  row('NPU', 'NPU180+', [180], 'zor', false, null, null, 63.54, null, true),
  row('NPU', 'NPU50', [50], 'kolay', true, 580, 580, 2.41, [1, 2]),
  row('NPU', 'NPU65', [65], 'kolay', true, 665, 665, 3.33, [1, 2]),
  row('NPU', 'NPU80', [80], 'kolay', true, 730, 730, 4.22, [1, 2]),
  row('NPU', 'NPU100', [100], 'kolay', true, 830, 830, 5.75, [1, 2]),
  row('NPU', 'NPU120', [120], 'kolay', true, 940, 940, 7.53, [1, 2]),
  row('NPU', 'NPU140', [140], 'kolay', true, 1025, 1025, 10.05, [1, 2]),
  row('NPU', 'NPU160', [160], 'kolay', true, 1125, 1125, 12.5, [1, 2]),
  row('NPU', 'NPU180', [180], 'kolay', true, 1225, 1225, 15.23, [1, 2]),
  row('NPU', 'NPU200', [200], 'kolay', true, 1325, 1325, 18.39, [1, 2]),
  row('NPU', 'NPU220', [220], 'kolay', true, 1420, 1420, 22.76, [1, 2]),
  row('NPU', 'NPU240', [240], 'kolay', true, 500, 1515, 26.87, null),
  row('NPU', 'NPU260', [260], 'kolay', true, 500, 1605, 32.52, null),
  row('NPU', 'NPU280', [280], 'kolay', true, 500, 1685, 38.7, null),
  row('NPU', 'NPU300', [300], 'kolay', true, 500, 1765, 46.15, null),
  row('NPI', 'NPI80', [80], 'zor', true, 1000, 1000, 8.24, [1, 2, 3]),
  row('NPI', 'NPI100', [100], 'zor', true, 1500, 1250, 14, [1, 2, 3]),
  row('NPI', 'NPI120', [120], 'zor', true, 2500, 1500, 21.56, [1, 2, 3]),
  row('NPI', 'NPI140', [140], 'zor', true, 4000, 1750, 31.36, [1, 2, 3]),
  row('NPI', 'NPI160', [160], 'zor', true, 6000, 2000, 44, [1]),
  row('NPI', 'NPI180+', [180], 'zor', false, null, null, 59.07, null, true),
  row('NPI', 'NPI80', [80], 'kolay', true, 500, 525, 2.06, [1, 2]),
  row('NPI', 'NPI100', [100], 'kolay', true, 600, 625, 3.27, [1, 2]),
  row('NPI', 'NPI120', [120], 'kolay', true, 700, 725, 4.83, [1, 2]),
  row('NPI', 'NPI140', [140], 'kolay', true, 800, 825, 6.85, [1, 2]),
  row('NPI', 'NPI160', [160], 'kolay', true, 1000, 925, 9.27, [1, 2]),
  row('NPI', 'NPI180', [180], 'kolay', true, 1250, 1025, 12.3, [1, 2]),
  row('NPI', 'NPI200', [200], 'kolay', true, 2500, 1125, 15.83, [1, 2]),
  row('NPI', 'NPI220', [220], 'kolay', true, 2500, 1225, 20.63, [1, 2]),
  row('NPI', 'NPI240', [240], 'kolay', true, 500, 1325, 26.24, null),
  row('NPI', 'NPI260', [260], 'kolay', true, 500, 1415, 34.44, null),
  row('NPI', 'NPI280', [280], 'kolay', true, 500, 1490, null, null),
  row('NPI', 'NPI300', [300], 'kolay', true, 500, 1560, 44.38, null),
  row('HEB', 'HEB100', [100], 'zor', true, 3000, 1250, 37, [1]),
  row('HEB', 'HEB120', [120], 'zor', false, null, 1500, 58.6, null),
  row('HEB', 'HEB140+', [140], 'zor', false, null, null, 87.2, null, true),
  row('HEB', 'HEB100', [100], 'kolay', true, 1500, 1250, 18.3, [1, 2]),
  row('HEB', 'HEB120', [120], 'kolay', true, 2500, 1500, 28.8, [1, 2]),
  row('HEB', 'HEB140', [140], 'kolay', true, 5000, 1750, 42.6, [1]),
  row('HEB', 'HEB160', [160], 'kolay', false, null, 2000, 60.4, null),
  row('HEB', 'HEB180', [180], 'kolay', false, null, 2250, 82, null),
  row('HEB', 'HEB200', [200], 'kolay', false, null, 2500, 108.6, null),
]

const FAMILY_LABEL: Record<Family, string> = {
  LAMA: 'LAMA',
  KARE_DOLU: 'DOLU KARE',
  YUVARLAK_DOLU: 'DOLU MİL',
  ETLI_BORU: 'ETLİ BORU',
  DIKISLI_BORU: 'DİKİŞLİ BORU',
  DIKDORTGEN_KUTU: 'DİKDÖRTGEN KUTU',
  KARE_KUTU: 'KARE KUTU',
  NPU: 'UPN',
  NPI: 'IPN',
  HEB: 'HEB',
}

/** Pekleşme momenti bu değeri aşarsa adım mesafesi sınırlanır */
export const HARDENING_LIMIT_KNM = 30
/** Pekleşme sınırı aşıldığında izin verilen en büyük adım (mm) */
export const HARDENING_MAX_STEP_MM = 30

export interface CapacityInput {
  profileId: BendingProfileId | null
  direction: BendingDirectionId | null
  /** Profil ölçüleri A ve B (mm) — sıra fark etmez */
  a: number
  b: number
  /** Et kalınlığı S (mm) — boru / kutu eşleşmesi için */
  s?: number
  /** Boş boru tipi (yön ekranı) — null = DİKİŞLİ */
  pipeType?: PipeTypeId | null
  /** Hedef çap Ø (mm) */
  diameterMm: number
  /** Adım mesafesi G (mm) */
  stepMm: number
  /** Kullanılacak stage (kilitli / seçilen / önerilen) — bilinmiyorsa stage kontrolü yok */
  stageNumber?: number | null
  /** false → eski davranış: sadece LAMA, stage kontrolü yok (ayar CapacityCatalogAllProfilesEnabled) */
  allProfiles?: boolean
}

export interface CapacityIssue {
  severity: 'block' | 'warn'
  message: string
}

export interface CapacityCheck {
  /** Katalogda eşleşen satırın etiketi, ör. "LAMA 80×10 KOLAY (YATAY)"; eşleşme yoksa null */
  label: string | null
  issues: CapacityIssue[]
}

const MAIN_TOL = 0.6 // ana ölçü (Ø60.3 ↔ 60 girilebilir)
const WALL_TOL = 0.05 // et / kalınlık

function familyOf(input: CapacityInput): Family | null {
  switch (input.profileId) {
    case 'i-single':
      return 'LAMA'
    case 'square-filled':
      return 'KARE_DOLU'
    case 'circle-filled':
      return 'YUVARLAK_DOLU'
    case 'circle':
      return input.pipeType === 'ETLI' ? 'ETLI_BORU' : 'DIKISLI_BORU'
    case 'square-out':
      return 'KARE_KUTU'
    case 'square-in':
      return 'DIKDORTGEN_KUTU'
    case 'c-channel':
      return 'NPU'
    case 'i-bar':
      return 'NPI'
    case 'h-bar':
      return 'HEB'
    default:
      return null
  }
}

/** Yön → katalog ekseni; null = yön gerekmez; undefined = bu yön katalogda yok (kontrol yok) */
function axisOf(family: Family, direction: BendingDirectionId | null): CapacityAxis | null | undefined {
  switch (family) {
    case 'LAMA':
    case 'DIKDORTGEN_KUTU':
    case 'NPI':
    case 'HEB':
      return direction === 'left' ? 'kolay' : direction === 'right' ? 'zor' : undefined
    case 'NPU':
      return direction === 'left' || direction === 'reverse' ? 'kolay' : direction === 'right' ? 'zor' : undefined
    default:
      return null
  }
}

function findRow(input: CapacityInput): CapacityRow | null {
  const family = familyOf(input)
  if (!family) return null
  if (family !== 'LAMA' && input.allProfiles === false) return null
  const axis = axisOf(family, input.direction)
  if (axis === undefined) return null
  const a = input.a
  if (!(a > 0)) return null
  const b = Number.isFinite(input.b) && input.b > 0 ? input.b : NaN
  const s = input.s != null && Number.isFinite(input.s) && input.s > 0 ? input.s : NaN
  const hi = Number.isFinite(b) ? Math.max(a, b) : a
  const lo = Number.isFinite(b) ? Math.min(a, b) : a
  const near = (x: number, y: number, tol: number) => Number.isFinite(x) && Math.abs(x - y) <= tol
  const cands = ROWS.filter((r) => r.family === family && r.axis === axis)

  const exact = cands.find((r) => {
    const d = r.dims
    switch (family) {
      case 'LAMA':
        return Number.isFinite(b) && near(hi, d[0], MAIN_TOL) && near(lo, d[1], WALL_TOL)
      case 'KARE_DOLU':
        return near(a, d[0], MAIN_TOL) && (!Number.isFinite(b) || near(b, d[1], MAIN_TOL))
      case 'YUVARLAK_DOLU':
        return near(a, d[0], MAIN_TOL)
      case 'ETLI_BORU':
      case 'DIKISLI_BORU':
        return near(a, d[0], MAIN_TOL) && near(s, d[1], WALL_TOL)
      case 'KARE_KUTU': // ekranda A + S (B gizli = 0); B girildiyse o da eşleşmeli
        return near(a, d[0], MAIN_TOL) && (!Number.isFinite(b) || near(b, d[1], MAIN_TOL)) && near(s, d[2], WALL_TOL)
      case 'DIKDORTGEN_KUTU':
        return Number.isFinite(b) && near(hi, d[0], MAIN_TOL) && near(lo, d[1], MAIN_TOL) && near(s, d[2], WALL_TOL)
      default: // NPU / NPI / HEB — profil no
        return !r.orLarger && near(hi, d[0], MAIN_TOL)
    }
  })
  if (exact) return exact
  if (family === 'NPU' || family === 'NPI' || family === 'HEB')
    return cands.find((r) => r.orLarger && hi >= r.dims[0] - MAIN_TOL) ?? null
  return null
}

function rowLabel(r: CapacityRow): string {
  const fam = t(FAMILY_LABEL[r.family])
  if (!r.axis) return `${fam} ${r.name}`
  if (r.family === 'LAMA') return `${fam} ${r.name} ${r.axis === 'kolay' ? t('KOLAY (YATAY)') : t('ZOR (DİKİNE)')}`
  return `${fam} ${r.name} ${r.axis === 'kolay' ? t('KOLAY') : t('ZOR')}`
}

export function checkCapacity(input: CapacityInput): CapacityCheck {
  const row = findRow(input)
  if (!row) return { label: null, issues: [] }

  const label = rowLabel(row)
  const issues: CapacityIssue[] = []

  if (!row.capable) {
    issues.push({
      severity: 'block',
      message: t('BU PROFİL BU YÖNDE MAKİNE KAPASİTESİNİ (200 kN) AŞIYOR. BÜKÜLEMEZ.'),
    })
    return { label, issues }
  }

  const d = input.diameterMm
  if (row.machineMinDiameter != null && d < row.machineMinDiameter) {
    issues.push({
      severity: 'block',
      message: t('MİNİMUM ÇAP Ø{min}. GİRİLEN Ø{d} BU PROFİL İÇİN ÇOK KÜÇÜK.', { min: row.machineMinDiameter, d }),
    })
  }

  if (row.sectionMinDiameter != null && d < row.sectionMinDiameter) {
    issues.push({
      severity: 'warn',
      message: t('Ø{min} ALTINDA PROFİLDE DEFORMASYON OLUŞABİLİR. GİRİLEN Ø{d}.', { min: row.sectionMinDiameter, d }),
    })
  }

  if (row.mplKnm != null) {
    const mph = row.mplKnm * 1.1
    if (mph > HARDENING_LIMIT_KNM && input.stepMm > HARDENING_MAX_STEP_MM) {
      issues.push({
        severity: 'block',
        message: t('PEKLEŞME {mph} kNm (> {limit}). ADIM (G) EN FAZLA {max} mm OLABİLİR, GİRİLEN {step} mm.', {
          mph: mph.toFixed(1),
          limit: HARDENING_LIMIT_KNM,
          max: HARDENING_MAX_STEP_MM,
          step: input.stepMm,
        }),
      })
    }
  }

  // 2026-11-30 — stage: katalog bu profil için stage yazıyorsa kullanılacak stage onlardan olmalı
  const st = input.stageNumber
  if (input.allProfiles !== false && row.stages && st != null && st > 0 && !row.stages.includes(st)) {
    issues.push({
      severity: 'block',
      message: t('BU PROFİL STAGE {stage} İLE BÜKÜLEMEZ (KAPASİTE). UYGUN STAGE: {list}.', {
        stage: st,
        list: row.stages.join(', '),
      }),
    })
  }

  return { label, issues }
}
