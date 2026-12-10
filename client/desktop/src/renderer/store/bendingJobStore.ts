import { create } from 'zustand'
import type { MoldDto, SavedBendCorrection } from '@shared/types'

// ── Bending mode (2026-09-05) — Otomatik akış varyantı ─────────────────────
// 'ai'   = tam otomatik + geri esneme + AI recipe hızlandırma
// 'semi' = büküm otomatik, geri esneme ölçümü/düzeltme USTAYA (skipAutoCorrect=true)
export type BendingModeId = 'ai' | 'semi'

// Boş boru alt tipi — profil seçiminde 'circle' için sorulur, DB'ye ProfileSubType olarak gider
export type PipeTypeId = 'DIKISLI' | 'ETLI'

// ── Bending direction selectable on the direction screen ────────────────────
// 'reverse' = C (UPN) ve T profillerin üçüncü yönü (TERS)
export type BendingDirectionId = 'left' | 'right' | 'other' | 'reverse'

// ── Bending method selectable on the method screen ──────────────────────────
export type BendingMethodId = 'ring' | 'arc' | 'spiral' | 'sivama'

// ── Ring bending measurements ────────────────────────────────────────────────
export interface RingBendingParams {
  /** Profile 1st edge dimension (mm) */
  A: number | null
  /** Profile 2nd edge dimension (mm) */
  B: number | null
  /** Profile wall thickness (mm) */
  S: number | null
  /** Bending diameter (mm) */
  R: number | null
  /** Machine speed (m/min) */
  H: number | null
  /** Step increment value */
  G: number | null
  /** Part length — profile total length (mm) */
  L: number | null
}

// ── Arc bending — tek segment parametreleri ────────────────────────────────
// 2026-08-24 refactor: eski akışta operatör sadece ilk segmenti veriyordu, gerisi
// interactive modal ile geliyordu. Yeni akışta TÜM P segment baştan ana ekranda
// alınır. Her segment kendi R/α/L değerlerine sahip.
export interface ArcSegmentParams {
  /** Bending radius (mm) — yarıçap (mapper backend'e ×2 = çap gönderir; hayır — Arc'ta segment yarıçap direkt gider) */
  R: number | null
  /** Bending angle α (degrees) — 0 < α < 180 */
  Alpha: number | null
  /** Flatness to next radius (mm) — ≥ 0 */
  L: number | null
}

// ── Arc bending measurements ──────────────────────────────────────────────────
export interface ArcBendingParams {
  /** Profile 1st edge dimension (mm) */
  A: number | null
  /** Profile 2nd edge dimension (mm) */
  B: number | null
  /** Profile wall thickness (mm) */
  S: number | null
  /** Number of arc bends (count) — segments.length ile eşleşir */
  P: number | null
  /** Total part length (mm) — operatörün fiziksel profil uzunluğu, güvenlik payı kontrolü için */
  LTotal: number | null
  /** Machine speed (m/min) */
  H: number | null
  /** Step increment value */
  G: number | null
  /**
   * P adet segment (2026-08-24 yeni akış). Operatör baştan hepsini ana ekranda girer,
   * mapper backend'e segments: [{ segmentOrder: 1, R, α, L }, ...] olarak gönderir.
   */
  segments: ArcSegmentParams[]
  /**
   * 2026-09-08: Arc planner (ONAYLA) sonucu. Segmentler backend'e orijinal sırada
   * gider ama true ise runtime handler ters iterasyon yapar (SegN önce). Null =
   * planner hiç çağrılmadı (eski akış — backward compat).
   */
  isReversedOrder?: boolean | null
}

// ── Spiral bending measurements ───────────────────────────────────────────────
export type SpiralDirection = 'left' | 'right'

export interface SpiralBendingParams {
  /** Profile 1st edge dimension (mm) */
  A: number | null
  /** Profile 2nd edge dimension (mm) */
  B: number | null
  /** Profile wall thickness (mm) */
  S: number | null
  /** Bending radius (mm) */
  R: number | null
  /** Part total length (mm) */
  L: number | null
  /** Machine speed (m/min) */
  H: number | null
  /** Spiral winding direction */
  Y: SpiralDirection | null
}

// ── Sivama bending measurements ───────────────────────────────────────────────
export interface SivamaBendingParams {
  /** Profile 1st edge dimension (mm) */
  A: number | null
  /** Profile 2nd edge dimension (mm) */
  B: number | null
  /** Profile wall thickness (mm) */
  S: number | null
  /** Target bending radius (mm) — backend'e ×2 = çap gider */
  R: number | null
  /** Bending angle (degrees) */
  X: number | null
  /** Part total length (mm) */
  L: number | null
  /** Machine speed (m/min) */
  H: number | null
  /** Sivama winding direction */
  Y: SpiralDirection | null
}

// ── Profile shapes selectable on the AI Bending profile screen ──────────────
export type BendingProfileId =
  | 'square-out'
  | 'square-in'
  | 'circle'
  | 'l-right'
  | 'i-bar'
  | 'h-bar'
  | 'c-channel'
  | 't-bar'
  | 'square-filled'
  | 'i-single'
  | 'circle-filled'
  | 'l-left'
  /** 2026-11-02 — özel kıvrım profili: SADECE kalıp kodundan gelir (profil ekranında kutusu yok). Hesap sadece A'yı kullanır. */
  | 'custom'

// ── API payload sent when a bending job is started ──────────────────────────
/**
 * All fields are required – nulls are validated out before sending.
 * Extend this as more screens are added.
 */
export interface StartBendingJobPayload {
  profileId:        BendingProfileId
  bendingDirection: BendingDirectionId
  bendingMethod:    BendingMethodId

  /** Present when bendingMethod === 'ring' */
  ringBending?: RingBendingParams

  /** Present when bendingMethod === 'arc' */
  arcBending?: ArcBendingParams

  /** Present when bendingMethod === 'spiral' */
  spiralBending?: SpiralBendingParams

  /** Present when bendingMethod === 'sivama' */
  sivamaBending?: SivamaBendingParams

  // Future fields (angle, speed, material, dimensions, repeatCount) go here
}

/**
 * Builds the API payload from the current store params.
 * Returns `null` when required fields are still missing (guards against
 * calling the API before the user has completed all screens).
 */
export function prepareBendingJobPayload(
  params: BendingJobParams,
): StartBendingJobPayload | null {
  const { profileId, bendingDirection, bendingMethod, ringBending, arcBending, spiralBending, sivamaBending } = params

  if (!profileId || !bendingDirection || !bendingMethod) return null

  if (bendingMethod === 'ring') {
    if (
      !ringBending ||
      ringBending.A === null ||
      ringBending.B === null ||
      ringBending.S === null ||
      ringBending.R === null ||
      ringBending.H === null ||
      ringBending.G === null ||
      ringBending.L === null
    ) {
      return null
    }
    return { profileId, bendingDirection, bendingMethod, ringBending }
  }

  if (bendingMethod === 'arc') {
    if (
      !arcBending ||
      arcBending.A === null ||
      arcBending.B === null ||
      arcBending.S === null ||
      arcBending.P === null ||
      arcBending.LTotal === null ||
      arcBending.H === null ||
      arcBending.G === null ||
      !arcBending.segments ||
      arcBending.segments.length !== arcBending.P
    ) {
      return null
    }
    // Her segment R/α/L dolu olmalı
    const allSegmentsValid = arcBending.segments.every(
      (s) => s.R !== null && s.Alpha !== null && s.L !== null,
    )
    if (!allSegmentsValid) return null
    return { profileId, bendingDirection, bendingMethod, arcBending }
  }

  if (bendingMethod === 'spiral') {
    if (
      !spiralBending ||
      spiralBending.A === null ||
      spiralBending.B === null ||
      spiralBending.S === null ||
      spiralBending.R === null ||
      spiralBending.L === null ||
      spiralBending.H === null ||
      spiralBending.Y === null
    ) {
      return null
    }
    return { profileId, bendingDirection, bendingMethod, spiralBending }
  }

  if (bendingMethod === 'sivama') {
    if (
      !sivamaBending ||
      sivamaBending.A === null ||
      sivamaBending.B === null ||
      sivamaBending.S === null ||
      sivamaBending.R === null ||
      sivamaBending.X === null ||
      sivamaBending.L === null ||
      sivamaBending.H === null ||
      sivamaBending.Y === null
    ) {
      return null
    }
    return { profileId, bendingDirection, bendingMethod, sivamaBending }
  }

  // Other methods don't require specific measurements
  return { profileId, bendingDirection, bendingMethod }
}

// ── STANDART SÜRÜM (2026-11-17) — elle hedef konum (BÜKÜM SONUCU / KAYITLI BÜKÜM) ──
/**
 * Doluyken orkestratör hedef konumu HESAPLAMAZ: iş pushDepthMm ile + manualTargetLocked=true kaydedilir
 * (backend StartJob XA1/YA1 yeniden hesabını atlar). stageNumber verilirse stage önerisi yerine o kullanılır.
 * resetJob ile temizlenir. AI sürümünde hiç set edilmez → davranış değişmez.
 */
export interface ManualTargetOverride {
  /** İtme derinliği (mm) — job.calculatedPistonPositionMm olarak gider */
  pushDepthMm: number
  stageNumber?: number | null
  /** Kayıtlı bükümden geldiyse kaydın id'si (BÜKÜM SONUCU'nda GÜNCELLE seçeneği) */
  savedBendId?: number | null
  /** Önceki düzeltmeler (kayıttan / önceki parçalardan) — BÜKÜM SONUCU geçmişi bununla başlar, KAYDET'te yazılır */
  corrections?: SavedBendCorrection[]
  /**
   * Hedefin ait olduğu parametre anahtarı (manualTargetKey). Operatör sonradan profil / A / çapı değiştirirse
   * anahtar tutmaz → orkestratör elle hedefi YOK SAYAR ve hedefi yeniden hesaplar (eski hedefle yanlış büküm olmasın).
   */
  paramsKey?: string
}

/** Elle hedefin geçerli olduğu parametreler: profil + metot + A + hedef çap (hedef konumu belirleyenler) */
export function manualTargetKey(params: BendingJobParams): string {
  const r = params.ringBending
  return [params.profileId, params.bendingMethod, r?.A ?? '', r?.R ?? ''].join('|')
}

// ── STANDART SÜRÜM (2026-11-17) — ÇOK AÇILI / SERPANTİN / SIVAMA düzeltme bağlamı ──
/**
 * ÇEMBER dışı metotlarda düzeltme parçaya değil YENİ PARÇAYA uygulanır: düzeltilmiş girdiler (R / G / X)
 * doğrudan metot parametrelerine yazılır (hedef konum kilidi YOK — orkestratör yeniden hesaplar).
 * Burada sadece operatörün İSTEDİĞİ (tasarım) değerler, kayıt bağlantısı ve düzeltme geçmişi tutulur.
 * resetJob ile temizlenir. AI sürümünde hiç set edilmez.
 */
export interface MethodRunContext {
  /** Tasarım hedefleri — alan id'si → değer (ÇOK AÇILI: R1..Rn · SERPANTİN/SIVAMA: R · SIVAMA: X) */
  targets: Record<string, number>
  /** Kayıtlı bükümden geldiyse kaydın id'si (BÜKÜM SONUCU'nda GÜNCELLE seçeneği) */
  savedBendId?: number | null
  /** Önceki düzeltmeler — BÜKÜM SONUCU geçmişi bununla başlar, KAYDET'te yazılır */
  corrections?: SavedBendCorrection[]
  /** methodParamsKey — operatör parametreleri sonradan elle değiştirirse bağlam geçersiz sayılır */
  paramsKey?: string
}

/** ÇEMBER dışı metot parametrelerinin anahtarı (profil + metot + metot ölçüleri) */
export function methodParamsKey(params: BendingJobParams): string {
  const m = params.bendingMethod
  const body =
    m === 'arc' ? params.arcBending : m === 'spiral' ? params.spiralBending : m === 'sivama' ? params.sivamaBending : null
  return JSON.stringify([params.profileId, m, body ?? null])
}

// ── Parameters that will be collected across multiple screens ────────────────
export interface BendingJobParams {
  /** Profile shape selected on the AI Bending profile screen */
  profileId: BendingProfileId | null

  /** Boş boru (profileId 'circle') alt tipi; diğer profillerde null (2026-10-11) */
  profileSubType: PipeTypeId | null

  /** Bending mode — Otomatik/AI vs Yarı Otomatik (2026-09-05) */
  bendingMode: BendingModeId | null

  /** Bending direction selected on the direction screen */
  bendingDirection: BendingDirectionId | null

  /** Bending method selected on the method screen */
  bendingMethod: BendingMethodId | null

  /** Ring bending measurement parameters (set across multi-step screen) */
  ringBending: RingBendingParams | null

  /** Arc bending measurement parameters (set across multi-step screen) */
  arcBending: ArcBendingParams | null

  /** Spiral bending measurement parameters (set across multi-step screen) */
  spiralBending: SpiralBendingParams | null

  /** Sivama bending measurement parameters (set across multi-step screen) */
  sivamaBending: SivamaBendingParams | null

  /**
   * Bending angle in degrees (0–360).
   * Set on the angle selection screen (future).
   */
  angle: number | null

  /**
   * Bending speed in m/min.
   * Set on the speed/force screen (future).
   */
  speedMPerMin: number | null

  /**
   * Material type (e.g. "steel", "aluminium", "stainless").
   * Set on the material screen (future).
   */
  material: string | null

  /**
   * Profile cross-section width in mm.
   * Set on the dimension screen (future).
   */
  widthMm: number | null

  /**
   * Profile cross-section height in mm.
   * Set on the dimension screen (future).
   */
  heightMm: number | null

  /**
   * Wall thickness in mm.
   * Set on the dimension screen (future).
   */
  thicknessMm: number | null

  /**
   * Number of bending repetitions requested.
   * Set on the quantity screen (future).
   */
  repeatCount: number | null

  /**
   * Vals topu (kalıp) dizilimi ekranında operatör onay verdi mi.
   * Parça yükleme sayfası bu onay olmadan açılmaz (dizilim ekranına yönlendirir).
   */
  rollArrangementConfirmed: boolean

  /**
   * Bulut v2 kalıp kodu (BULUT_API_V2.md §2.4) — ÖZEL KIVRIM PROFİLLERİ → KALIP KODU ekranında seçildi.
   * Doluyken: profileId + A/B/S kalıptan gelir ve ölçü ekranında KİLİTLİ; yön sayfası atlanır
   * (bendingDirection = NO_DIRECTION_DEFAULT); iş kaydına moldCode yazılır. Normal profil seçilince null.
   */
  moldCode: string | null

  /** Seçilen kalıbın kaydı (ölçüler, önerilen adım) — moldCode ile birlikte set/sıfırlanır */
  mold: MoldDto | null

  /** STANDART SÜRÜM (2026-11-17) — elle hedef konum; null = hedef hesaplanır (bugünkü davranış) */
  manualTarget: ManualTargetOverride | null

  /** STANDART SÜRÜM (2026-11-17) — ÇEMBER dışı metot düzeltme bağlamı; null = ilk büküm (bugünkü davranış) */
  methodRun: MethodRunContext | null

  /**
   * STAGE SEÇİMİ (2026-11-26) — operatörün ölçü ekranında önerilen yerine seçtiği stage. profileA ile birlikte
   * tutulur: A değişirse geçersiz (önerilen kullanılır). null = önerilen stage (bugünkü davranış).
   */
  stageChoice: { profileA: number; stageNumber: number } | null

  /** MALZEME SERTLİĞİ (2026-12-10) — ölçü ekranında seçilir; null = NORMAL. İşe yazılır, eksen kaymasını belirler. */
  materialHardness: 'SOFT' | 'NORMAL' | 'HARD' | null
}

// ── Store state + actions ────────────────────────────────────────────────────
interface BendingJobState {
  params: BendingJobParams

  /** Replace a subset of params (keeps other fields intact). */
  setParams: (partial: Partial<BendingJobParams>) => void

  /** Reset all params back to their null/default values. */
  resetJob: () => void
}

const INITIAL_PARAMS: BendingJobParams = {
  profileId:        null,
  profileSubType:   null,
  bendingMode:      null,
  bendingDirection: null,
  bendingMethod:    null,
  ringBending:      null,
  arcBending:       null,
  spiralBending:    null,
  sivamaBending:    null,
  angle:        null,
  speedMPerMin: null,
  material:     null,
  widthMm:      null,
  heightMm:     null,
  thicknessMm:  null,
  repeatCount:  null,
  rollArrangementConfirmed: false,
  moldCode: null,
  mold: null,
  manualTarget: null,
  methodRun: null,
  stageChoice: null,
  materialHardness: null,
}

export const useBendingJobStore = create<BendingJobState>((set) => ({
  params: { ...INITIAL_PARAMS },

  setParams: (partial) =>
    set((state) => ({
      params: { ...state.params, ...partial },
    })),

  resetJob: () =>
    set({ params: { ...INITIAL_PARAMS } }),
}))
