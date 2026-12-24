// Backend BendingJob entity (Core/Entities/BendingJob.cs) yansıması.
// DataAPI POST /api/bending-jobs body'si bu şekli kabul eder.

import type {
  BendingDirection,
  BendingJobStatus,
  BendingMethod,
  ProfileType,
} from './enums'

export interface BendingJob {
  id: number

  // Lifecycle
  status: BendingJobStatus
  createdAt: string
  startedAt: string | null
  completedAt: string | null

  // Profile
  profileType: ProfileType
  profileSubType?: string | null
  /** 2026-12-01 profil büküm ayarı anahtarı (backend Core/Models/ProfileBend) + büküm başı kararı (StartJob yazar) */
  profileKey?: string | null
  /** 2026-12-09 üretim seviyesi (ana ekran TOLERANS seçimi) — geri esneme ölçüm okuma sayısı (STANDARD = tek okuma) */
  productionLevel?: 'PRECISE' | 'STANDARD' | null
  /** 2026-12-10 malzeme sertliği (ölçü ekranı seçimi): SOFT | NORMAL | HARD — eksen kayması (backend Core/Models/MaterialHardness) */
  materialHardness?: MaterialHardness | null
  /** StartJob'un uyguladığı eksen kayması (mm) — null = uygulanmadı */
  axisOffsetMm?: number | null
  planClampMode?: 'PRESSURE' | 'POSITION' | null
  planClampExtraMm?: number | null
  planRotationMode?: 'SWAP' | 'SINGLE' | null
  planSideSupportMode?: 'AUTO' | 'FIXED' | null
  planSingleRotationReason?: 'PROFILE' | 'SHORT_PART' | null
  direction: BendingDirection
  method: BendingMethod

  profileA: number
  profileB: number
  profileS: number
  targetDiameterMm: number
  profileH: number | null
  profileG: number | null

  // Part
  partLengthMm: number
  activeSensorSide: 'Left' | 'Right'
  valsCode: string | null

  // Bending parameters
  stepDistanceMm: number
  firstStepDistanceMm: number | null
  safetyMarginMm: number
  zeroResetDistanceMm: number
  pistonSpeedPercent: number
  rotationSpeedPercent: number
  slackDistanceMm: number | null
  slackPressureBar: number
  clampPressureBar: number
  toleranceMm: number

  // Machine geometry
  ballDiameterMm: number
  centerDistanceMm: number
  thetaDeg: number
  xA1: number
  yA1: number

  // Calculated
  calculatedPistonPositionMm: number | null
  /** STANDART SÜRÜM (2026-11-17) — true: StartJob XA1/YA1 yeniden hesabını atlar, calculatedPistonPositionMm aynen
   *  itme derinliği olarak kullanılır (elle düzeltilmiş / kayıtlı büküm). Eski backend: alan yok (= false). */
  manualTargetLocked?: boolean

  // Progress
  totalPasos: number
  completedPasos: number
  currentPaso: number | null

  // Results
  measuredDiameterMm: number | null
  finalLeftPositionMm: number | null
  finalRightPositionMm: number | null
  durationSeconds: number | null

  // Error
  errorMessage: string | null
  failedAtPaso: number | null
  /** EXCEL 33 — kıvrımda hatalı/geçersiz ölçüm oldu → bulut senkronu bu işi göndermez (eski backend: alan yok) */
  hasFailedMeasurement?: boolean
  /** 2026-11-01 — kesinti (Status=Interrupted): alarm kodu (536 acil stop, 537 termik, 538 faz, 111 basınç düşüşü) */
  interruptAlertCode?: number | null
  interruptedAt?: string | null
  /** Kaldığı yerden devam edilebilir mi (bilgi; kesin karar GET resume-status) */
  resumeAvailable?: boolean
  resumeCount?: number
  failedMeasurementReason?: string | null

  // User
  operatorName: string | null
  /** Bulut v2 (BULUT_API_V2.md §2.4): kalıp kodundan oluşturulan işte kalıp kodu; diğerlerinde null / yok */
  moldCode?: string | null
  notes: string | null

  // Arc segments — server BendingJob.Segments nav property'sini include eder.
  // Arc dışı method'larda null/undefined. ArcNextSegmentModal kümülatif boy hesabı için okur.
  segments?: BendingSegmentInput[]
}

// Arc (çok açılı) bending — ilk segment payload'u (backend BendingSegment entity'si)
// Sonraki segment'ler POST /api/bending-job/{id}/next-segment ile interactive eklenir.
export interface BendingSegmentInput {
  segmentOrder: number  // 1 from UI (Create body); 2+ via interactive
  radiusMm: number      // yarıçap (UI'daki R direkt, /2 yok)
  angleDeg: number      // α — 0 < α < 180
  straightAfterMm: number  // L_düz, ≥ 0
}

/** 2026-12-10 malzeme sertliği — YUMUŞAK / NORMAL / SERT */
export type MaterialHardness = 'SOFT' | 'NORMAL' | 'HARD'

// UI'dan job kaydederken gönderilecek minimum alanlar.
// Geri kalan field'lar backend default'larından gelir (DataAPI tarafında ileride netleştirilecek).
// Şu an için backend tüm alanları kabul ediyor; mapper bu interface'i full BendingJob'a çevirir.
export interface BendingJobCreateRequest {
  profileType: ProfileType
  /** Profil alt tipi — boş boru: 'DIKISLI' | 'ETLI'; diğerlerinde null */
  profileSubType?: string | null
  /** 2026-12-01 profil büküm ayarı anahtarı (constants/profileBend.ts profileBendKeyOf) */
  profileKey?: string | null
  /** 2026-12-09 üretim seviyesi (ana ekran TOLERANS seçimi): HASSAS → PRECISE, STANDART → STANDARD */
  productionLevel?: 'PRECISE' | 'STANDARD' | null
  /** 2026-12-10 malzeme sertliği (ölçü ekranı seçimi): SOFT | NORMAL | HARD — eksen kayması (backend Core/Models/MaterialHardness) */
  materialHardness?: MaterialHardness | null
  direction: BendingDirection
  method: BendingMethod

  profileA: number
  profileB: number
  profileS: number
  targetDiameterMm: number
  profileH?: number | null
  profileG?: number | null

  partLengthMm: number
  activeSensorSide: 'Left' | 'Right'

  stepDistanceMm: number
  totalPasos?: number
  calculatedPistonPositionMm?: number | null
  /** STANDART SÜRÜM (2026-11-17) — elle hedef: true iken backend calculatedPistonPositionMm'i yeniden hesaplamaz */
  manualTargetLocked?: boolean

  // Arc-only fields (Method=Arc ise zorunlu; diğer method'larda null)
  totalSegmentCount?: number | null       // P
  arcStepDistanceMm?: number | null       // G — Arc'a özel job-level adım
  kivrimHizMetreDakika?: number | null    // H (m/min) — Arc'a özel hız
  segments?: BendingSegmentInput[]        // İlk segment burada; sonrakiler interactive
  // 2026-09-08: UI planner (ArcExtensionPlanner) ters sıralamayı önerdiyse true.
  // Segmentler DB'ye orijinal user-input sırada gider; runtime handler ters çevirir.
  isReversedArcOrder?: boolean | null

  // Sivama-only field (Method=Sivama ise zorunlu; diğer method'larda null)
  sivamaAngleDeg?: number | null          // X — Sıvama ilk rotasyon açısı (derece)

  // Operator metadata
  operatorName?: string | null
  /** Kalıp kodu (MMM-AAA-BBB-SS[-VV]) — sadece kalıp akışında gönderilir (BULUT_API_V2.md §2.4) */
  moldCode?: string | null
  notes?: string | null

  // İleride DataAPI default'lara bağlanırsa bu alanlar opsiyonel kalacak.
  safetyMarginMm?: number
  pistonSpeedPercent?: number
  rotationSpeedPercent?: number
  slackPressureBar?: number
  clampPressureBar?: number
  toleranceMm?: number
  ballDiameterMm?: number
  centerDistanceMm?: number
  thetaDeg?: number
  xA1?: number
  yA1?: number
  zeroResetDistanceMm?: number
}

// AI RECIPE FAZ 4B UI (2026-09-04) — bir dairesel bukum baslamadan onceki eslesme kontrolu
export interface SimilarBendingJobRequest {
  targetDiameterMm: number
  partLengthMm: number
  stepDistanceMm: number
  profileA: number
  profileB: number
  profileS: number
  ballDiameterMm: number
  // Opsiyonel — SignalR /machineHub'dan MachineState.Sensors.OilTempC verilirse ±2°C filtre uygulanir
  oilTempC?: number
}

export interface SimilarBendingJobIteration {
  iterationOrder: number
  measuredDiameterMm: number
  errorMm: number
  correctionPistonPositionMm: number
  measurementSide: string
  isWithinTolerance: boolean
}

export interface SimilarBendingJobResponse {
  // null = eslesme yok, ilk kez bu parametre kombinasyonu.
  match: {
    id: number
    durationSeconds: number
    totalSpringbackIterations: number
    createdAt: string
    completedAt: string
    oilTempAtStartC?: number | null
    oilTempAvgC?: number | null
    recipeUsedFromJobId?: number | null
  } | null
  iterations: SimilarBendingJobIteration[]
  /** (2026-11-04) Reçete olarak uygulanacak iterasyon indeksi; null/yok = kayıt var ama reçete olamaz (düzeltmesiz / toleransa girmemiş) */
  recipeIndex?: number | null
}

// Bending pipeline ilerlemesi (SignalR /machineHub "BendingProgress" event'i).
export interface BendingProgress {
  jobId: number
  completedPasos: number
  totalPasos: number
  percentComplete: number
  message: string

  // Arc interactive flow — FullCircle job'larında her zaman false/null.
  // awaitingArcSegmentInput=true iken UI SEKIL-14-LP modal'ı açıp R/α/L sorar,
  // POST /api/bending-jobs/{id}/segments ile DataApi'ye gönderir, modal kapanır.
  awaitingArcSegmentInput?: boolean
  completedSegmentOrder?: number | null
  totalSegmentCount?: number | null

  // Serpantin flow — pipeline yan dayama ayarı için operatör onayı bekliyor.
  // true iken UI büyük "DEVAM ET" butonu göster, tıklanınca
  // POST /api/bending-job/{id}/confirm-side-support çağrılır.
  awaitingSideSupportConfirmation?: boolean

  // Arc ölçüm hatası retry akışı (2026-08-18):
  //   awaitingMeasurementRetry=true iken UI MODAL 1 (Retract + Remeasure) açar.
  //   pneumaticRetractedForRetry=true olunca Modal 1'de "Tekrar Ölç" butonu AKTİF olur.
  //   awaitingMeasurementFinalDecision=true iken UI MODAL 2 (Finish + Skip) açar.
  //   POST /api/bending-job/{id}/measurement-retry-action ile action gönderilir.
  awaitingMeasurementRetry?: boolean
  pneumaticRetractedForRetry?: boolean
  awaitingMeasurementFinalDecision?: boolean
  prevMeasuredRadiusMm?: number | null
  lastMeasuredRadiusMm?: number | null
  targetRadiusMm?: number | null
  measurementRetrySegmentOrder?: number | null
  measurementRetryIteration?: number | null

  // Canlı yarıçap (mm, 2026-10-11) — backend aktif piston konumundan, metodun kendi
  // hesap girdileriyle (eksen mesafesi, stage XA1/offset) ters hesaplar. Sadece gösterim.
  // null/undefined → hesap yok (düzlük, temas öncesi, eski backend) → statik etiket.
  currentRadiusMm?: number | null
  // EXCEL 32 — o an bükülen pasonun GERÇEK aktif piston hedefinden beklenen R (mm, sadece gösterim).
  // null/undefined → adaptif paso 1, Arc/Serpantin, eski backend → statik etiket.
  currentPasoExpectedRadiusMm?: number | null
  // 2026-12-01 (kullanıcı) — son geri esneme ölçümü (büküm üst ekranında gösterilir); null = henüz ölçüm yok
  lastMeasurement?: BendingMeasurementInfo | null
}

export interface BendingMeasurementInfo {
  /** kaçıncı ölçüm (dairesel: geri esneme iterasyonu; çok açılı: segment içi) */
  iteration: number
  side?: 'Left' | 'Right' | string | null
  success: boolean
  diameterMm?: number | null
  targetDiameterMm: number
  toleranceMm?: number | null
  /** ölçülen − hedef (mm) */
  differenceMm?: number | null
  /** çok açılıda null (kendi kuralı) */
  withinTolerance?: boolean | null
  segmentOrder?: number | null
  error?: string | null
  /** 2026-12-02 ölçüm doğrulaması notu (ör. "3 ÖLÇÜM ORTALAMASI") */
  note?: string | null
  /** 2026-12-02 bu işte HATALI işaretli sensörler */
  faultySides?: string[] | null
  measuredAt?: string
}

// ─────────────────────────────────────────────────────────────
// BÜKÜM GEÇMİŞİ (Ayarlar > Büküm Geçmişi) — DataApi GET /api/bending-jobs + GET /api/bending-logs
// ─────────────────────────────────────────────────────────────

/** GET /api/bending-jobs sorgusu — en yeni önce (CreatedAt desc). limit backend'de 1..1000'e sıkıştırılır. */
export interface BendingJobListQuery {
  limit?: number
  /** BendingJobStatus sayısal değeri (verilmezse hepsi) */
  status?: BendingJobStatus
}

/**
 * Backend BendingLog entity'si. Timestamp UTC'dir ama DataApi "Z" eki olmadan yazabilir
 * (SQLite DateTimeKind.Unspecified) — ekranda UTC kabul edilip yerel saate çevrilir.
 * Category: Piston/Rotation/Pneumatic/Valve/Springback/Safety/General/Step… özet loglar;
 * "Adım" = bölüm başlığı, "Okuma" = ölçümün ham okumaları (sadece TÜMÜ);
 * "Detay" = iş süresince Bending API'nin tüm ILogger çıktıları (Warning → mesaj "[UYARI] " önekli).
 */
export interface BendingLogEntry {
  id: number
  bendingJobId: number
  timestamp: string
  category: string
  message: string
  value1: number | null
  value2: number | null
  value3: number | null
  /** "positionMm|speedPercent" — Value1/2/3 etiketleri */
  valueLabels: string | null
  isError: boolean
}

/** GET /api/bending-logs?jobId=&category=&errorsOnly=&limit= — kronolojik (en eski → en yeni), limit ≤ 20000 */
export interface BendingLogQuery {
  jobId: number
  category?: string
  errorsOnly?: boolean
  limit?: number
}

export interface BendingLogsResponse {
  jobId: number
  count: number
  logs: BendingLogEntry[]
}

/** Log dışa aktarma — main süreç kayıt penceresi açar; seçilen uzantıya göre txt veya csv yazılır */
export interface BendingLogExportRequest {
  defaultFileName: string
  /** Kayıt penceresi başlığı (renderer çevirir) */
  dialogTitle?: string
  txt: string
  csv: string
}

export interface BendingLogExportResult {
  ok: boolean
  cancelled?: boolean
  path?: string
  error?: string
}
