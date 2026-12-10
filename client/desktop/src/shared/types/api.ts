import type { SafeGonyeReport } from './safe-gonye'
// Engine API (port 5000) request/response şekilleri.

// POST /api/bending/calculate
export interface BendingCalculateRequest {
  ballDiameter: number
  thickness: number
  centerDistance: number
  targetBendingDiameter: number
  xA1: number
  yA1: number
  theta: number
  /** 2026-12-10 malzeme sertliği eksen kayması (mm) — değişken top çapı formülünde 0,82 yerine (yoksa ayardaki) */
  axisOffsetMm?: number
}

export interface BendingCalculateResponse {
  success: boolean
  pistonPosition: number
  xArc: number
  yArc: number
  discriminant: number
  ballRadius: number
  arcRadius: number
  k: number
  r2: number
  error?: string
}

// POST /api/bending/geometric/preview
export interface BendingPreviewRequest {
  targetPositionMm: number
  partLengthMm: number
  safetyMarginMm: number
  stepDistanceMm: number
  activeSensorSide: 'Left' | 'Right'
  firstStepDistanceMm?: number | null
  // EXCEL 32 — makine geometrisi (calculate'e verilenlerin aynısı). Hepsi verilirse backend
  // her pasoStep'e expectedRadiusMm (beklenen yarıçap, sadece gösterim) ekler.
  ballDiameterMm?: number
  /** BendingCalculator "Thickness" = profil kenar A (duvar kalınlığı S değil) */
  thicknessMm?: number
  centerDistanceMm?: number
  xA1?: number
  yA1?: number
  thetaDeg?: number
}

export interface BendingPreviewResponse {
  success: boolean
  totalPasos: number
  pasoSteps: PasoStep[]
  error?: string
}

// Backend Core/Models/BendingCalculation.cs PasoStep
export interface PasoStep {
  pasoNumber: number
  activeSide: 'Left' | 'Right'
  activePistonTargetMm: number
  passivePistonTargetMm: number
  rotationDirection: number
  rotationDistanceMm: number
  isRepeatPaso: boolean
  /** Paso sonunda beklenen yarıçap (mm) — geometri verilmediyse / düzse null (eski backend: alan yok) */
  expectedRadiusMm?: number | null
}

// GET /api/preparation/recommend-stage?profileA={mm}
export interface RecommendStageResponse {
  stageNumber: number
  stageId: number
  name: string
  maxProfileAMm: number
  leftOffsetMm: number
  rightOffsetMm: number
  lowerOffsetMm: number
  reason: string
}

export interface RecommendStageError {
  error: string
  profileA: number
  maxConfiguredMaxProfileAMm: number
}

// POST /api/preparation/stage
export interface ApplyStageRequest {
  targetStage: number
  speedPercent: number
}

// POST /api/preparation/gonye — backend PreparationResult (başarısızlıkta 400 + aynı gövde)
export interface GonyeResult {
  success: boolean
  errorMessage: string | null
  /** (2026-11-19) GÜVENLİ GÖNYE raporu (eski backend'de yok) */
  safeGonye?: SafeGonyeReport | null
  /** HTTP durum kodu (409 = onay gerekli, 403 = yetki) — ağ hatasında yok */
  status?: number
}

// POST /api/bending/arc/validate-plan — 2026-09-08
// Operatör segmentleri girip ONAYLA'ya basınca backend ArcExtensionPlanner çağrılır.
// Bükülebilirlik (XA1) + ölçülebilirlik (850mm) kontrolü + gerekiyorsa parça uzatma
// + sıralama tersine çevirme kararı.
export interface ValidateArcPlanRequest {
  partLengthMm: number
  /** |XA1| mutlak (mm). 0 gönderilirse backend default 465 (Stage 2) kullanır. */
  xa1AbsMm: number
  /** Profil A (mm) — backend ölçülebilirlik için stage seçer (stage |XA1| = ölçüm mesafesi). 0 → xa1AbsMm. */
  profileAMm?: number
  /** (2026-11-26) Operatörün seçtiği stage — uygunsa ölçüm mesafesi onun |XA1|'i; yoksa önerilen */
  stageNumber?: number
  segments: ValidateArcPlanSegment[]
}

export interface ValidateArcPlanSegment {
  segmentOrder: number
  /** YARIÇAP (mm). UI çap topluyorsa /2 gönder. */
  radiusMm: number
  angleDeg: number
  /** Bu segment sonrası düz mesafe. Seg1 için: leading straight. */
  straightAfterMm: number
}

export type ArcExtensionSide = 'None' | 'Leading' | 'Trailing'

export interface ValidateArcPlanResponse {
  success: boolean
  error?: string
  isReversed?: boolean
  extensionMm?: number
  side?: ArcExtensionSide
  isMeasurementOnly?: boolean
  adjustedPartLengthMm?: number
  adjustedSegments?: ValidateArcPlanSegment[]
  warningMessage?: string
  /** 2026-11-05: girildiği haliyle (normal sıra, uzatmasız) büküm sorunu — null = bükülebilir (Türkçe ayrıntı) */
  bendIssue?: string | null
  /** girildiği haliyle ölçüm sorunu — null = ölçülebilir (Türkçe ayrıntı) */
  measureIssue?: string | null
  /** girildiği haliyle olur ama ortadan bükülecek bir kıvrım sıkıştırılmış kesite denk geliyor */
  orderIssue?: boolean
}

// GET /api/bending-job/{id}/resume-status — acil stop kesintisi sonrası (2026-11-01)
export interface ResumeStatusResponse {
  canResume: boolean
  /** Devam edilemiyorsa sebep */
  reason: string | null
  alertCode: number | null
  /** Kesilen adım (backend ResumePhase) */
  phase: string | null
  completedPasos: number
  /** DEVAM ET öncesi sağlanmamış koşullar (Türkçe, ekranda gösterilir) */
  pendingChecks: string[]
}

export interface ResumeActionResponse {
  success: boolean
  error?: string | null
  message?: string | null
}

// POST /api/preparation/unload — tahliye (SEKIL-18): geri sayım sonrası üst top geri + rotasyon
export interface UnloadPartRequest {
  /** Üst top kaç mm geri çekilsin (≥ 0) */
  upperRetractMm: number
  /** Rotasyon mesafesi (mm), işaret = yön (+ ileri / − geri) */
  rotationMm: number
  /** (2026-11-01) SÜRELİ rotasyon (sn), işaret = yön. ≠ 0 ise rotationMm yok sayılır — üst top açıkken
   *  alt top (encoder) dönmediği için mesafe ölçülemez. Backend |max| 60 sn. */
  rotationSeconds?: number
}

// POST /api/preparation/unload cevabı — 200 / 400 / 409'da hep bu şekil (hata → success=false + errorMessage).
export interface UnloadPartResponse {
  success: boolean
  errorMessage: string | null
  /** Gerçekte uygulanan üst top geri çekme (mm) — güvenli limite göre kırpılmış olabilir */
  appliedUpperRetractMm: number
  /** Gerçekte uygulanan işaretli rotasyon (mm) */
  appliedRotationMm: number
  /** Tahliye POST /api/preparation/unload/stop ile yarıda kesildi */
  cancelled: boolean
}

// POST /api/preparation/unload/stop (gövde yok) — devam eden tahliyeyi keser, üst top + rotasyonu durdurur.
// Tahliye yoksa da güvenle durdurur (success=true).
export interface StopUnloadResponse {
  success: boolean
  errorMessage: string | null
}

// Yağ ısıtma programı — Bending API /api/oil-heating/{start,stop,status}
export type OilHeatingState = 'Idle' | 'Gonye' | 'Heating' | 'Returning' | 'Completed' | 'Stopped' | 'Failed'
export interface OilHeatingStatus {
  state: OilHeatingState
  message: string | null
  targetTempC: number
  speedPercent: number
  maxMinutes: number
  startTempC: number | null
  currentTempC: number | null
  cycles: number
  startedAt: string | null
  finishedAt: string | null
  elapsedSec: number
  stopRequested: boolean
  active: boolean
}
export interface OilHeatingStartRequest {
  targetTempC?: number
  speedPercent?: number
  maxMinutes?: number
}
export interface OilHeatingResult {
  success: boolean
  errorMessage: string | null
  status: OilHeatingStatus | null
}

// BASINÇ DÜŞÜŞ TESTİ — Bending API /api/pressure-drop-test/{start,stop,status} (Admin Ayarları > TEST)
export type PressureDropTestState = 'Idle' | 'Running' | 'Detected' | 'NotDetected' | 'Stopped' | 'Failed'
export type PressureDropTestSide = 'Left' | 'Right'
export interface PressureDropTestSample {
  elapsedMs: number
  positionMm: number
  s1: number
  s2: number
  peakS1: number
  peakS2: number
  /** pencere tepesi − şimdiki (bar) */
  dropS1: number
  dropS2: number
}
export interface PressureDropDetection {
  elapsedMs: number
  positionMm: number
  sensor: 'S1' | 'S2'
  fromBar: number
  toBar: number
  alsoOtherSensor: boolean
}
export interface PressureDropTestStatus {
  state: PressureDropTestState
  message: string | null
  side: PressureDropTestSide | null
  speedPercent: number
  dropBar: number
  windowMs: number
  minBaseBar: number
  settingsDropBar: number
  settingsWindowMs: number
  settingsMinBaseBar: number
  startPositionMm: number
  targetPositionMm: number
  elapsedMs: number
  currentPositionMm: number | null
  s1: number
  s2: number
  peakS1: number
  peakS2: number
  dropS1: number
  dropS2: number
  maxDropS1: number
  maxDropS2: number
  maxS1: number
  maxS2: number
  detectedAt: PressureDropDetection | null
  /** Drop · EndOfStroke · Stall · Stopped · Cancelled · Safety · PlcDisconnected · CommandRejected · Timeout · Error */
  endReason: string | null
  sampleCount: number
  csvPath: string | null
  /** CSV dosya adı — KAYITLAR ekranında açılır (GET /api/pressure-drop-test/logs/{fileName}) */
  csvFileName?: string | null
  startedAt: string | null
  finishedAt: string | null
  stopRequested: boolean
  active: boolean
  recentSamples: PressureDropTestSample[]
}
export interface PressureDropTestStartRequest {
  side: PressureDropTestSide
  speedPercent: number
  dropBar?: number
  windowMs?: number
  minBaseBar?: number
}
// 2026-11-30 GÜVENLİ KAPATMA — GET /api/machine/shutdown-check
export interface ShutdownCheck {
  /** meşgul durum yok → kapatılabilir */
  canShutdown: boolean
  /** gönye yapılabilir (ayar açık, meşgul değil, arıza yok) */
  canGonye: boolean
  gonyeEnabled: boolean
  motorRunning: boolean
  plcConnected: boolean
  /** büküm / tahliye / test / hareket — bitene kadar kapatma yok */
  busy: string[]
  /** acil stop / faz / termik / PLC yok — gönye yok, gönyesiz kapatılabilir */
  faults: string[]
}
// 2026-11-29 SENSÖR DENEMESİ (Admin > TEST) — POST /api/sensor-test { side } → bükümdeki geri esneme ölçümünün aynısı
export type SensorTestSide = 'Left' | 'Right'
export interface SensorTestSample {
  /** okumaya başlamadan bu yana ms */
  ms: number
  raw: number
}
export interface SensorTestDiagnostics {
  /** STABLE = sabitlenme (temas + N ardışık okuma) · LEGACY = eski kayan pencere MAX */
  mode: 'STABLE' | 'LEGACY' | (string & {})
  outcome: string
  baselineRaw: number
  contactMinPulses: number
  tolerancePulses: number
  stableSampleCount: number
  maxDurationMs: number
  /** 2026-11-30 temastan sonra şok beklemesi ms (0 = yok; eski backend göndermez) */
  settleMs?: number
  /** bekleme bittikten sonraki ilk okuma (0'dan), yoksa -1 */
  settleEndIndex?: number
  /** temasın başladığı okuma (0'dan), yoksa -1 */
  contactIndex: number
  /** sabit sayılan okumalar (0'dan), sabitlenmediyse -1 */
  stableFrom: number
  stableTo: number
  peakDeviationPulses: number
  samples: SensorTestSample[]
}
export interface SensorTestResult {
  success: boolean
  error: string | null
  side?: string
  /** 2026-12-01 rulman düzeltmesinden önceki R ve düşülen rulman yarıçapı (kapalıyken 0; eski backend göndermez) */
  rawRadiusMm?: number | null
  rollerRadiusMm?: number | null
  sensorValueMm?: number | null
  sensorRawValue?: number | null
  radiusMm?: number | null
  diameterMm?: number | null
  halfWidthMm?: number | null
  measurementDurationMs?: number | null
  totalDurationMs?: number
  pneumaticExtendWaitMs?: number
  pneumaticRetractWaitMs?: number
  sampleDurationMs?: number
  diagnostics?: SensorTestDiagnostics | null
}
export interface PressureDropTestResult {
  success: boolean
  errorMessage: string | null
  status: PressureDropTestStatus | null
}
// GET /api/pressure-drop-test/logs (+ /{fileName}) — geçmiş test kayıtları (CSV'den okunur)
/** Detected · NotDetected · Stopped · Failed · Running (şu an yazılıyor) · Incomplete (sonuç satırı yok) */
export type PressureDropTestLogState = 'Detected' | 'NotDetected' | 'Stopped' | 'Failed' | 'Running' | 'Incomplete' | (string & {})
export interface PressureDropTestLogSummary {
  /** pdt-yyyyMMdd-HHmmss-Sol|Sag.csv */
  fileName: string
  /** makinenin yerel saati (ofsetli ISO) */
  startedAt: string | null
  side: PressureDropTestSide | null
  speedPercent: number | null
  targetPositionMm: number | null
  startPositionMm: number | null
  endPositionMm: number | null
  dropBar: number | null
  windowMs: number | null
  minBaseBar: number | null
  minSamples: number | null
  /** test başlarken kayıtlı ayar (eski kayıtlarda null) */
  settingsDropBar: number | null
  settingsWindowMs: number | null
  settingsMinBaseBar: number | null
  state: PressureDropTestLogState
  message: string | null
  endReason: string | null
  detectedAt: PressureDropDetection | null
  maxDropS1: number
  maxDropS2: number
  maxS1: number
  maxS2: number
  sampleCount: number
  durationMs: number
}
export interface PressureDropTestLogSample extends PressureDropTestSample {
  /** pencere karar verebilecek kadar dolu */
  ready: boolean
  /** bu örnekte düşüş algılandı */
  detected: boolean
}
export interface PressureDropTestLogDetail extends PressureDropTestLogSummary {
  samples: PressureDropTestLogSample[]
}

// POST /api/bending-job/{id}/start  (no body)
export interface StartJobResponse {
  success: boolean
  message?: string
  jobId?: number
  error?: string
}

// Manuel control commands

export type JogDirection = -1 | 0 | 1
export type PistonName = 'right' | 'left' | 'upper' | 'lower'
export type PneumaticSide = 'right' | 'left'

export interface PistonJogRequest {
  piston: PistonName
  direction: JogDirection
  speedPercent: number
}

export interface PistonPositionRequest {
  piston: PistonName
  positionMm: number
  speedPercent: number
}

export interface PistonPressureRequest {
  piston: PistonName
  pressureBar: number
  speedPercent: number
  /** Backend PressureRequest.Direction: 1 = ileri (parçaya doğru), -1 = geri. Verilmezse 1 (ileri). */
  direction?: 1 | -1
}

export interface RotationJogRequest {
  direction: JogDirection
  speedPercent: number
}

export interface RotationPositionRequest {
  position: number
  speedPercent: number
}

export interface RotationDistanceRequest {
  distance: number
  speedPercent: number
}

export interface PneumaticRequest {
  side: PneumaticSide
  direction: JogDirection
}

// Yan dayama (side support) — 3 tip × 2 taraf, basılı-tut pattern.
// mouseDown → direction=1|-1, mouseUp/mouseLeave → direction=0.
export type SideSupportSide = 'left' | 'right'
export type SideSupportType = 'joint' | 'body' | 'reel'

export interface SideSupportRequest {
  side: SideSupportSide
  type: SideSupportType
  direction: JogDirection
}

/** (2026-11-20) Yan dayamayı konuma gönder — mm = ekranda gösterilen cetvel değeri (ofset dahil) */
export interface SideSupportPositionRequest {
  side: SideSupportSide
  type: SideSupportType
  mm: number
}

// Bağlantı durumu — connection manager'dan UI'a gelir.
export type ConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error'

export interface ConnectionStatus {
  engineHttp: ConnectionState
  machineHub: ConnectionState
  dataApiHttp: ConnectionState
  corventaHub: ConnectionState
  lastError?: string
  lastStateUpdateAt?: string // ISO timestamp — watchdog için
}
