// Vals topu çapları — makine ayarlarından (2026-11-16). Kodda sabit 220 YOK.
//   Alt top → büküm hesabı (piston hedefi) + sıvama; iş kaydına ballDiameterMm olarak yazılır.
//   Üst + alt → sıkıştırma hedefi (backend ayardan kendisi okur).
//   Sol / sağ → şimdilik sadece kayıt.

import { t } from '@/i18n'

function positive(v: unknown): number | null {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

let lastLowerBallDiameterMm: number | null = null

/** Alt top çapı (mm). Ayar okunamazsa hata fırlatır — tahmini değerle büküm hesabı yapılmaz. */
export async function loadLowerBallDiameterMm(): Promise<number> {
  const m = (await window.corventa.settings.getMachine()) as Record<string, unknown>
  const v = positive(m.lowerBallDiameterMm) ?? positive(m.defaultBallDiameterMm)
  if (v == null) throw new Error(t('ALT TOP ÇAPI AYARI OKUNAMADI'))
  lastLowerBallDiameterMm = v
  return v
}

/** Son okunan alt top çapı (henüz okunmadıysa null). */
export function cachedLowerBallDiameterMm(): number | null {
  return lastLowerBallDiameterMm
}

// ── ÜST-ALT TOP BİNDİRME (2026-11-20) — backend Core/Models/RollOverlap ile AYNI hesap.
// İç çap (*BallDiameterMm) = parçanın oturduğu yer (büküm hesabı). Dış çap (*BallOuterDiameterMm, 280) = kenar;
// üst ve alt topun kenarları birbirine değer → profil A en az (dış − iç)/2 üst + (dış − iç)/2 alt + en az boşluk.
// Backend de StartJob / sıkıştırma / üst-alt top hareketlerinde aynı kuralı uygular (UI sadece erken uyarı).

export interface RollOverlapInfo {
  enabled: boolean
  minProfileAMm: number
}

export async function loadRollOverlap(): Promise<RollOverlapInfo | null> {
  try {
    const m = (await window.corventa.settings.getMachine()) as Record<string, unknown>
    const upperIn = positive(m.upperBallDiameterMm) ?? positive(m.defaultBallDiameterMm)
    const lowerIn = positive(m.lowerBallDiameterMm) ?? positive(m.defaultBallDiameterMm)
    if (upperIn == null || lowerIn == null) return null
    const upperOut = positive(m.upperBallOuterDiameterMm) ?? upperIn
    const lowerOut = positive(m.lowerBallOuterDiameterMm) ?? lowerIn
    const clearance = Math.max(0, Number(m.rollOverlapMinClearanceMm) || 0)
    return {
      enabled: m.rollOverlapCheckEnabled !== false,
      minProfileAMm: Math.round(((upperOut - upperIn) / 2 + (lowerOut - lowerIn) / 2 + clearance) * 100) / 100,
    }
  } catch {
    return null // ayar okunamazsa UI uyarmaz — backend yine engeller
  }
}

/** A bindirme sınırının altındaysa ekranda gösterilecek mesaj; değilse null. */
// ── EN KISA PARÇA BOYU (2026-11-27, kullanıcı) — backend Core/Models/PartLengthRule ile AYNI:
// parça boyu ≥ sıfırlama mesafesi (ZeroResetDistanceMm) + emniyet payı (DefaultSafetyMarginMm). Backend de iş kaydında + başlatmada engeller.
export interface PartMinLengthInfo {
  enabled: boolean
  resetMm: number
  safetyMm: number
  minMm: number
}

export async function loadPartMinLength(): Promise<PartMinLengthInfo | null> {
  try {
    const m = (await window.corventa.settings.getMachine()) as Record<string, unknown>
    const resetMm = Number(m.zeroResetDistanceMm) || 0
    const safetyMm = Math.max(0, Number(m.defaultSafetyMarginMm) || 0)
    if (!(resetMm > 0)) return null
    return { enabled: m.partMinLengthCheckEnabled !== false, resetMm, safetyMm, minMm: resetMm + safetyMm }
  } catch {
    return null
  }
}

export function partMinLengthMessage(info: PartMinLengthInfo | null, l: number): string | null {
  if (!info || !info.enabled || !(l > 0) || l + 1e-6 >= info.minMm) return null
  return t('PARÇA BOYU EN AZ {min} mm OLMALI (SIFIRLAMA {reset} + EMNİYET {safety}) — GİRİLEN {l} mm', {
    min: info.minMm,
    reset: info.resetMm,
    safety: info.safetyMm,
    l,
  })
}

export function rollOverlapMessage(info: RollOverlapInfo | null, a: number): string | null {
  if (!info || !info.enabled || !(a > 0) || a + 1e-6 >= info.minProfileAMm) return null
  return t('ÜST VE ALT TOP BİNDİRİR — PROFİL A EN AZ {min} mm OLMALI (GİRİLEN {a} mm)', {
    min: info.minProfileAMm,
    a,
  })
}


// ── MALZEME SERTLİĞİ EKSEN KAYMASI (2026-12-10) — backend Core/Models/MaterialHardness + StartJob ile AYNI hesap.
// Açıkken (materialHardnessAxisOffsetEnabled, vars. AÇIK) seçilen tipin kayması merkez mesafesine eklenir (0,82 yerine):
//   değişken top çapı formülü açık → backend merkez mesafesini top çaplarından kurar, kayma istekle (axisOffsetMm) gider;
//   kapalı → merkez mesafesi = alt top çapı + A + kayma. Kapalı ayar → makinedeki varsayılan merkez mesafesi (eski).
export type MaterialHardnessKey = 'SOFT' | 'NORMAL' | 'HARD'

export interface HardnessCenter {
  centerDistanceMm: number
  /** sadece değişken top çapı formülü açıkken — hesap isteğine eklenir */
  axisOffsetMm?: number
  /** uygulanan kayma (gösterim); null = ayar kapalı */
  appliedOffsetMm: number | null
}

export function hardnessAxisOffsetMm(machine: Record<string, unknown>, hardness: MaterialHardnessKey | null | undefined): number | null {
  if (machine.materialHardnessAxisOffsetEnabled === false) return null
  const key = hardness ?? 'NORMAL'
  const raw = key === 'SOFT' ? machine.axisOffsetSoftMm : key === 'HARD' ? machine.axisOffsetHardMm : machine.axisOffsetNormalMm
  const d = key === 'SOFT' ? 1.8 : key === 'HARD' ? 3 : 2.2
  const n = Number(raw)
  return Number.isFinite(n) ? n : d
}

export function hardnessCenter(
  machine: Record<string, unknown>,
  ballDiameterMm: number,
  profileA: number,
  hardness: MaterialHardnessKey | null | undefined,
): HardnessCenter {
  const n = Number(machine.defaultCenterDistanceMm)
  const def = Number.isFinite(n) && n > 0 ? n : 300.82
  const off = hardnessAxisOffsetMm(machine, hardness)
  if (off == null) return { centerDistanceMm: def, appliedOffsetMm: null }
  if (machine.variableRollFormulaEnabled === true) return { centerDistanceMm: def, axisOffsetMm: off, appliedOffsetMm: off }
  return { centerDistanceMm: Math.round((ballDiameterMm + profileA + off) * 1000) / 1000, appliedOffsetMm: off }
}
