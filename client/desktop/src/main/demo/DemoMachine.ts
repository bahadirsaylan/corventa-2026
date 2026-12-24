// DEMO MODU — ekran kaydı / sunum için sahte makine (CORVENTA_DEMO=1).
//
// Backend (DataApi + Bending API) HİÇ başlatılmaz, makineye bağlanılmaz. Main process'teki
// http katmanı bu modüle yönlendirilir: UI'ın yaptığı tüm REST çağrılarını burası cevaplar,
// SignalR yerine 100ms'de bir sahte MachineState + BendingProgress yayınlar.
//
// Senaryo gerçek pipeline mesajlarıyla birebir aynı metinleri üretir (paso göstergesi, Arc şeridi,
// R etiketi gerçekteki gibi çalışır):
//   Stage → (Parça yerleştir: F8 veya ekrandaki TOUCH onayı) → Sıkıştır → Sıfırla → Pasolar → Bitti
//
// Kısayollar (sadece demo): F8 parça sensörü aç/kapa · F9 demo hızını değiştir (1x / 2x / 4x)
// · F7 yağ kirlilik sensörü K2 kirli / temiz (CORVENTA_DEMO_DIRTY=K2 ile kirli başlar — demoAlertAcks.ts)
// Hız: CORVENTA_DEMO_SPEED=2 gibi başlangıç çarpanı verilebilir.
// Güvenlik kontrolleri (EXCEL 27): açılışta ve büküm başında gerçek SafetyCheckService kuralıyla SafetyCheck
// event'i yayınlanır (Admin Ayarları > GÜVENLİK eşikleri demo yağ sıcaklığı 41°C ile denenebilir).
// 2026-11-19: ayrıca her 5 sn (değişince) ve ayar kaydında hemen; eşik ≥. OTOMATİK FAN: demoFanAuto.ts
// (CORVENTA_DEMO_FAN_AUTO=1 → açık başlar; yağ motorla ısınır, fan açılınca soğur).
// CORVENTA_DEMO_ENCODER_STALL=1 → her büküm başında bir "EncoderStall" uyarısı (ekran gösterimi için).
// CORVENTA_DEMO_MEASURE_FAIL=1 → her iş "hatalı ölçüm" işaretiyle biter (EXCEL 33 tahliye ekranı işareti).
// 2026-11-19 GÜVENLİ GÖNYE: F6 Remote I/O yeniden başladı · CORVENTA_DEMO_RIO_RESET / _ENC_REVERSE / _OBSTACLE=Left:35 /
// _NO_LAST_POS — demoSafeGonye.ts
//
// Gerçek kodla bağlantısı: sadece http.ts'deki interceptor + ConnectionManager/index.ts'deki
// IS_DEMO dalları. Demo kapalıyken hiçbir şey değişmez.

// Tek dosya demo algılama — IS_DEMO'dan önce (demoBoot.ts)
import '@main/demo/demoBoot'
import { EventEmitter } from 'node:events'

import { app, type BrowserWindow } from 'electron'

import { demoAuth, demoRequireRole } from '@main/demo/demoAuth'
import { demoMacros } from '@main/demo/demoMacros'
import { demoProfileBend } from './demoProfileBend'
import { demoMaterialBend } from './demoMaterialBend'
import { demoSavedBends } from '@main/demo/demoSavedBends'
import { demoAiRecipeRules } from '@main/demo/demoAiRecipeRules'
import { applyDemoContamination, demoAlertAcks, demoResolveMaintenanceAlerts, isDemoEstopPressed } from '@main/demo/demoAlertAcks'
import { IS_STANDARD } from '@shared/edition'
import { demoCloud, demoCloudActivated } from '@main/demo/demoCloud'
import { demoCloudData } from '@main/demo/demoCloudData'
import { installDemoWindowFit } from '@main/demo/demoWindow'
import { getClampLog, listClampLogs } from '@main/demo/demoClampTelemetry'
import { demoBendingCountReport } from '@main/demo/demoBendingReport'
import { DemoSafeGonye } from '@main/demo/demoSafeGonye'
import { DemoPressureTest } from '@main/demo/demoPressureTest'
import { DemoSideRulers } from '@main/demo/demoSideRulers'
import { DEMO_FAN_AUTO_START, DemoFanAuto } from '@main/demo/demoFanAuto'
import { defaultSideRulerSettings } from '@shared/sideRulers'
import { lowerFromSide, stageLowerBalanceMm } from '@shared/stageGeometry'
import { buildReversedSegments, planArc, type PlannerSegment } from '@main/demo/demoArcPlanner'
import { HttpError } from '@main/lib/http'
import { childLogger } from '@main/lib/logger'
import {
  emptyMachineState,
  ProfileType,
  type BendingLogEntry,
  type BendingProgress,
  type ErrorSnapshotDetail,
  type ErrorSnapshotSeverity,
  type MachineEvent,
  type MachineState,
} from '@shared/types'

const log = childLogger('demo')

export const IS_DEMO = process.env.CORVENTA_DEMO === '1'
// Paketli demo başka PC'de pencere modunda açılınca ekrana sığdır (demoWindow.ts)
installDemoWindowFit()

// ─────────────────────────────────────────────────────────────
// Makine sabitleri (dev DB değerleri)
// ─────────────────────────────────────────────────────────────

const STAGES = [
  { stageNumber: 1, stageId: 1, name: 'Stage 1', maxProfileAMm: 50, left: 0, right: 0, lower: 0, xa1: -493 },
  { stageNumber: 2, stageId: 2, name: 'Stage 2', maxProfileAMm: 120, left: 67.34, right: 67.34, lower: 60, xa1: -465 },
  { stageNumber: 3, stageId: 3, name: 'Stage 3', maxProfileAMm: 250, left: 134.68, right: 134.68, lower: 120, xa1: -422 },
]
const BALL = 220
type StageRecord = Record<string, unknown> & { id: number; isActive?: boolean }

// MachineSettings entity varsayılanları (camelCase) — demo ayar ekranları için
const DEMO_MACHINE_SETTINGS = {
  id: 1,
  leftPistonStrokeMm: 422, rightPistonStrokeMm: 422, upperPistonStrokeMm: 161, lowerPistonStrokeMm: 195,
  leftPistonMaxReg: 21093, rightPistonMaxReg: 21127, upperPistonMaxReg: 7981, lowerPistonMaxReg: 9732,
  pneumaticStrokeMm: 265, pneumaticMaxReg: 13250, rollerDiameterMm: 220, rotationEncoderPpr: 1024,
  safetyMarginMm: 1, zeroResetDistanceMm: 810,
  defaultActiveSensorSide: 'Left', defaultValsCode: null,
  defaultPistonSpeedPercent: 100, defaultRotationSpeedPercent: 100,
  defaultToleranceMm: 5, defaultSafetyMarginMm: 100,
  defaultSlackPressureBar: 157, defaultSlackDistanceMm: 0.1, adaptiveInitialSlackDistanceMm: null,
  circularSlackDistanceMm: 0.1, circularSlackPressureBar: 157, circularAdaptiveInitialSlackDistanceMm: null,
  arcSlackDistanceMm: 0.1, arcSlackPressureBar: 157, arcAdaptiveInitialSlackDistanceMm: null,
  defaultClampPressureBar: 150, defaultBallDiameterMm: 220, defaultCenterDistanceMm: 300.82,
  upperBallDiameterMm: 220, lowerBallDiameterMm: 220, leftBallDiameterMm: 220, rightBallDiameterMm: 220,
  upperBallOuterDiameterMm: 280, lowerBallOuterDiameterMm: 280, leftBallOuterDiameterMm: 280, rightBallOuterDiameterMm: 280,
  rollOverlapCheckEnabled: true, rollOverlapMinClearanceMm: 0, rollOverlapJogMarginMm: 3,
  // 2026-11-26 — rotasyon top çapı → PLC + piston konumda tutma (backend varsayılanları; demoda etkisi yok)
  swapSlackTakeUpEnabled: true, slackFailContinueEnabled: true, lowerSlackTakeUpEnabled: true, lowerSlackThresholdMm: 0.2, circularEvenStepEnabled: true, circularOddPasoRepeatEnabled: true, circularOddPasoRepeatBackoffMm: 1, swapShortRotationMode: 'DOUBLE_XA1', positionTargetRoundUpEnabled: true, safeShutdownGonyeEnabled: true, sideSupportTriggerAtXa1Enabled: true, sideSupportReelProgressiveEnabled: true, sideSupportReelTopMarginMm: 100, sideSupportReelAfterRotationEnabled: true, sideSupportBothSidesParallelEnabled: true, sideSupportFixedSecondSideAtSwapEnabled: true, firstPasoSwapPassiveRaiseMm: 30, sideSupportAfterSwapRetractEnabled: true, springbackFinalRotationMaxMm: 15, springbackRotationOnlyRemeasureEnabled: true, springbackRotationOnlyBackoffMm: 1, circularOldStepDistributeEnabled: true, measureShowBeforeBodyRestoreEnabled: true, measureExpectedDropEnabled: true, measureExpectedDropPercent: 20, measureExpectedDropConvergeMm: 5, outOfToleranceShowSuccessEnabled: true, serpantinePreBendEnabled: true, serpantinePreBendExtraMm: 50, measureValidationEnabled: true, measureValidationConvergeMm: 3, measureValidationRiseMm: 3, measureValidationDropMm: 50, measureValidationMaxAttempts: 10, materialGroupSettingsEnabled: true, measureArmRestEnabled: true, measureArmRestMaxMs: 10000, measureSensorDisagreementMm: 50, measureConfirmReadings: 3, measureReadingsByProductionLevelEnabled: true, measureSensorErrorWarnCount: 2, overbentJobFailedEnabled: true, capacityCatalogAllProfilesEnabled: true, rotationDiameterToPlcEnabled: false, maintenanceMachineLockEnabled: true, contaminationMinDurationSec: 5, contaminationModalMinOilTempC: 35, pistonHoldManualControl: true, arcExtensionRequireLengthEdit: true, circularMeasureRetryEnabled: true, swapShortRotationDoubleXa1Enabled: true, emergencyStopLockScreenEnabled: true, sideSupportPositionAtSwapEnabled: true, sideSupportAtSwapParallelEnabled: true, sideSupportArcBendSideOnly: true, variableRollFormulaEnabled: false, gonyeBalanceFormulaEnabled: true, gonyeBalanceAtStageEnabled: true, stageLowerFromSideEnabled: true, stageMoveFromDbEnabled: true, centerDistanceAxisOffsetMm: 0.82, stageSideOffsetFromLowerEnabled: false, measureRetractRestoreOnlyOnSuccess: true, stageAutoGeometryEnabled: false, gonyeAutoFromDiametersEnabled: false, gonyeOffsetsFromSettingsEnabled: true, measureStableWindowEnabled: true, measureStableSampleCount: 10, measureStableTolerancePulses: 4, measureContactMinPulses: 100, measureSettleMs: 1000, measureSubtractRollerRadiusEnabled: true, clampPositionMaxPressureBar: 0, shortPartSingleRotationFactor: 3, measureLogSamplesEnabled: true, partMinLengthCheckEnabled: true, sideSupportBendOrder: 'BODY,JOINT,REEL', pistonHoldEnabled: false, sideSupportArcEnabled: false, pistonHoldRight: true, pistonHoldLeft: true,
  pistonHoldUpper: false, pistonHoldLower: true, pistonHoldLowerWhileClamped: false, pistonHoldDeadbandMm: 0.1,
  pistonHoldExitBandMm: 0.03, pistonHoldKpPctPerMm: 20, pistonHoldMinPct: 4, pistonHoldMaxPct: 8,
  pistonHoldNullRightMv: 0, pistonHoldNullLeftMv: 0, pistonHoldNullUpperMv: 0, pistonHoldNullLowerMv: 0,
  sideSupportPosTolMm: 0.5, sideSupportPosLeadMm: 1, sideSupportPosHoldMm: 2, sideSupportPosTimeoutS: 20,
  sideSupportGonyeRetractEnabled: true, sideSupportGonyeRetractTimeoutS: 20, sideSupportGonyeRetractNoRulerSec: 8,
  bendingEndAlarmSeconds: 2, alarmAutoOffOnUnload: true,
  centerDistanceMiddleRadiusMm: null, upperLowerCenterDistanceMm: 488, clampOverpressMm: 0.1,
  defaultThetaDeg: 63, defaultXA1: -465, defaultYA1: 0,
  slpisZeroOffsetMm: 0, slpisLMm: 70, slpisLRightMm: 70, slpisRulmanCapMm: 35,
  materialHardnessAxisOffsetEnabled: true, axisOffsetSoftMm: 1.8, axisOffsetNormalMm: 2.2, axisOffsetHardMm: 3, // 2026-12-10 malzeme sertliği
  leftRadiusSensorZeroOffsetMm: 0, rightRadiusSensorZeroOffsetMm: 0,
  radiusSensorMmPerPulse: 0.00025, radiusSensorStrokeMm: 12,
  minMeasurableArcLengthMm: null, defaultMeasurementDistanceMm: 850, stateSnapshotIntervalSec: 5,
  clampContactDeltaBar: 1, clampJogSpeedPercent: 30, clampSlowSpeedPercent: 20, clampSlowdownPercentOfTarget: 95,
  clampContactAtTargetEnabled: true, clampTravelOverpressureBar: 3, clampSlowdownBeforeTargetMm: 1,
  measurePneumaticExtendWaitMs: null, measurePneumaticRetractWaitMs: null, measureSampleDurationMs: null,
  circularSlackPressureSettleMs: null, circularIterationPauseMs: null,
  unloadMaxUpperRetractMm: null, unloadMaxRotationSeconds: null, unloadUpperSpeedPercent: null, unloadRotationSpeedPercent: null,
  unloadDefaultUpperRetractMm: null, unloadDefaultRotationSeconds: null, unloadDefaultRotationDir: null, unloadHoldPresetsSec: null, unloadSelectedPresetIndex: null,
  emergencyResumeEnabled: true, pressureDropStopEnabled: false, pressureDropBar: 20, pressureDropWindowMs: 300, pressureDropMinBaseBar: 30,
  circularSinglePassPreBend: false,
  safetyMonitorEnabled: true, encoderStallWindowMs: 2000, encoderStallMinMm: 0.1, encoderStallStopEnabled: false,
  oilTempWarnC: 55, oilTempBlockC: 65, safetyBlockingEnabled: false,
  // 2026-11-19 GÜVENLİ GÖNYE (gerçek varsayılanlar) — demoSafeGonye.ts
  safeGonyeToleranceMm: 10, safeGonyeSpeedPercent: 100, safeGonyeReliefMm: 20, safeGonyeReliefSpeedPercent: 100,
  safeGonyeMaxAgeDays: 30, rulerConnectionLossSec: 5, safeGonyeOvertravelAction: 'WARN',
  // 2026-11-19 — OTOMATİK FAN (gerçek varsayılan KAPALI; CORVENTA_DEMO_FAN_AUTO=1 → açık başlar) — demoFanAuto.ts
  fanAutoEnabled: DEMO_FAN_AUTO_START, fanOnTempC: 45, fanOffTempC: 40, fanMinOnSeconds: DEMO_FAN_AUTO_START ? 20 : 120, // sunumda kısa
  // EXCEL 34 — bakım kilidi (gerçek varsayılan false). CORVENTA_DEMO_MAINT_LOCK=1 → açık + haftalık bakım 23 gün gecikmiş
  maintenanceLockEnabled: process.env.CORVENTA_DEMO_MAINT_LOCK === '1',
  slackSpeedPercent: 30, adaptiveJogSpeedPercent: 20, adaptiveSampleIntervalMm: 1, adaptiveWindowSampleCount: 10,
  adaptiveEncoderStopToleranceMm: 0.1, springbackMaxIterations: 20, arcMeasureMaxIterations: 10,
  springbackRotationOnlyMaxMm: 50, springbackStableTimeMs: 500, springbackIncreaseThresholdMm: 0.2, springbackMinThresholdMm: 0.1,
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
}
const THETA = 63
const CENTER_NORMAL = 300.82
const CENTER_MIDDLE = 300
const CLAMP_UPPER_MM = 96 // üst top sıkıştırma konumu (görsel)

// Ekranda pistonun gideceği en büyük konum (son paso). Gerçek hesap (R etiketi) aynen kullanılır,
// sadece gösterilen piston konumları bu hedefe ötelenir. CORVENTA_DEMO_MAX_PISTON ile değişir.
const MAX_PISTON_MM = Number(process.env.CORVENTA_DEMO_MAX_PISTON) || 165

const PISTON_SPEED = 28 // mm/s (hız %100 iken, demo çarpanı ile)
const ROTATION_SPEED = 320 // mm/s (hız %100)
const ROTATION_ACCEL = 55 // mm/s² — yumuşak kalkış / duruş (gerçek motor gibi)
// Pasif top güvenli geri limiti (encoder): −gönyeOffset(3.75) + safetyMargin(1.0) — PistonPhysicalTracker
const SAFE_BACKWARD_MM = -2.75
// Gerçek DB (MachineSettings) değerleri
const SLACK_UPPER_MM = 0.1 // CircularSlackDistanceMm — her paso / ölçüm öncesi üst top boşluk alma
const ZERO_RESET_MM = 810 // ZeroResetDistanceMm varsayılanı — çalışırken ayardaki değer kullanılır (zeroResetMm())
const CLAMP_PRESSURE_BAR = 150 // DefaultClampPressureBar (clamp hedefi strok dışı → basınç modu)
const ADAPTIVE_JOG_PCT = 20 // BendingHandlers.AdaptiveJogSpeedPercent
const ADAPTIVE_WINDOW_MM = 10 // RollingWindowSampleCount × PistonSampleIntervalMm
const CORRECTION_COEF = 0.25 // SpringbackCalculator.CorrectionCoefficient
const ROTATION_ONLY_MAX_OVERRUN = 50 // SpringbackAutoCorrectHandler.RotationOnlyMaxOverrunMm
const UNLOAD_MAX_UPPER_MM = 150 // tahliye üst top geri çekme üst sınırı (UI operatorPrefs UNLOAD_UPPER.max ile aynı)
const UNLOAD_MAX_ROTATION_MM = 3000 // tahliye rotasyon üst sınırı (UI operatorPrefs UNLOAD_ROT.max ile aynı)
// Demo senaryosu (kullanıcı isteği): çemberde adaptif temas piston 120mm'de tespit edilir,
// büküm 2 pasoda biter (paso 1 = temas konumu, paso 2 = son hedef).
const DEMO_CONTACT_MM = Number(process.env.CORVENTA_DEMO_CONTACT) || 120
const TICK_MS = 100
/** EXCEL 27 — demo büküm başında encoder durma uyarısı üret (sadece gösterim) */
const DEMO_ENCODER_STALL = process.env.CORVENTA_DEMO_ENCODER_STALL === '1'
/** EXCEL 33 — demo işleri hatalı ölçüm işaretiyle bitir (bulut senkronu dışı işaretini göstermek için) */
const DEMO_MEASURE_FAIL = process.env.CORVENTA_DEMO_MEASURE_FAIL === '1'

type PistonKey = 'leftPiston' | 'rightPiston' | 'upperPiston' | 'lowerPiston'
const PISTON_BY_NAME: Record<string, PistonKey> = {
  left: 'leftPiston',
  right: 'rightPiston',
  upper: 'upperPiston',
  lower: 'lowerPiston',
}

// ─────────────────────────────────────────────────────────────
// BendingCalculator (backend ile aynı formül) + ters hesap
// ─────────────────────────────────────────────────────────────

interface CalcIn {
  ball: number
  thickness: number
  center: number
  diameter: number
  xa1: number
  ya1: number
  theta: number
}

function calcPush(i: CalcIn): number | null {
  if (i.ball <= 0 || i.thickness <= 0 || i.center <= 0 || i.diameter <= 0) return null
  const Rk = i.ball / 2
  const Rarc = i.diameter / 2
  const K = Rarc + Rk
  const R2 = Rarc - i.thickness - Rk
  if (R2 <= 0) return null
  const t = (i.theta * Math.PI) / 180
  const yarc = (K * K - R2 * R2 + i.center * i.center) / (2 * i.center)
  const xs = K * K - yarc * yarc
  if (xs < 0) return null
  const xarc = Math.sqrt(xs)
  const xd = i.xa1 - xarc
  const yd = i.ya1 - yarc
  const B = 2 * (xd * Math.cos(t) + yd * Math.sin(t))
  const C = xd * xd + yd * yd - K * K
  const disc = B * B - 4 * C
  if (disc < 0) return null
  let d = (-B - Math.sqrt(disc)) / 2
  if (d < 0) {
    const alt = (-B + Math.sqrt(disc)) / 2
    if (alt < 0) return null
    d = alt
  }
  return Math.round(d * 100) / 100
}

/** push → yarıçap (backend LiveBendRadiusEstimator ile aynı mantık) */
function radiusFromPush(push: number, base: Omit<CalcIn, 'diameter'>): number | null {
  if (!(push > 0.05)) return null
  let lo = 2 * base.thickness + base.ball + 1
  let hi = 200_000
  const pHi = calcPush({ ...base, diameter: hi })
  if (pHi == null || push <= pHi) return null
  for (let k = 0; k < 80 && hi - lo > 0.2; k++) {
    const mid = (lo + hi) / 2
    const p = calcPush({ ...base, diameter: mid })
    if (p == null || p > push) lo = mid
    else hi = mid
  }
  return (lo + hi) / 4
}

// ─────────────────────────────────────────────────────────────
// Sahte makine
// ─────────────────────────────────────────────────────────────

class Cancelled extends Error {}

interface DemoJob {
  [k: string]: unknown
  id: number
  status: number
  method: number
  profileA: number
  targetDiameterMm: number
  partLengthMm: number
  stepDistanceMm: number
  safetyMarginMm: number
  totalPasos: number
  segments?: { segmentOrder: number; radiusMm: number; angleDeg: number; straightAfterMm: number }[]
  arcStepDistanceMm?: number | null
}

export class DemoMachine extends EventEmitter {
  private state: MachineState = emptyMachineState()
  private targets: Record<PistonKey, number> = { leftPiston: 0, rightPiston: 0, upperPiston: 0, lowerPiston: 0 }
  private pistonSpeedPct: Record<PistonKey, number> = { leftPiston: 100, rightPiston: 100, upperPiston: 100, lowerPiston: 100 }
  private rotationTarget = 0
  private rotationSpeedPct = 100
  private rotationVel = 0 // mm/s, işaretli
  // Manuel pnömatik (yan dayama ölçüm kolu) basılı-tut yönü — EXCEL 28 makro kaydı/oynatması için hareket eder
  private manualPneuDir: Record<'left' | 'right', number> = { left: 0, right: 0 }
  private pressureHold: number | null = null // sıkıştırma basıncı (bar) — üst top basınçla tutuyorken
  // Tuş takımı BASINÇLA İT (2026-11-19): basıncı tutan piston — aynı pistona jog / konum gelince basınç bırakılır
  private manualPressKey: PistonKey | null = null
  private releaseManualPress(): void {
    this.manualPressKey = null
    this.pressureHold = null
  }
  private timer: NodeJS.Timeout | null = null
  private sensorTimer: NodeJS.Timeout | null = null

  speed = Math.max(0.25, Number(process.env.CORVENTA_DEMO_SPEED) || 1)
  partSensor = false

  private jobs = new Map<number, DemoJob>()
  private nextJobId = 1001
  private activeJobId: number | null = null
  private runToken = 0
  // 2026-11-19 GÜVENLİ GÖNYE — davranış demoSafeGonye.ts'de; burası sadece adaptör
  private readonly safeGonye = new DemoSafeGonye({
    state: () => this.state as unknown as Record<string, unknown>,
    setEncoder: (k, mm) => {
      this.state[k].positionMm = mm
      this.targets[k] = mm
    },
    settings: () => this.machineSettings,
    speed: () => this.speed,
    sleep: (ms) => this.sleep(ms, this.runToken),
    finishGonye: async () => {
      // Gerçek handler adım 2-6: mekanik sonda sıfırla → gönye ofsetine git → orada sıfırla (demoda cetveller 0)
      for (const k of Object.keys(this.targets) as PistonKey[]) {
        this.state[k].positionMm = 0
        this.targets[k] = 0
      }
      await this.applyStage(1, 60)
    },
  })
  private unloadRunning = false // tahliye hareketi sürüyor (POST /api/preparation/unload/stop bunu keser)
  private progress: BendingProgress | null = null
  private prefs = new Map<string, unknown>()
  // Ayar ekranları (Operatör / Admin) için bellek içi kayıtlar — sadece ekranda görünür,
  // demo simülasyonunun hesabına etki etmez.
  private machineSettings: Record<string, unknown> = { ...DEMO_MACHINE_SETTINGS, ...defaultSideRulerSettings() }
  // Yan dayama cetvelleri (2026-11-19) — demoSideRulers.ts
  private sideRulers = new DemoSideRulers()
  private fanAuto = new DemoFanAuto()
  private gonyeSettings: Record<string, unknown> = { id: 1, leftOffsetMm: 3.75, rightOffsetMm: 0, upperOffsetMm: 0, lowerOffsetMm: 10.5, referencePressureBar: 70 }
  private stageEdits = new Map<number, Record<string, unknown>>()
  private extraStages: (Record<string, unknown> & { id: number; isActive?: boolean })[] = []
  // EXCEL 26 — hata anı snapshot'ları (gerçek DataApi /api/error-snapshots sözleşmesiyle birebir, en yeni 500)
  private errorSnapshots: ErrorSnapshotDetail[] = []
  private nextErrorSnapshotId = 1
  private errorSnapshotsSeeded = false
  private errorSnapshotLastKey = new Map<string, number>()
  // BÜKÜM GEÇMİŞİ — iş logları (gerçek DataApi /api/bending-logs sözleşmesi; Bending API BendingLogService +
  // iş süresince ILogger çıktıları Category="Detay"). Geçmiş örnek işler ilk liste isteğinde eklenir.
  private jobLogs = new Map<number, BendingLogEntry[]>()
  private nextLogId = 1
  private historySeeded = false
  // STANDART SÜRÜM (2026-11-17) — çember işinin ekran ölçeği (push → gösterilen encoder) — elle düzeltme aynı ölçekle oynar
  private circleDisplay = new Map<number, { pushMax: number; rest: number; far: number; shortDelta: number }>()
  // STANDART SÜRÜM (2026-11-17) — elle düzeltme pasosu durumu (iş başına; GET /manual-correct/status)
  private manualCorrect = new Map<number, Record<string, unknown>>()
  private manualCorrectRunning: number | null = null
  // BASINÇ DÜŞÜŞ TESTİ (2026-11-19, Admin Ayarları > TEST) — demoPressureTest.ts
  private pressureTest = new DemoPressureTest({
    position: (k) => this.state[k].positionMm,
    inPosition: (k) => this.state[k].inPosition && !this.state[k].moving,
    move: (k, mm, speed) => {
      this.pistonSpeedPct[k] = speed
      this.targets[k] = mm
    },
    stop: (k) => {
      this.targets[k] = this.state[k].positionMm
    },
    blocker: () => {
      const s = this.state
      if (this.activeJobId != null) return `Çalışan büküm var (Job #${this.activeJobId}) — test başlatılamaz`
      if (this.unloadRunning) return 'Tahliye devam ediyor — test başlatılamaz'
      if (this.manualCorrectRunning != null) return `Elle düzeltme pasosu sürüyor (iş #${this.manualCorrectRunning}) — test başlatılamaz`
      if (!s.safety.emergencyStopOK) return 'Acil stop basılı'
      if (s.hydraulicMotorState !== 2) return 'Hidrolik motor çalışmıyor — önce motoru çalıştırın'
      const moving = (Object.keys(this.targets) as PistonKey[]).some((k) => s[k].moving) || !s.rotation.inPosition
      if (moving) return 'Makine hareket halinde — test başlatılamaz'
      return null
    },
    forwardLimit: () => MAX_PISTON_MM - 1,
    settings: () => ({
      dropBar: Number(this.machineSettings.pressureDropBar ?? 20),
      windowMs: Number(this.machineSettings.pressureDropWindowMs ?? 300),
      minBaseBar: Number(this.machineSettings.pressureDropMinBaseBar ?? 30),
    }),
    pressures: () => ({ s1: this.state.sensors.s1PressureBar, s2: this.state.sensors.s2PressureBar }),
    safetyProblem: () => {
      if (!this.state.safety.emergencyStopOK) return 'Acil stop basıldı'
      if (this.state.hydraulicMotorState !== 2) return 'Hidrolik motor durdu'
      return null
    },
  })

  // ── yaşam döngüsü ──

  start(): void {
    const s = this.state
    s.hydraulicMotorState = 2
    s.systemReady = true
    s.fanActive = !DEMO_FAN_AUTO_START
    s.sensors = {
      s1PressureBar: 6,
      s2PressureBar: 6,
      s1FlowCms: 12,
      s2FlowCms: 11,
      oilTempC: DEMO_FAN_AUTO_START ? 40 : 41,
      oilHumidityPercent: 18,
      oilLevelPercent: 82,
    }
    s.safety = {
      ...s.safety,
      emergencyStopOK: true,
      motorThermalOK: true,
      fanThermalOK: true,
      phaseSequenceOK: true,
    }
    const anyS = s as unknown as { physicalInfo?: Record<string, unknown> }
    anyS.physicalInfo = { isGonyeCompleted: true, currentStage: 1, currentStageName: 'Stage 1' }
    this.safeGonye.init() // CORVENTA_DEMO_RIO_RESET=1 → gönye bilgisi silinir
    // Gönye yapılmış makine: tüm cetveller gönye konumunda 0 (gerçekteki gibi; üst top gönye ofseti 0)
    const home: Record<PistonKey, number> = { leftPiston: 0, rightPiston: 0, upperPiston: 0, lowerPiston: 0 }
    // MAKİNE DEĞERLERİ (2026-11-19): gönye ofsetleri (fiziksel konum = gönye ofseti + cetvel) — sadece gösterim
    const gonye: Record<PistonKey, number> = { leftPiston: 3.75, rightPiston: 0, upperPiston: 0, lowerPiston: 10.5 }
    for (const k of Object.keys(this.targets) as PistonKey[]) {
      s[k].gonyeOffsetMm = gonye[k]
      s[k].positionMm = home[k]
      this.targets[k] = home[k]
      s[k].inPosition = true
      s[k].safeBackwardMm = -30
      s[k].safeForwardMm = 400
    }
    s.rotation.inPosition = true

    // Parça varlık sensörü: parça yükleme ekranı açılınca 2.5sn sonra parça "algılanır"
    // (operatör parçayı koymuş gibi). Ekrandan çıkıp büküm başlamazsa sensör kapanır.
    app.on('browser-window-created', (_e, win: BrowserWindow) => {
      win.webContents.on('did-navigate-in-page', (_ev, url) => this.onNavigate(url))
    })

    this.timer = setInterval(() => this.tick(), TICK_MS)
    this.sensorTimer = setInterval(() => this.emitPartSensor(), 1000)
    // EXCEL 27 — açılış güvenlik kontrolü (gerçekte PLC'den taze veri gelince)
    this.safetyStartupTimer = setTimeout(() => this.safetyCheck('Startup'), 3000)
    // 2026-11-19 — gerçek SafetyMonitorService gibi her 5 sn değerlendir, değişince yayınla (ayar kaydında hemen)
    this.safetyPeriodicTimer = setInterval(() => this.safetyCheck('Periodic'), 5000)
    log.info('DEMO makine başladı', { speed: this.speed })
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    if (this.sensorTimer) clearInterval(this.sensorTimer)
    if (this.safetyStartupTimer) clearTimeout(this.safetyStartupTimer)
    if (this.safetyPeriodicTimer) clearInterval(this.safetyPeriodicTimer)
    this.safetyPeriodicTimer = null
    this.timer = this.sensorTimer = null
    this.safetyStartupTimer = null
  }

  getState(): MachineState {
    return this.state
  }

  private sensorTimeout: NodeJS.Timeout | null = null
  private onNavigate(url: string): void {
    if (this.sensorTimeout) clearTimeout(this.sensorTimeout)
    this.sensorTimeout = null
    if (url.includes('/part-loading')) {
      // Kullanıcı isteği (2026-10-16): parça yükleme ekranında sensör parçayı HEMEN görür
      // (2026-11-20: stage artık vals dizilimi ekranında, parça yüklemeden ÖNCE alınıyor)
      if (!this.partSensor) this.togglePartSensor()
    } else if (this.activeJobId == null && this.partSensor && !url.includes('/dashboard')) {
      this.togglePartSensor() // büküm başlamadan ekrandan çıkıldı → parça yok
    }
  }

  /** Sıfırlama mesafesi — sabit değil, (demo) ayarlardaki zeroResetDistanceMm */
  private zeroResetMm(): number {
    const v = Number(this.machineSettings.zeroResetDistanceMm)
    return Number.isFinite(v) && v > 0 ? v : ZERO_RESET_MM
  }

  togglePartSensor(): void {
    this.partSensor = !this.partSensor
    log.info('DEMO parça sensörü', { on: this.partSensor })
    this.emitPartSensor()
  }

  cycleSpeed(): void {
    this.speed = this.speed >= 4 ? 1 : this.speed * 2
    log.info('DEMO hız', { speed: this.speed })
  }

  // ── güvenlik kontrolleri (EXCEL 27) — backend SafetyCheckService ile aynı kural ──

  private safetyStartupTimer: NodeJS.Timeout | null = null
  private safetyPeriodicTimer: NodeJS.Timeout | null = null
  /** Son yayınlanan uyarı kodları + eşikler — Periodic sadece değişince yayınlar (backend SafetyCheckService gibi) */
  private safetyLastKey: string | null = null

  /** Yağ sıcaklığı + sensör aralığı kontrolü; SafetyCheck event'i yayınlar. Engel varsa nedenini döner. */
  private safetyCheck(context: 'Startup' | 'StartJob' | 'Periodic', jobId: number | null = null): string | null {
    const cfg = this.machineSettings
    if (cfg.safetyMonitorEnabled === false) return null
    const warnC = Number(cfg.oilTempWarnC ?? 55)
    const blockC = Number(cfg.oilTempBlockC ?? 65)
    const blockingEnabled = cfg.safetyBlockingEnabled === true
    const sn = this.state.sensors
    const temp = sn.oilTempC
    const warnings: { code: string; message: string }[] = []
    let sensorFault = false
    if (temp <= -20 || temp >= 120) {
      sensorFault = true
      warnings.push({ code: 'OilTempSensorFault', message: `Yağ sıcaklığı sensörü aralık dışı (${temp}°C)` })
    }
    if (sn.s1PressureBar < 0 || sn.s1PressureBar >= 250)
      warnings.push({ code: 'S1PressureSensorFault', message: `S1 basınç sensörü aralık dışı (${sn.s1PressureBar} bar)` })
    if (sn.s2PressureBar < 0 || sn.s2PressureBar >= 250)
      warnings.push({ code: 'S2PressureSensorFault', message: `S2 basınç sensörü aralık dışı (${sn.s2PressureBar} bar)` })
    let blockReason: string | null = null
    if (!sensorFault) {
      // 2026-11-19: eşiğe ULAŞINCA (≥) — backend ile aynı
      if (temp >= blockC) {
        warnings.push({ code: 'OilTempCritical', message: `Yağ sıcaklığı çok yüksek: ${temp}°C (engel eşiği ${blockC}°C)` })
        if (blockingEnabled && context === 'StartJob')
          blockReason = `Yağ sıcaklığı çok yüksek (${temp}°C ≥ ${blockC}°C) — büküm başlatılamaz`
      } else if (temp >= warnC) {
        warnings.push({ code: 'OilTempHigh', message: `Yağ sıcaklığı yüksek: ${temp}°C (uyarı eşiği ${warnC}°C)` })
      }
    }
    const codes = (blockReason ? 'BLOCKED|' : '') + warnings.map((w) => w.code).sort().join(',')
    const key = `${codes}#${warnC}/${blockC}/${blockingEnabled ? 1 : 0}`
    const prevCodes = this.safetyLastKey?.split('#')[0] ?? ''
    if (context === 'Periodic' && this.safetyLastKey != null && key === this.safetyLastKey) return blockReason
    this.safetyLastKey = key
    this.emit('eventReceived', {
      messageType: blockReason ? 'error' : warnings.length > 0 ? 'warning' : 'info',
      eventType: 'SafetyCheck',
      timestamp: new Date().toISOString(),
      payload: {
        context, jobId, blocked: blockReason != null, blockReason,
        oilTempC: temp, oilTempWarnC: warnC, oilTempBlockC: blockC, blockingEnabled, warnings,
      },
    } satisfies MachineEvent)
    if ((blockReason || warnings.length > 0) && codes !== prevCodes)
      this.captureErrorSnapshot('SafetyWarning', blockReason ?? warnings.map((w) => w.message).join(' | '),
        blockReason ? 'error' : 'warning', jobId)
    return blockReason
  }

  private emitEncoderStall(axis: 'Right' | 'Left' | 'Upper' | 'Lower' | 'Rotation'): void {
    const cfg = this.machineSettings
    if (cfg.safetyMonitorEnabled === false) return
    const positionMm = axis === 'Rotation' ? this.state.rotation.positionMm : this.state[`${axis.toLowerCase()}Piston` as PistonKey].positionMm
    this.emit('eventReceived', {
      messageType: 'warning',
      eventType: 'EncoderStall',
      timestamp: new Date().toISOString(),
      payload: {
        axis, movedMm: 0, minMm: Number(cfg.encoderStallMinMm ?? 0.1),
        windowMs: Number(cfg.encoderStallWindowMs ?? 2000), positionMm: Math.round(positionMm * 100) / 100,
      },
    } satisfies MachineEvent)
    this.captureErrorSnapshot('EncoderStall',
      `Encoder durması: ${axis} — ${Number(cfg.encoderStallWindowMs ?? 2000)} ms içinde 0,000 mm ilerleme (eşik ${Number(cfg.encoderStallMinMm ?? 0.1)} mm)`,
      'warning')
  }

  /**
   * EXCEL 26 — hata anı snapshot'ı (gerçekte Bending API ErrorSnapshotService + DataApi).
   * Aynı tetikleyici + sebep + iş 30 sn içinde tekrar gelirse yeni kayıt açılmaz.
   */
  private captureErrorSnapshot(
    triggerType: string,
    reason: string,
    severity: ErrorSnapshotSeverity = 'error',
    jobId: number | null = this.activeJobId,
    capturedAt: Date = new Date(),
  ): void {
    if (!this.errorSnapshotsSeeded) this.seedErrorSnapshots()
    const key = `${triggerType}|${jobId}|${reason}`
    const last = this.errorSnapshotLastKey.get(key)
    if (last != null && capturedAt.getTime() - last < 30_000) return
    this.errorSnapshotLastKey.set(key, capturedAt.getTime())

    // Gerçek backend MachineState'i enum'lar METİN olacak şekilde yazar
    const st = JSON.parse(JSON.stringify(this.state)) as Record<string, unknown>
    st.mode = 'Manual'
    st.errorCode = 'NoError'

    const job = jobId != null ? this.jobs.get(jobId) : undefined
    const prog = this.progress && this.progress.jobId === jobId ? this.progress : null
    const iso = capturedAt.toISOString()
    const logs = job
      ? [
          { timestamp: new Date(capturedAt.getTime() - 4000).toISOString(), category: 'General', message: 'İş başladı', isError: false, value1: null, value2: null, value3: null, valueLabels: null },
          ...(prog?.message
            ? [{ timestamp: new Date(capturedAt.getTime() - 1500).toISOString(), category: 'Step', message: prog.message, isError: false, value1: null, value2: null, value3: null, valueLabels: null }]
            : []),
          { timestamp: iso, category: 'General', message: reason, isError: severity === 'error', value1: null, value2: null, value3: null, valueLabels: null },
        ]
      : null
    const methodName = ['FullCircle', 'Arc', 'Serpantin', 'Sivama'][job?.method ?? 0] ?? String(job?.method)
    const statusName = ['Created', 'Calculating', 'Ready', 'Running', 'Completed', 'Failed', 'Cancelled'][job?.status ?? 0] ?? String(job?.status)

    this.errorSnapshots.unshift({
      id: this.nextErrorSnapshotId++,
      capturedAt: iso,
      triggerType,
      severity,
      reason,
      bendingJobId: jobId,
      s1PressureBar: this.state.sensors.s1PressureBar,
      s2PressureBar: this.state.sensors.s2PressureBar,
      oilTempC: this.state.sensors.oilTempC,
      plcErrorCode: 0,
      logCount: logs?.length ?? 0,
      machineState: st,
      progress: prog
        ? {
            jobId: prog.jobId, completedPasos: prog.completedPasos, totalPasos: prog.totalPasos,
            percentComplete: prog.percentComplete, message: prog.message ?? null, updatedAt: iso,
            completedSegmentOrder: null, totalSegmentCount: null, lastMeasuredRadiusMm: null, targetRadiusMm: null,
          }
        : null,
      job: job
        ? {
            id: job.id, status: statusName, method: methodName,
            profileType: (Object.entries(ProfileType).find(([, v]) => v === job.profileType)?.[0]) ?? String(job.profileType ?? ''), profileSubType: (job.profileSubType as string | null) ?? null,
            direction: 'Inward', profileA: job.profileA, profileB: Number(job.profileB ?? 0), profileS: Number(job.profileS ?? 0),
            targetDiameterMm: job.targetDiameterMm, partLengthMm: job.partLengthMm, stepDistanceMm: job.stepDistanceMm,
            activeSensorSide: 'Left', totalPasos: job.totalPasos, completedPasos: prog?.completedPasos ?? 0,
            currentPaso: null, failedAtPaso: null, errorMessage: severity === 'error' ? reason : null,
            measuredDiameterMm: null, createdAt: iso, startedAt: iso, completedAt: null, operatorName: null,
          }
        : null,
      logs,
    })
    if (this.errorSnapshots.length > 500) this.errorSnapshots.length = 500
  }

  /** İlk liste isteğinde birkaç örnek kayıt — boş ekran yerine detay görünümü denenebilsin */
  private seedErrorSnapshots(): void {
    if (this.errorSnapshotsSeeded) return
    this.errorSnapshotsSeeded = true
    const now = Date.now()
    this.captureErrorSnapshot('SafetyWarning', 'Yağ sıcaklığı yüksek: 58°C (uyarı eşiği 55°C)', 'warning', null, new Date(now - 3 * 3600_000))
    this.captureErrorSnapshot('PhysicalEmergencyStop', 'Fiziksel acil stop basıldı', 'error', null, new Date(now - 2 * 3600_000))
    this.captureErrorSnapshot('EncoderStall', 'Encoder durması: Rotation — 2000 ms içinde 0,000 mm ilerleme (eşik 0.1 mm)', 'warning', null, new Date(now - 3600_000))
  }

  private emitPartSensor(): void {
    // 2026-12-08: F8 parçayı ayardaki AKTİF sensöre koyar (defaultActiveSensorSide)
    const onRight = this.machineSettings.defaultActiveSensorSide === 'Right'
    this.state.safety.leftPartSensor = this.partSensor && !onRight
    this.state.safety.rightPartSensor = this.partSensor && onRight
    const evt: MachineEvent = {
      messageType: 'info',
      eventType: 'PartSensor',
      timestamp: new Date().toISOString(),
      payload: { leftPartSensor: this.partSensor && !onRight, rightPartSensor: this.partSensor && onRight },
    }
    this.emit('eventReceived', evt)
  }

  // ── fizik ──

  private tick(): void {
    const dt = (TICK_MS / 1000) * this.speed
    const s = this.state
    for (const k of Object.keys(this.targets) as PistonKey[]) {
      const p = s[k]
      const diff = this.targets[k] - p.positionMm
      const step = PISTON_SPEED * (this.pistonSpeedPct[k] / 100) * dt
      if (Math.abs(diff) <= Math.max(step, 0.005)) {
        p.positionMm = this.targets[k]
        p.moving = false
        p.inPosition = true
      } else {
        p.positionMm += Math.sign(diff) * step
        p.moving = true
        p.inPosition = false
      }
      p.encoderRaw = Math.round(p.positionMm * 50)
      p.physicalPositionMm = Math.round((p.gonyeOffsetMm + p.stageOffsetMm + p.positionMm) * 100) / 100
    }
    // Rotasyon: rampa ile hızlanır, hedefe yaklaşırken v ≤ √(2·a·mesafe) ile yavaşlar
    const rdiff = this.rotationTarget - s.rotation.positionMm
    const vMax = ROTATION_SPEED * (this.rotationSpeedPct / 100)
    const dist = Math.abs(rdiff)
    if (dist <= 0.05 && Math.abs(this.rotationVel) < 5) {
      s.rotation.positionMm = this.rotationTarget
      this.rotationVel = 0
      s.rotation.activeDirection = 0
      s.rotation.inPosition = true
    } else {
      const dir = Math.sign(rdiff)
      const vStop = Math.sqrt(2 * ROTATION_ACCEL * dist)
      const want = dir * Math.min(vMax, vStop)
      const dv = ROTATION_ACCEL * dt
      this.rotationVel += Math.max(-dv, Math.min(dv, want - this.rotationVel))
      let move = this.rotationVel * dt
      if (Math.sign(move) === dir && Math.abs(move) >= dist) {
        move = rdiff // hedefi aşma — hedefte dur
        this.rotationVel = 0
      }
      if (Math.abs(move) < 0.02 && dist > 0.05) move = dir * Math.min(dist, 0.5) // son milimetreler
      s.rotation.positionMm += move
      s.rotation.activeDirection = this.rotationVel > 0 ? 1 : this.rotationVel < 0 ? -1 : 0
      s.rotation.inPosition = false
    }
    s.rotation.encoderRaw = Math.round(s.rotation.positionMm)

    // Manuel pnömatik (basılı-tut): 60 birim/sn, 0..120 aralığında; uçta durur
    for (const side of ['left', 'right'] as const) {
      const dir = this.manualPneuDir[side]
      if (dir === 0) continue
      const pn = side === 'left' ? s.leftPneumatic : s.rightPneumatic
      const next = Math.max(0, Math.min(120, pn.encoderPosition + dir * 60 * dt))
      pn.encoderPosition = Math.round(next * 10) / 10
      pn.extended = next >= 120
      pn.retracted = next <= 0
      if ((dir > 0 && pn.extended) || (dir < 0 && pn.retracted)) {
        this.manualPneuDir[side] = 0
        pn.activeDirection = 0
      } else {
        pn.activeDirection = dir
      }
    }

    // Basınç: hareket varken yükselir, dururken bekleme basıncına iner (görsel canlılık)
    const anyMoving = (Object.keys(this.targets) as PistonKey[]).some((k) => s[k].moving) || !s.rotation.inPosition
    // Boşta (büküm yokken) hat basıncı 6-7 bar; büküm sırasında hareketsizken ~40, harekette ~120
    const idle = this.activeJobId == null && !anyMoving
    const wantS1 = anyMoving ? 118 + Math.random() * 14 : 42 + Math.random() * 3
    if (this.pressureHold != null && !anyMoving) {
      s.sensors.s1PressureBar = Math.round(this.pressureHold + (Math.random() * 3 - 1.5))
    } else if (idle) {
      // ~1sn'de bir 6 ↔ 7 bar arası oynar (her tick değişip titremesin)
      const cur = s.sensors.s1PressureBar
      if ((cur !== 6 && cur !== 7) || Math.random() < 0.1) s.sensors.s1PressureBar = Math.random() < 0.5 ? 6 : 7
    } else {
      s.sensors.s1PressureBar = Math.round(s.sensors.s1PressureBar + (wantS1 - s.sensors.s1PressureBar) * 0.3)
    }
    s.sensors.s2PressureBar = Math.round(s.sensors.s1PressureBar * 0.9)
    this.pressureTest.onTick(s.sensors) // basınç düşüş testi sürüyorsa S1/S2 senaryodan
    s.sensors.s1FlowCms = anyMoving ? 34 + Math.round(Math.random() * 4) : 12
    s.sensors.s2FlowCms = anyMoving ? 31 + Math.round(Math.random() * 4) : 11
    this.tickDisplayValues()
    this.fanAuto.tick(dt, s, this.machineSettings, (evt) => this.emit('eventReceived', evt)) // OTOMATİK FAN (demoFanAuto.ts)
    this.sideRulers.tick(dt, s, this.machineSettings)
    ;(s as unknown as { timestamp?: string }).timestamp = new Date().toISOString()

    this.emit('stateUpdated', structuredClone(s))
    if (this.progress) this.emit('bendingProgress', { ...this.progress })
  }

  /** MAKİNE DEĞERLERİ (2026-11-19) — sadece ekranda görünen canlı değerler (hesaba etkisi yok):
   *  motor kapalıyken basınç/akış 0, yağ sıcaklığı yavaş değişir, emniyet bitleri, ölçüm sensörleri ham değerleri. */
  private tickDisplayValues(): void {
    const s = this.state
    if (s.hydraulicMotorState !== 2) {
      s.sensors.s1PressureBar = s.sensors.s2PressureBar = 0
      s.sensors.s1FlowCms = s.sensors.s2FlowCms = 0
    }
    if (!this.fanAuto.controlsTemperature && Math.random() < 0.02) s.sensors.oilTempC = Math.max(38, Math.min(46, s.sensors.oilTempC + (Math.random() < 0.5 ? -1 : 1)))
    if (Math.random() < 0.01) s.sensors.oilHumidityPercent = Math.max(15, Math.min(22, s.sensors.oilHumidityPercent + (Math.random() < 0.5 ? -1 : 1)))
    const sf = s.safety
    applyDemoContamination(sf, s.sensors) // 2026-11-19 — yağ kirlilik K1–K3 (CORVENTA_DEMO_DIRTY / F7), demoAlertAcks.ts
    sf.emergencyStopOK = !isDemoEstopPressed() // 2026-11-28 — F3 demo acil stop (ACİL STOP EKRANI)
    this.safeGonye.applyTo(s as unknown as Record<string, unknown>) // 2026-11-19 — rulerStatus (güvenli gönye)
    // 2026-11-27 — BAKIM MODU KİLİDİ: motor kapalı + tuş takımı kapalı (backend ile aynı yayın alanı)
    s.maintenanceLockActive = demoMaintenanceState.isInMaintenanceMode
    if (s.maintenanceLockActive && s.hydraulicMotorState !== 0) s.hydraulicMotorState = 0
    s.systemReady = s.hydraulicMotorState === 2 && sf.emergencyStopOK && sf.phaseSequenceOK
    s.safetyBits =
      (sf.emergencyStopOK ? 0x0001 : 0) | (sf.motorThermalOK ? 0x0002 : 0) | (sf.fanThermalOK ? 0x0004 : 0) |
      (sf.phaseSequenceOK ? 0x0008 : 0) | (sf.leftPartSensor ? 0x0010 : 0) | (sf.rightPartSensor ? 0x0020 : 0) |
      // 2026-11-19: kirlilik girişleri aktif düşük (PLC ham biti: 1 = temiz) — contaminationKx=true (kirli) → bit 0
      (sf.contaminationK1 ? 0 : 0x0040) | (sf.contaminationK2 ? 0 : 0x0080) | (sf.contaminationK3 ? 0 : 0x0100)
    // Ölçüm sensörleri: kol (pnömatik) uzadıkça sensör parçaya değer gibi ham değer artar; aksi halde ~0
    const noise = () => Math.round(Math.random() * 3)
    s.slpisSensorRaw = Math.round(Math.min(4095, s.rightPneumatic.encoderPosition * 20)) + noise()
    s.slpisSensorMm = Math.round((s.slpisSensorRaw / 4095) * 25 * 1000) / 1000
    s.slpisSensorEffectiveMm = s.slpisSensorMm
    s.slpisSensorZeroed = true
    for (const side of ['left', 'right'] as const) {
      const pn = side === 'left' ? s.leftPneumatic : s.rightPneumatic
      const raw = Math.round(Math.min(3016, pn.encoderPosition * 15)) + noise()
      const mm = Math.round((raw / 3016) * 12 * 1000) / 1000
      if (side === 'left') {
        s.leftRadiusSensorRaw = raw
        s.leftRadiusSensorMm = mm
        s.leftRadiusSensorEffectiveMm = mm
        s.leftRadiusSensorZeroed = true
      } else {
        s.rightRadiusSensorRaw = raw
        s.rightRadiusSensorMm = mm
        s.rightRadiusSensorEffectiveMm = mm
        s.rightRadiusSensorZeroed = true
      }
    }
  }

  // ── hareket yardımcıları (pipeline) ──

  private sleep(ms: number, token: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const end = Date.now() + ms / this.speed
      const iv = setInterval(() => {
        if (token !== this.runToken) {
          clearInterval(iv)
          reject(new Cancelled())
        } else if (Date.now() >= end) {
          clearInterval(iv)
          resolve()
        }
      }, 50)
    })
  }

  private waitUntil(cond: () => boolean, token: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const iv = setInterval(() => {
        if (token !== this.runToken) {
          clearInterval(iv)
          reject(new Cancelled())
        } else if (cond()) {
          clearInterval(iv)
          resolve()
        }
      }, 50)
    })
  }

  private async movePistons(t: Partial<Record<PistonKey, number>>, token: number, speedPct = 100): Promise<void> {
    for (const [k, v] of Object.entries(t) as [PistonKey, number][]) {
      this.targets[k] = Math.round(v * 100) / 100
      this.pistonSpeedPct[k] = speedPct
    }
    await this.sleep(150, token)
    await this.waitUntil(
      () => (Object.keys(t) as PistonKey[]).every((k) => Math.abs(this.state[k].positionMm - this.targets[k]) < 0.01),
      token,
    )
    await this.sleep(250, token)
  }

  private async rotateTo(mm: number, token: number, speedPct = 100): Promise<void> {
    this.rotationTarget = Math.round(mm)
    this.rotationSpeedPct = speedPct
    await this.sleep(150, token)
    await this.waitUntil(() => Math.abs(this.state.rotation.positionMm - this.rotationTarget) < 0.1, token)
    await this.sleep(250, token)
  }

  private setProgress(jobId: number, completed: number, total: number, message: string, extra: Partial<BendingProgress> = {}): void {
    const keepR = this.progress?.jobId === jobId ? this.progress.currentRadiusMm : null
    const keepM = this.progress?.jobId === jobId ? this.progress.lastMeasurement : null // 2026-12-01 son ölçüm korunur
    if (message && (this.progress?.jobId !== jobId || this.progress?.message !== message)) {
      this.addJobLog(jobId, 'Adım', message)
      this.addJobLog(jobId, 'Detay', `BendingJobController: progress ${completed}/${total} — ${message}`)
    }
    this.progress = {
      jobId,
      completedPasos: completed,
      totalPasos: total,
      percentComplete: total > 0 ? Math.min(100, (completed / total) * 100) : 0,
      message,
      currentRadiusMm: keepR ?? null,
      lastMeasurement: keepM ?? null,
      ...extra,
    } as BendingProgress
  }

  /** Stage kayıtları (sabitler + eklenenler + Admin Ayarları'nda yapılan değişiklikler) — DataApi listesi gibi */
  private stageRecords(): StageRecord[] {
    const base = STAGES.map((s) => ({
      id: s.stageId, stageNumber: s.stageNumber, name: s.name,
      leftOffsetMm: s.left, rightOffsetMm: s.right, lowerOffsetMm: s.lower,
      xA1Mm: s.xa1, yA1Mm: 0, maxProfileAMm: s.maxProfileAMm, displayOrder: s.stageNumber, isActive: true,
    }))
    return [...base, ...this.extraStages].map((s) => ({ ...s, ...this.stageEdits.get(s.id) }))
  }

  /** STAGE ALT TOP YAN TOPTAN (gerçek kayıt gibi): alt = sol × sin θ, YA1 = 0 */
  private withComputedLower(b: Record<string, unknown>): Record<string, unknown> {
    const ms = this.machineSettings as Record<string, unknown>
    if (ms.stageLowerFromSideEnabled === false || b.leftOffsetMm == null) return b
    return { ...b, lowerOffsetMm: lowerFromSide(Number(b.leftOffsetMm) || 0, Number(ms.defaultThetaDeg)), yA1Mm: 0 }
  }

  /** Aktif stage — kayıttaki güncel değerlerle (2026-12-24: 2-3'te yapılan değişiklik de harekete yansır) */
  private stageDef(n: number): (typeof STAGES)[number] | undefined {
    const rec = this.stageRecords().find((x) => Number(x.stageNumber) === n && x.isActive !== false)
    if (!rec) return undefined
    return {
      stageNumber: n, stageId: rec.id, name: String(rec.name ?? `Stage ${n}`),
      maxProfileAMm: Number(rec.maxProfileAMm ?? 0), left: Number(rec.leftOffsetMm ?? 0),
      right: Number(rec.rightOffsetMm ?? 0), lower: Number(rec.lowerOffsetMm ?? 0), xa1: Number(rec.xA1Mm ?? -465),
    }
  }

  private recommendStage(profileA: number): (typeof STAGES)[number] {
    const list = this.stageRecords()
      .map((r) => this.stageDef(Number(r.stageNumber)))
      .filter((s): s is (typeof STAGES)[number] => s != null && s.maxProfileAMm > 0)
      .sort((x, y) => x.maxProfileAMm - y.maxProfileAMm)
    return list.find((s) => profileA <= s.maxProfileAMm) ?? list[list.length - 1] ?? STAGES[0]
  }

  /** Gerçek ResolveStageTargets: çap farkı + güvenli geri sınır (gönye ofseti − 1 mm pay) */
  private stageTargets(st: (typeof STAGES)[number]): { left: number; right: number; lower: number; error: string | null } {
    const bal = stageLowerBalanceMm(this.machineSettings as Record<string, unknown>)
    const limit = (k: PistonKey) => 1 - Number(this.state[k].gonyeOffsetMm ?? 0)
    const lower = Math.round((st.lower + bal) * 100) / 100
    const error = bal !== 0 && lower < limit('lowerPiston')
      ? `STAGE ${st.stageNumber}: ALT TOP YAN TOPLARA HİZALANAMIYOR — HEDEF ${lower} MM, EN GERİ ${limit('lowerPiston')} MM (DAHA YÜKSEK STAGE SEÇİN)`
      : null
    return {
      left: Math.max(st.left, limit('leftPiston')), right: Math.max(st.right, limit('rightPiston')),
      lower: Math.max(lower, limit('lowerPiston')), error,
    }
  }

  private currentStage() {
    const pi = (this.state as unknown as { physicalInfo?: { currentStage?: number } }).physicalInfo
    return this.stageDef(pi?.currentStage ?? 1) ?? STAGES[0]
  }

  private async applyStage(n: number, speedPct: number): Promise<void> {
    const st = this.stageDef(n) ?? STAGES[0]
    const tg = this.stageTargets(st)
    if (tg.error) throw new HttpError(400, '/api/preparation/stage', tg.error, { success: false, errorMessage: tg.error, operationName: `Stage ${n}` })
    const token = this.runToken
    // Gerçek ChangeStageHandler (2026-11-20): üst top ilerideyse önce gönyeye (0) geri çekilir, sonra Sol + Alt + Sağ paralel
    if (this.state.upperPiston.positionMm > 0.5) {
      await this.movePistons({ upperPiston: 0 }, token, Math.max(30, speedPct))
    }
    await this.movePistons({ leftPiston: tg.left, rightPiston: tg.right, lowerPiston: tg.lower }, token, Math.max(30, speedPct))
    ;(this.state as unknown as { physicalInfo: Record<string, unknown> }).physicalInfo = {
      isGonyeCompleted: true,
      currentStage: st.stageNumber,
      currentStageName: st.name,
      stageLeftTargetMm: tg.left,
      stageRightTargetMm: tg.right,
      stageLowerTargetMm: tg.lower,
    }
  }

  // ── pipeline ──

  private async runJob(job: DemoJob): Promise<void> {
    const token = ++this.runToken
    const st = this.currentStage()
    job.status = 3
    this.activeJobId = job.id
    this.progress = null
    job.startedAt = new Date().toISOString()
    job.completedAt = null
    job.errorMessage = null
    this.addJobLog(job.id, 'General', `İş #${job.id} başladı`, [Number(job.targetDiameterMm), Number(job.partLengthMm)], 'targetDiameterMm|partLengthMm')
    this.addJobLog(job.id, 'Detay', `Starting bending pipeline for job ${job.id} (method=${job.method}, stage=${st.stageNumber})`)
    this.addJobLog(job.id, 'Springback', 'YARIÇAP SENSÖRÜ SOL: 5000 pulse · ham 5,000 mm · 4,900 mm (sıfır ofseti 0,100 mm düşülmüş)')
    this.addJobLog(job.id, 'Springback', 'YARIÇAP SENSÖRÜ SAĞ: 5012 pulse · ham 5,012 mm · 5,012 mm (sıfır ofseti yok)')
    if (job.manualPlacement) this.addJobLog(job.id, 'Detay', '[UYARI] Elle konumlandırma — parça sensörü kontrolü atlandı')
    // Parça makinede — temas sensörü aktif (bitince operatör alır → pasif)
    // Elle konumlandırmada sensör arızalı kabul edilir → açılmaz
    if (!this.partSensor && !job.manualPlacement) this.togglePartSensor()
    try {
      if (job.method === 1) await this.runArc(job, st, token)
      else await this.runCircle(job, st, token)
      if (DEMO_MEASURE_FAIL) {
        job.hasFailedMeasurement = true
        job.failedMeasurementReason = 'Demo: SLPIS ölçüm hatası'
      }
      job.status = 4
      this.addJobLog(job.id, 'General', 'Büküm tamamlandı', [(this.progress as BendingProgress | null)?.completedPasos ?? 0], 'completedPasos')
    } catch (err) {
      if (err instanceof Cancelled) {
        job.status = 6
        job.errorMessage = 'İptal edildi'
        this.addJobLog(job.id, 'General', 'İş operatör tarafından durduruldu', null, null, true)
        log.info('DEMO job iptal', { id: job.id })
      } else {
        job.status = 5
        job.errorMessage = (err as Error).message || 'İş başarısız'
        this.addJobLog(job.id, 'General', `İş başarısız: ${job.errorMessage}`, null, null, true)
        this.addJobLog(job.id, 'Detay', `System.Exception: ${job.errorMessage}\n   at BendingJobController.RunPipelineAsync()`, null, null, true)
        log.error('DEMO job hata', { error: (err as Error).message })
        this.captureErrorSnapshot('JobFailed', (err as Error).message || 'İş başarısız', 'error', job.id)
      }
    }
    job.completedAt = new Date().toISOString()
    job.durationSeconds = Math.round((Date.parse(job.completedAt as string) - Date.parse(job.startedAt as string)) / 1000)
    // Son mesaj birkaç saniye ekranda kalsın, sonra monitör kapanır
    setTimeout(() => {
      if (this.activeJobId === job.id) {
        this.activeJobId = null
        this.progress = null
        if (this.partSensor) this.togglePartSensor()
      }
    }, 4000)
  }

  /** BÜKÜM GEÇMİŞİ — iş log satırı (gerçekte Bending API BendingLogService → DataApi bending_logs) */
  private addJobLog(
    jobId: number,
    category: string,
    message: string,
    values: (number | null)[] | null = null,
    labels: string | null = null,
    isError = false,
    at: Date = new Date(),
  ): void {
    let arr = this.jobLogs.get(jobId)
    if (!arr) this.jobLogs.set(jobId, (arr = []))
    arr.push({
      id: this.nextLogId++,
      bendingJobId: jobId,
      // Gerçek DataApi gibi "Z" eksiz UTC (SQLite DateTimeKind.Unspecified) — UI UTC kabul etmeli
      timestamp: at.toISOString().replace('Z', ''),
      category,
      message,
      value1: values?.[0] ?? null,
      value2: values?.[1] ?? null,
      value3: values?.[2] ?? null,
      valueLabels: labels,
      isError,
    })
    if (arr.length > 20_000) arr.splice(0, arr.length - 20_000)
  }

  /** İlk geçmiş isteğinde birkaç bitmiş örnek iş (Completed / Failed / Cancelled) + logları */
  private seedJobHistory(): void {
    if (this.historySeeded) return
    this.historySeeded = true
    const now = Date.now()
    const mk = (id: number, method: number, status: number, startMin: number, durSec: number, d: number, err: string | null) => {
      const start = new Date(now - startMin * 60_000)
      const end = new Date(start.getTime() + durSec * 1000)
      const job: DemoJob = {
        id, status, method, profileType: 0, profileSubType: null, direction: 0,
        profileA: 40, profileB: 40, profileS: 2, targetDiameterMm: d, partLengthMm: 3000, stepDistanceMm: 10,
        safetyMarginMm: 50, totalPasos: 6, completedPasos: status === 4 ? 6 : 3, activeSensorSide: 'Left',
        createdAt: new Date(start.getTime() - 40_000).toISOString().replace('Z', ''),
        startedAt: start.toISOString().replace('Z', ''), completedAt: end.toISOString().replace('Z', ''),
        durationSeconds: durSec, errorMessage: err, failedAtPaso: status === 5 ? 4 : null,
        measuredDiameterMm: status === 4 ? d + 1.8 : null, operatorName: 'operator',
        hasFailedMeasurement: false, failedMeasurementReason: null,
      }
      this.jobs.set(id, job)
      const at = (sec: number) => new Date(start.getTime() + sec * 1000)
      this.addJobLog(id, 'General', `İş #${id} başladı`, [d, 3000], 'targetDiameterMm|partLengthMm', false, at(0))
      this.addJobLog(id, 'Detay', `Starting bending pipeline for job ${id} (method=${method}, stage=1)`, null, null, false, at(0.05))
      this.addJobLog(id, 'Springback', 'YARIÇAP SENSÖRÜ SOL: 5000 pulse · ham 5,000 mm · 4,900 mm (sıfır ofseti 0,100 mm düşülmüş)', null, null, false, at(0.1))
      this.addJobLog(id, 'Springback', 'YARIÇAP SENSÖRÜ SAĞ: 5012 pulse · ham 5,012 mm · 5,012 mm (sıfır ofseti yok)', null, null, false, at(0.1))
      this.addJobLog(id, 'Adım', 'PARÇA SIKIŞTIRMA', null, null, false, at(0.2))
      this.addJobLog(id, 'Piston', 'ÜST top basınçla iniyor (150 bar)', [150, 30], 'pressureBar|speedPercent', false, at(0.4))
      this.addJobLog(id, 'Valve', 'S1 valf açıldı', null, null, false, at(0.45))
      // Detay gürültüsü — "TÜMÜ" sekmesinde çok satır olsun (daha fazla göster denenebilsin)
      for (let i = 0; i < 1400; i++) {
        const t = 1 + (i * (durSec - 4)) / 1400
        this.addJobLog(id, 'Detay', `ModbusPlcDriver: poll ok (${(i % 7) + 2} ms) — upper=${(96 + (i % 10) * 0.01).toFixed(2)} mm`, null, null, false, at(t))
        if (i % 230 === 0 && i > 0) {
          const paso = i / 230
          this.addJobLog(id, 'Adım', `PASO ${paso} — ${paso % 2 ? 'SOL' : 'SAĞ'} top büküyor, ${(100 + (paso - 1) * 9.5).toFixed(2)} → ${(100 + paso * 9.5).toFixed(2)} mm (hedef 157,00)`, null, null, false, at(t + 0.01))
          this.addJobLog(id, 'Piston', `Paso ${paso} · ${paso % 2 ? 'SOL' : 'SAĞ'} top büküyor: ${(100 + (paso - 1) * 9.5).toFixed(2)} → ${(100 + paso * 9.5).toFixed(2)} mm (hız %100)`, [100 + paso * 9.5, 100], 'positionMm|speedPercent', false, at(t + 0.02))
          this.addJobLog(id, 'Rotation', `Paso ${paso} · rotasyon: ${10 * paso} mm`, [10 * paso, 100], 'distanceMm|speedPercent', false, at(t + 0.03))
        }
        if (i === 700) this.addJobLog(id, 'Detay', '[UYARI] Encoder durması şüphesi: Rotation — 2000 ms içinde 0,04 mm', null, null, false, at(t + 0.04))
      }
      if (status === 4) {
        this.addJobLog(id, 'Adım', 'ÖLÇÜM 1 — SAĞ sensör', null, null, false, at(durSec - 3))
        this.addJobLog(id, 'Okuma', 'OKUMALAR 1/1 (SAĞ): 0:1000 58:1000 !1180:7000 *1246:5898', null, null, false, at(durSec - 2.5))
        this.addJobLog(id, 'Springback', `ÖLÇÜM 1 SONUCU (SAĞ): Ø ${(d + 1.8).toFixed(1)} mm, hedef Ø ${d.toFixed(1)} mm, fark +1.8 mm`, [d + 1.8, d], 'measuredDiameterMm|targetDiameterMm', false, at(durSec - 2))
        this.addJobLog(id, 'General', 'Büküm tamamlandı', [6], 'completedPasos', false, at(durSec))
      } else if (status === 5) {
        this.addJobLog(id, 'Safety', `İş başarısız: ${err}`, [4], 'failedAtPaso', true, at(durSec - 0.5))
        this.addJobLog(id, 'Detay', `System.InvalidOperationException: ${err}\n   at BendingJobController.RunPipelineAsync()`, null, null, true, at(durSec))
      } else {
        this.addJobLog(id, 'General', 'İş operatör tarafından durduruldu', null, null, true, at(durSec))
      }
    }
    mk(998, 0, 5, 26 * 60, 214, 1200, 'Piston hedefe ulaşamadı (timeout 30 sn)')
    mk(999, 1, 6, 5 * 60, 95, 900, 'İptal edildi')
    mk(1000, 0, 4, 45, 372, 1000, null)
  }

  /** Gerçek push derinliği → ekranda gösterilecek encoder konumu (son hedef = MAX_PISTON_MM) */
  /** 2026-12-09 backend Core/Models/SwapShortRotation ile aynı: DOUBLE_XA1 |XA1|×2 · XA1_PLUS_A |XA1|+A · HALF_PART parça boyu/2 */
  private swapShortDelta(xa1: number, profileA: number, partLengthMm: number): number {
    const ms = this.machineSettings as Record<string, unknown>
    const raw = String(ms.swapShortRotationMode ?? '').trim().toUpperCase()
    const mode = ['DOUBLE_XA1', 'XA1_PLUS_A', 'HALF_PART'].includes(raw) ? raw : (ms.swapShortRotationDoubleXa1Enabled !== false ? 'DOUBLE_XA1' : 'XA1_PLUS_A')
    if (mode === 'XA1_PLUS_A') return Math.abs(xa1) + profileA
    if (mode === 'HALF_PART' && partLengthMm > 0) return partLengthMm / 2
    return Math.abs(xa1) * 2
  }

  private displayMapper(pushMax: number, restOffset: number): (push: number) => number {
    const top = Math.max(MAX_PISTON_MM, restOffset + 20)
    return (push: number) => Math.max(restOffset + 5, top - (pushMax - push))
  }

  /** Ekran konumu → gerçek push (displayMapper'ın tersi) */
  private pushFromDisplay(dispPos: number, pushMax: number): number {
    return pushMax - (MAX_PISTON_MM - dispPos)
  }

  /**
   * ClampPartCircularHandler: parça sensörü beklenir → üst top %30 ile basınç modunda iner
   * (DB pozisyon hedefi 488−220−10.5−A+0.1 üst strok 161'i aştığı için basınç moduna düşer).
   */
  private async clampCircle(jobId: number, total: number, token: number, manual = false): Promise<void> {
    this.setProgress(jobId, 0, total, manual ? 'Parça sıkıştırılıyor (ELLE KONUMLANDIRMA — sensörsüz)...' : 'Parça sıkıştırılıyor...')
    if (!manual) await this.waitUntil(() => this.partSensor, token)
    await this.movePistons({ upperPiston: CLAMP_UPPER_MM }, token, 30)
    this.pressureHold = CLAMP_PRESSURE_BAR
    await this.sleep(1200, token)
  }

  /**
   * ZeroPartCircularHandler: (1) %80 sensörden uzaklaş → sensör kapanır, (2) %10 geri yaklaş →
   * sensör açılır, (3) %50 ile (ResetDistance − Safety) uzaklaş, (4) rotasyon enkoderi = 0.
   */
  private async zeroCircle(jobId: number, total: number, safety: number, token: number, manual = false): Promise<void> {
    this.setProgress(jobId, 0, total, manual ? 'Parça sıfırlanıyor (ELLE KONUMLANDIRMA — sensör araması yok)...' : 'Parça sıfırlanıyor...')
    if (!manual) {
      const p0 = this.state.rotation.positionMm
      await this.rotateTo(p0 + 140, token, 80)
      if (this.partSensor) this.togglePartSensor()
      await this.sleep(300, token)
      await this.rotateTo(p0 + 12, token, 10)
      if (!this.partSensor) this.togglePartSensor()
      await this.sleep(300, token)
    } else {
      // Elle konumlandırma: mevcut konum = sensör tetik anı; doğrudan başlangıç pozisyonuna gidilir
      await this.sleep(100, token)
    }
    // Parça kenarı sensörden uzaklaşır → sensör pasif (büküm boyunca pasif kalır)
    if (this.partSensor) this.togglePartSensor()
    await this.rotateTo(this.state.rotation.positionMm + (this.zeroResetMm() - safety), token, 50)
    await this.sleep(400, token)
    this.state.rotation.positionMm = 0
    this.rotationTarget = 0
    this.rotationVel = 0
  }

  /**
   * Çember — ExecuteGeometricBendingHandler + SpringbackAutoCorrectHandler ile adım adım aynı:
   *   Paso 1 ADAPTİF: üst top boşluk (0.1) → pasif güvenli geri (−2.75) → aktif %20 jog; temasta
   *     parça yuvarlanır (rotasyon enkoderi oynar), enkoder 10mm piston boyunca durunca dur →
   *     ölçekli adım (temas <130: 1, <140: 2/3, ≥140: 1/3) − 10mm pencere gecikmesi kadar ilerle.
   *   Her paso sonu SWAP + BÖLÜNMÜŞ ROT: kısa rot (|XA1|+A) → büken top güvenli geri → diğer top
   *     AYNI bükme konumuna → uzun rot (sol büktüyse → LT−2·safety, sağ büktüyse → 0).
   *   Paso 2+: üst boşluk → pasif (zaten geride) → aktif +adım (hedefi aşmaz) → swap + rot.
   *   GERİ ESNEME: üst boşluk → ölçüm pnömatiği (parçanın olduğu taraf) uzat → oku → geri çek →
   *     tolerans içi: bitti · hedef altı: bitti · fark ≤50mm: sadece swap+rot karşıya, tekrar ölç ·
   *     fark >50mm: düzeltme çapı = önceki − (ölçülen−hedef)×0.25 → parça tarafı top düzeltmeye →
   *     swap + rot karşıya → tekrar ölç.
   */
  private async runCircle(job: DemoJob, st: (typeof STAGES)[number], token: number): Promise<void> {
    const base = { ball: BALL, thickness: job.profileA, center: CENTER_NORMAL, xa1: st.xa1, ya1: 0, theta: THETA }
    const T = job.targetDiameterMm
    // STANDART SÜRÜM (2026-11-17): manualTargetLocked → hedef konum (itme derinliği) yeniden hesaplanmaz, aynen kullanılır
    const lockedPush = job.manualTargetLocked === true && Number(job.calculatedPistonPositionMm) > 0
      ? Number(job.calculatedPistonPositionMm)
      : null
    const push = lockedPush ?? calcPush({ ...base, diameter: T }) ?? 280
    if (!(Number(job.calculatedPistonPositionMm) > 0)) job.calculatedPistonPositionMm = push
    const safety = job.safetyMarginMm || 50
    const tol = Number(job.toleranceMm) > 0 ? Number(job.toleranceMm) : 5
    const doSpringback = !job.skipAutoCorrect

    // Geri esneme senaryosu (kullanıcı isteği): 6 ölçüm, hedefe oranla iner, 6.'sı tolerans içinde.
    // Ø2000 için: 2800 → 2400 → 2200 → 2100 → 2040 → ~2000. Gerçek kurallarla: fark >50mm →
    // düzeltme bükümü (çap = önceki − fark×0.25), fark ≤50mm → düzeltmesiz karşıya geç, tolerans → bitti.
    const measures = [0.4, 0.2, 0.1, 0.05, 0.02].map((f) => T * (1 + f))
    measures.push(T + (Math.random() * 1.2 - 0.6) * tol)
    let cPlan = T
    let deepest = push
    for (const m of measures) {
      if (Math.abs(m - T) <= tol || m - T <= ROTATION_ONLY_MAX_OVERRUN) continue
      cPlan = cPlan - (m - T) * CORRECTION_COEF
      deepest = Math.max(deepest, calcPush({ ...base, diameter: cPlan }) ?? deepest)
    }
    const pushMax = doSpringback ? deepest : push // ekranda en derin konum (son düzeltme) = 165
    const disp = this.displayMapper(pushMax, Math.max(st.left, st.right))
    const targetDisp = disp(push)
    const radiusAt = (dispPos: number) => radiusFromPush(this.pushFromDisplay(dispPos, pushMax), base)

    const home = 0
    const far = Math.max(300, Math.round(job.partLengthMm - 2 * safety))
    // 2026-11-28: backend SwapShortRotation ile aynı (2026-12-09: 3 seçenek, swapShortDelta)
    const shortDelta = this.swapShortDelta(st.xa1, job.profileA, job.partLengthMm)
    this.circleDisplay.set(job.id, { pushMax, rest: Math.max(st.left, st.right), far, shortDelta })

    // Toplam paso tahmini (EstimateTotalPasos gibi — paso 1 sonrası güncellenir)
    let total = 2
    job.totalPasos = total

    // Kısa rot (|XA1|+A) → büken top güvenli geriye → diğer top bükme konumuna → uzun rot
    const swapSplit = async (act: PistonKey, pas: PistonKey, bendPos: number, target: number) => {
      const cur = this.state.rotation.positionMm
      const dir = target > cur ? 1 : -1
      let mid = cur + dir * shortDelta
      if ((dir > 0 && mid > target) || (dir < 0 && mid < target)) mid = target
      if (Math.abs(mid - cur) > 0.5) await this.rotateTo(mid, token, 100)
      await this.movePistons({ [act]: SAFE_BACKWARD_MM }, token, 100)
      await this.movePistons({ [pas]: bendPos }, token, 100)
      if (Math.abs(mid - target) > 0.5) await this.rotateTo(target, token, 100)
    }
    const slack = async () => {
      this.pressureHold = null
      await this.movePistons({ upperPiston: this.state.upperPiston.positionMm + SLACK_UPPER_MM }, token, 30)
    }

    this.setProgress(job.id, 0, total, 'Büküm başlıyor...')
    await this.clampCircle(job.id, total, token, !!job.manualPlacement)
    await this.zeroCircle(job.id, total, safety, token, !!job.manualPlacement)

    // ── PASO 1 (ADAPTİF) ──
    let active: PistonKey = 'leftPiston' // ActiveSensorSide = Left → ilk aktif sol
    let passive: PistonKey = 'rightPiston'
    this.setProgress(job.id, 0, total, 'Paso 1 bükülüyor (adaptif temas)')
    await slack()
    await this.movePistons({ [passive]: SAFE_BACKWARD_MM }, token, 100)
    // %20 jog → temasta parça itilir, rotasyon enkoderi oynar (~6mm), sonra durur;
    // 10mm pencere boyunca enkoder durgun → piston DEMO_CONTACT_MM'de durur (temas tespiti)
    const stopAt = Math.min(DEMO_CONTACT_MM, targetDisp)
    const encStart = stopAt - ADAPTIVE_WINDOW_MM - 8
    if (encStart > this.state[active].positionMm) await this.movePistons({ [active]: encStart }, token, ADAPTIVE_JOG_PCT)
    const rot0 = this.state.rotation.positionMm
    await Promise.all([
      this.movePistons({ [active]: stopAt - ADAPTIVE_WINDOW_MM }, token, ADAPTIVE_JOG_PCT),
      this.rotateTo(rot0 + 6, token, 1.2),
    ])
    await this.movePistons({ [active]: stopAt }, token, ADAPTIVE_JOG_PCT)
    await this.sleep(200, token)
    let bend = this.state[active].positionMm
    total = bend >= targetDisp - 0.5 ? 1 : 2
    job.totalPasos = total
    let r = radiusAt(bend)
    this.setProgress(job.id, 0, total, 'Paso 1 bükülüyor (adaptif temas)', { currentRadiusMm: r })
    await swapSplit(active, passive, bend, active === 'leftPiston' ? far : home)
    let done = 1
    this.setProgress(job.id, done, total, 'Paso 1 tamamlandı (adaptif temas)', { currentRadiusMm: r })
    ;[active, passive] = [passive, active]

    // ── PASO 2+ ──
    while (bend < targetDisp - 0.5) {
      // EXCEL 32 — backend gibi: paso hareketinden önce gerçek hedefin beklenen R'si
      this.setProgress(job.id, done, total, `Paso ${done + 1} bükülüyor`, { currentPasoExpectedRadiusMm: radiusAt(targetDisp) })
      await slack()
      await this.movePistons({ [passive]: SAFE_BACKWARD_MM }, token, 100)
      bend = targetDisp // demo: paso 2 doğrudan son hedef
      await this.movePistons({ [active]: bend }, token, 100)
      r = radiusAt(bend)
      this.setProgress(job.id, done, total, `Paso ${done + 1} bükülüyor`, { currentRadiusMm: r })
      await swapSplit(active, passive, bend, active === 'leftPiston' ? far : home)
      done++
      this.setProgress(job.id, done, total, `Paso ${done} tamamlandı`, { currentRadiusMm: r })
      ;[active, passive] = [passive, active]
      await this.sleep(300, token)
    }

    if (doSpringback) {
      // ── GERİ ESNEME ÖLÇÜM + DÜZELTME (SpringbackAutoCorrectHandler) ──
      this.setProgress(job.id, done, done, 'Geri esneme düzeltmesi başlıyor...')
      await this.sleep(1000, token)
      const fmt = (d: number) => `Ø${d.toFixed(1)}`
      let partOnRight = this.state.rotation.positionMm > far / 2
      let prevDiameter = T
      for (let it = 1; it <= 20; it++) {
        const sideKey = partOnRight ? 'right' : 'left'
        const sideTr = partOnRight ? 'SAĞ' : 'SOL'
        const msg = (t: string, extra: Partial<BendingProgress> = {}) =>
          this.setProgress(job.id, done, done, `Geri esneme ${it}: ${t}`, extra)
        // ADIM 1: üst boşluk alma
        msg('üst top boşluk alıyor')
        await slack()
        // ADIM 2: pnömatik uzat + oku + geri çek
        msg(`ölçüm pnömatiği uzatılıyor (${sideTr})`)
        await this.movePneumatic(sideKey, true, token)
        msg('sensör okunuyor...')
        await this.sleep(2000, token)
        const m = measures[Math.min(it - 1, measures.length - 1)]
        const err = Math.abs(m - T)
        // 2026-12-01 — backend gibi son ölçüm üst ekrana
        if (this.progress?.jobId === job.id)
          this.progress = { ...this.progress, lastMeasurement: { iteration: it, side: partOnRight ? 'Right' : 'Left', success: true, diameterMm: m, targetDiameterMm: T, toleranceMm: tol, differenceMm: m - T, withinTolerance: err <= tol, measuredAt: new Date().toISOString() } }
        await this.movePneumatic(sideKey, false, token)
        if (err <= tol) {
          msg(`${fmt(m)} ölçüldü ✓ tolerans içinde`, { currentRadiusMm: m / 2 })
          await this.sleep(2500, token)
          break
        }
        if (m <= T) {
          msg(`${fmt(m)} ölçüldü — düzeltme gerekmiyor`, { currentRadiusMm: m / 2 })
          await this.sleep(2500, token)
          break
        }
        const act: PistonKey = partOnRight ? 'rightPiston' : 'leftPiston'
        const pas: PistonKey = partOnRight ? 'leftPiston' : 'rightPiston'
        const overrun = m - T
        if (overrun <= ROTATION_ONLY_MAX_OVERRUN) {
          msg(`${fmt(m)} ölçüldü → düzeltmesiz, karşıdan ölçülecek`, { currentRadiusMm: m / 2 })
          await this.sleep(1800, token)
          await swapSplit(act, pas, this.state[act].positionMm, partOnRight ? home : far)
        } else {
          const corr = Math.round((prevDiameter - overrun * CORRECTION_COEF) * 100) / 100
          prevDiameter = corr
          const pos = disp(calcPush({ ...base, diameter: corr }) ?? pushMax)
          msg(`${fmt(m)} ölçüldü → düzeltme ${fmt(corr)}`, { currentRadiusMm: m / 2 })
          await this.sleep(1800, token)
          msg(`düzeltme bükümü (${sideTr} top ${pos.toFixed(1)})`, { currentRadiusMm: m / 2 })
          await slack()
          await this.movePistons({ [act]: pos }, token, 100)
          await swapSplit(act, pas, pos, partOnRight ? home : far)
        }
        partOnRight = !partOnRight
        await this.sleep(500, token)
      }
    }
    this.pressureHold = null
    this.setProgress(job.id, done, done, 'Büküm tamamlandı!')
  }

  /** Ölçüm pnömatiği (SLPIS/GT2 sensör kolu) uzat / geri çek — ~1.2sn */
  private async movePneumatic(side: 'left' | 'right', extend: boolean, token: number): Promise<void> {
    const pn = side === 'left' ? this.state.leftPneumatic : this.state.rightPneumatic
    pn.activeDirection = extend ? 1 : -1
    pn.extended = false
    pn.retracted = false
    const from = pn.encoderPosition
    const to = extend ? 120 : 0
    const steps = 12
    for (let k = 1; k <= steps; k++) {
      await this.sleep(100, token)
      pn.encoderPosition = Math.round(from + ((to - from) * k) / steps)
    }
    pn.activeDirection = 0
    pn.extended = extend
    pn.retracted = !extend
  }

  /**
   * Çok açılı — ExecuteArcBendingHandler + ArcMeasureAndCorrectHandler ile adım adım aynı
   * (sensör Sol varsayımı, segmentler baştan girilmiş):
   *   Sıkıştır → Sıfırla (başlangıç = Reset − safety − max(0, L1 − safety)) →
   *   her segment: mod kararı (L > |XA1| ve kalan > |XA1| → Middle · sadece kalan → Normal ·
   *   sadece L → ReverseNormal) → "SegN düzlük" rotasyonu → pasif (Normal: güvenli geri, Middle: stage'de) →
   *   nOdd paso (her paso: üst boşluk → piston → rotasyon ileri/geri → mesaj) → aktif sonra pasif
   *   stage'e → ölçüm (rot = yay başı + max(yay, 800), karşı taraf pnömatik 5+5+5 sn) →
   *   tolerans dışıysa SPLIT (yarım + tam) düzeltme → tekrar ölç.
   *   Ölçüm/düzeltme sırasında ekrana yeni mesaj YOK (gerçekteki gibi son paso mesajı kalır).
   *   Son segmentten sonra rotasyon / üst top kalkma YOK.
   */
  private async runArc(job: DemoJob, st: (typeof STAGES)[number], token: number): Promise<void> {
    const ordered = [...(job.segments ?? [])].sort((a, b) => a.segmentOrder - b.segmentOrder)
    // Planlayıcı TERS sıra seçtiyse backend gibi segmentler çevrilir (yeni Seg1 = orijinal SegN, L = parça sonu)
    const segs = job.isReversedArcOrder === true ? buildReversedSegments(ordered, job.partLengthMm) : ordered
    const P = segs.length
    const G = (job.arcStepDistanceMm ?? job.stepDistanceMm) || 15
    const LT = job.partLengthMm
    const safety = job.safetyMarginMm || 50
    const tol = Number(job.toleranceMm) > 0 ? Number(job.toleranceMm) : 5
    const xA1Abs = Math.abs(st.xa1)
    const maxRot = LT - safety
    const fwd = 1 // sensör Sol → parça hep sağa sürülür
    const approx = P * 6
    const f1 = (v: number) => v.toFixed(1).replace('.', ',') // Türkçe Windows kültürü

    const arcLenOf = (s: (typeof segs)[number]) => (2 * Math.PI * s.radiusMm * (180 - s.angleDeg)) / 360
    const decideMode = (L: number, kalan: number): 'Normal' | 'Middle' | 'ReverseNormal' =>
      L > xA1Abs && kalan > xA1Abs ? 'Middle' : !(L > xA1Abs) && kalan > xA1Abs ? 'Normal' : L > xA1Abs ? 'ReverseNormal' : 'Normal'

    // ── Ön plan: her segmentin modu, hedefi (ekran ölçeği için en derin push) ──
    let adv = 0
    const plans = segs.map((seg, i) => {
      const order = i + 1
      const arcLen = arcLenOf(seg)
      const duzlukEf = order === 1 ? Math.max(seg.straightAfterMm, safety) : seg.straightAfterMm
      let arcEf = arcLen
      if (order === P) {
        const physRem = LT - (adv + duzlukEf) - arcLen
        if (physRem < safety) arcEf = Math.max(0, arcLen - (safety - physRem))
      }
      const kalan = LT - (adv + duzlukEf + arcEf)
      adv += duzlukEf + arcEf
      const mode = decideMode(seg.straightAfterMm, kalan)
      const center = mode === 'Middle' ? CENTER_MIDDLE : CENTER_NORMAL
      const base = { ball: BALL, thickness: job.profileA, center, xa1: st.xa1, ya1: 0, theta: THETA }
      const push = calcPush({ ...base, diameter: seg.radiusMm * 2 }) ?? 250
      const contact = calcPush({ ...base, diameter: 200_000 }) ?? push - 40
      // Düzeltme (iterasyon 1 ölçümü hedefin %3 üstü → SPLIT) — hesap job.CenterDistanceMm ile (gerçek kodda böyle)
      const measured1 = seg.radiusMm * 1.03 + tol
      const corrD = 2 * seg.radiusMm - (2 * measured1 - 2 * seg.radiusMm) * CORRECTION_COEF
      const corrBase = { ...base, center: CENTER_NORMAL }
      const corrPush = calcPush({ ...corrBase, diameter: corrD }) ?? push
      // Demo senaryosu: ortadan bükülen segmentler 1 düzeltme alır (ilk ölçüm tolerans dışı → SPLIT →
      // ikinci ölçüm tolerans içinde); ön bükümlü (adaptif, tek paso) segmentte ilk ölçüm tutar.
      const correct = mode === 'Middle' && corrPush > push
      return { seg, order, arcLen, duzlukEf, arcEf, mode, base, push, contact, measured1, corrPush, correct }
    })
    // Ekranda en derin konum (son düzeltme dahil) = MAX_PISTON_MM; diğer hedefler gerçek hesap farkıyla altında
    const pushMax = Math.max(1, ...plans.map((p) => (p.correct ? p.corrPush : p.push)))
    const disp = this.displayMapper(pushMax, Math.max(st.left, st.right))

    this.setProgress(job.id, 0, approx, 'Arc büküm başlatıldı', { completedSegmentOrder: 0, totalSegmentCount: P })

    // ── Sıkıştır ──
    this.setProgress(job.id, 0, approx, 'Parça sıkıştırılıyor...', { completedSegmentOrder: 0, totalSegmentCount: P })
    if (!job.manualPlacement) await this.waitUntil(() => this.partSensor, token)
    await this.movePistons({ upperPiston: CLAMP_UPPER_MM }, token, 30)
    this.pressureHold = CLAMP_PRESSURE_BAR
    await this.sleep(800, token)

    // ── Sıfırla (ZeroPartArc) ──
    this.setProgress(job.id, 0, approx, 'Parça sıfırlanıyor...', { completedSegmentOrder: 0, totalSegmentCount: P })
    if (!job.manualPlacement) {
      const p0 = this.state.rotation.positionMm
      await this.rotateTo(p0 + 140, token, 80)
      if (this.partSensor) this.togglePartSensor()
      await this.sleep(200, token)
      await this.rotateTo(p0 + 12, token, 10)
      if (!this.partSensor) this.togglePartSensor()
      await this.sleep(200, token)
    } else {
      // Elle konumlandırma: sensör araması yok — mevcut konum referans
      await this.sleep(100, token)
    }
    const L1 = plans[0]?.seg.straightAfterMm ?? 0
    const startPos = this.zeroResetMm() - safety - Math.max(0, L1 - safety)
    // Parça kenarı sensörden uzaklaşır → sensör pasif (büküm boyunca pasif kalır)
    if (this.partSensor) this.togglePartSensor()
    if (startPos > 0) await this.rotateTo(this.state.rotation.positionMm + fwd * startPos, token, 50)
    await this.sleep(200, token)
    this.state.rotation.positionMm = 0
    this.rotationTarget = 0
    this.rotationVel = 0

    let rotAcc = 0
    let completed = 0
    const slack = async () => {
      this.pressureHold = null
      await this.movePistons({ upperPiston: this.state.upperPiston.positionMm + SLACK_UPPER_MM }, token, 30)
    }
    const rotGuard = async (target: number) => {
      if (Math.abs(target) > maxRot) throw new Error(`rotasyon ${target.toFixed(0)} > ${maxRot}`)
      await this.rotateTo(target, token, 100)
    }

    for (const p of plans) {
      const n = p.order
      const segExtra = { completedSegmentOrder: n - 1, totalSegmentCount: P }
      const rev = p.mode === 'ReverseNormal'
      const rs = rev ? -1 : 1
      // Aktif: Normal → sensör tarafı (sol), Middle / ReverseNormal → karşı (sağ)
      const active: PistonKey = p.mode === 'Normal' ? 'leftPiston' : 'rightPiston'
      const passive: PistonKey = active === 'leftPiston' ? 'rightPiston' : 'leftPiston'
      const actRest = active === 'leftPiston' ? st.left : st.right
      const pasRest = passive === 'leftPiston' ? st.left : st.right
      const target = disp(p.push)
      let segMaxPos = -Infinity
      const updR = (extra: Partial<BendingProgress>) => {
        const pos = Math.max(this.state[active].positionMm, p.mode === 'Middle' ? this.state[passive].positionMm : -Infinity)
        if (pos > segMaxPos) segMaxPos = pos
        const push = this.pushFromDisplay(segMaxPos, pushMax)
        return { ...extra, currentRadiusMm: radiusFromPush(push, p.base) }
      }

      // 4b) Düzlük rotasyonu
      const delta = (n === 1 ? 0 : p.seg.straightAfterMm) + (rev ? p.arcEf : 0)
      this.setProgress(job.id, completed, approx, `Seg${n} düzlük`, { ...segExtra, currentRadiusMm: null })
      const sbTarget = rotAcc + fwd * delta
      await rotGuard(sbTarget)
      rotAcc = sbTarget

      // 4d) Pasif top
      if (p.mode !== 'Middle') await this.movePistons({ [passive]: SAFE_BACKWARD_MM }, token, 100)

      // 4e) Paso planı
      const pistonStart = this.state[active].positionMm
      const pushDist = target - pistonStart
      let nOdd = 1
      let actualStep = 0
      let activeCount = 1
      if (pushDist > 0.5) {
        if (p.mode === 'Middle') {
          const naive = Math.max(1, Math.ceil(pushDist / G))
          const rem = pushDist - (naive - 1) * G
          activeCount = naive > 1 && rem <= G / 3 + 0.001 ? naive - 1 : naive
          nOdd = 2 * activeCount - 1
        } else {
          const nRaw = Math.max(1, Math.ceil(pushDist / G))
          nOdd = nRaw % 2 === 0 ? Math.max(1, nRaw - 1) : nRaw
          actualStep = pushDist / nOdd
        }
      }

      // 4f) Paso döngüsü
      let skipRest = false
      for (let k = 1; k <= nOdd; k++) {
        const isFwd = k % 2 === 1
        await slack()
        let moved: PistonKey = active
        if ((p.mode === 'Normal' || rev) && k === 1 && pushDist > 0.5) {
          // Adaptif ön büküm (demo senaryosu): %20 jog, temasta rotasyon enkoderi oynar, sonra
          // 10mm pencere durgun → piston DOĞRUDAN HEDEFTE durur → kalan pasolar atlanır (tek paso).
          const encStart = Math.max(this.state[active].positionMm, target - ADAPTIVE_WINDOW_MM - 8)
          if (encStart > this.state[active].positionMm) await this.movePistons({ [active]: encStart }, token, ADAPTIVE_JOG_PCT)
          const r0 = this.state.rotation.positionMm
          await Promise.all([
            this.movePistons({ [active]: Math.max(encStart, target - ADAPTIVE_WINDOW_MM) }, token, ADAPTIVE_JOG_PCT),
            this.rotateTo(r0 + fwd * 5, token, 1.2),
          ])
          await this.movePistons({ [active]: target }, token, ADAPTIVE_JOG_PCT)
          const stopPos = target
          await this.sleep(200, token)
          const now = this.state[active].positionMm
          const finalT = Math.max(stopPos, Math.min(now + Math.max(0, actualStep - ADAPTIVE_WINDOW_MM), target))
          if (Math.abs(finalT - now) > 0.05) await this.movePistons({ [active]: finalT }, token, 100)
          if (nOdd > 1) {
            const remaining = target - this.state[active].positionMm
            if (remaining < 0.5) skipRest = true
            else actualStep = remaining / (nOdd - 1)
          }
        } else if (p.mode === 'Middle') {
          if (isFwd) {
            const m = (k + 1) / 2
            const t = m === activeCount ? target : Math.min(pistonStart + m * G, target)
            await this.movePistons({ [active]: t }, token, 100)
          } else {
            moved = passive
            const t = Math.min(this.state[active].positionMm + G / 2, target)
            if (t > this.state[passive].positionMm + 0.05) await this.movePistons({ [passive]: t }, token, 100)
          }
        } else if (pushDist > 0.5) {
          const t = Math.min(this.state[active].positionMm + actualStep, target)
          await this.movePistons({ [active]: t }, token, 100)
        }
        const rotT = isFwd ? rotAcc + fwd * rs * p.arcEf : rotAcc
        await rotGuard(rotT)
        completed++
        const label = `Seg${n} paso${k}/${nOdd} (${isFwd ? 'fwd' : 'rew'}) [${moved === 'leftPiston' ? 'Left' : 'Right'}] piston ${f1(this.state[moved].positionMm)}mm`
        this.setProgress(job.id, completed, approx, label, updR(segExtra))
        if (skipRest) break
      }
      const lastMsg = this.progress?.message ?? ''

      // 4g) Ölçüm öncesi: aktif → stage, sonra pasif → stage
      await this.movePistons({ [active]: actRest }, token, 100)
      await this.movePistons({ [passive]: pasRest }, token, 100)

      // 4h) Ölçüm + düzeltme (mesaj yok — son paso mesajı kalır)
      // Ölçüm: yay sonundan stage |XA1| kadar daha (backend daf4989, yay boyundan bağımsız)
      const rotMeas = rotAcc + rs * fwd * (p.arcEf + xA1Abs)
      const rotYay = rotAcc + rs * fwd * p.arcEf
      // STANDART SÜRÜM (2026-11-17): backend SkipMeasurement=true gibi — ölçüm / SPLIT düzeltmesi YOK,
      // parça yay sonunda kalır, sonraki segmente geçilir (operatör sonucu kendisi ölçer)
      if (!IS_STANDARD && Math.abs(rotMeas) <= maxRot) {
        await this.rotateTo(rotMeas, token, 100)
        const measSide: 'left' | 'right' = rev ? 'left' : 'right' // Normal/Middle: sensörün tersi
        let curPos = target
        for (let it = 1; it <= 2; it++) {
          await this.movePneumatic(measSide, true, token)
          await this.sleep(5000, token) // PneumaticWaitMs
          await this.sleep(5000, token) // örnekleme
          // Demo senaryosu: düzeltmeli segmentte ilk ölçüm hedefin %3 üstü (az bükülmüş), sonra tolerans içinde
          const measuredR = p.correct && it === 1 ? p.measured1 : p.seg.radiusMm + (Math.random() * 1.0 - 0.5) * tol
          // Gerçekteki gibi ölçülen R ekrana basılmaz (BendingProgressService en derin itişin R'sini tutar)
          await this.movePneumatic(measSide, false, token)
          await this.sleep(3800, token) // geri çekme bekleme (toplam 5sn)
          if (Math.abs(p.seg.radiusMm - measuredR) <= tol) break
          // SPLIT düzeltme
          const newPos = disp(p.corrPush)
          const push = newPos - curPos
          if (push <= 0) break // fazla bükülmüş — açılamaz
          await this.rotateTo(rotYay, token, 100) // a
          if (p.mode === 'Middle') {
            await this.movePistons({ [active]: curPos }, token, 100) // b.1
            await this.movePistons({ [passive]: curPos + push / 2 }, token, 100) // b.2
            await this.rotateTo(rotAcc, token, 100) // c — büküm 1
            await this.movePistons({ [active]: newPos }, token, 100) // d
            await this.rotateTo(rotYay, token, 100) // e — büküm 2
          } else {
            await this.movePistons({ [passive]: SAFE_BACKWARD_MM }, token, 100) // a.2
            await this.movePistons({ [active]: curPos + push / 2 }, token, 100) // b
            await this.rotateTo(rotAcc, token, 100) // c — büküm 1
            await this.movePistons({ [active]: newPos }, token, 100) // d
            await this.rotateTo(rotYay, token, 100) // e — büküm 2
          }
          this.setProgress(job.id, completed, approx, lastMsg, updR(segExtra))
          await this.movePistons({ [active]: actRest }, token, 100) // f
          await this.movePistons({ [passive]: pasRest }, token, 100) // f.2
          await this.rotateTo(rotMeas, token, 100) // g
          curPos = newPos
        }
      }

      // 4i) Segment sonu (mantıksal yay sonu)
      rotAcc = rotAcc + fwd * (rev ? -p.arcEf : p.arcEf)
    }

    this.pressureHold = null
    this.setProgress(job.id, completed, approx, 'Arc büküm tamamlandı', { completedSegmentOrder: P, totalSegmentCount: P })
  }

  // ─────────────────────────────────────────────────────────────
  // REST yönlendirici
  // ─────────────────────────────────────────────────────────────

  private sensorTestAbort: (() => void) | null = null // SENSÖR DENEMESİ (demo)

  async handle(method: string, rawUrl: string, body: unknown): Promise<unknown> {
    const u = new URL(rawUrl)
    const path = u.pathname.replace(/\/+$/, '')
    const b = (body ?? {}) as Record<string, unknown>
    const ok = { success: true }
    let m: RegExpExecArray | null

    // ── genel ──
    if (path === '/health') return { status: 'ok' }
    if (path === '/api/machine/state') return this.state
    // GÜVENLİ KAPATMA (2026-11-30) — demo: acil stop (F3) arıza, çalışan iş meşgul
    if (path === '/api/machine/shutdown-check') {
      const busy: string[] = []
      if (this.activeJobId != null) busy.push(`Çalışan büküm var (iş #${this.activeJobId})`)
      const faults: string[] = isDemoEstopPressed() ? ['Acil stop basılı'] : []
      const gonyeEnabled = this.machineSettings.safeShutdownGonyeEnabled !== false
      return {
        canShutdown: busy.length === 0, canGonye: gonyeEnabled && busy.length === 0 && faults.length === 0, gonyeEnabled,
        motorRunning: this.state.hydraulicMotorState === 2, plcConnected: true, busy, faults,
      }
    }

    // ── Bulut v2: kalıp kütüphanesi, yönetilen veriler, checklist, demo servis talebi (demoCloudData.ts) ──
    const v2 = demoCloudData(rawUrl, u, path, method, b)
    if (v2) return v2.value

    // ── hesap / plan ──
    if (path === '/api/bending/calculate') {
      const d = calcPush({
        ball: Number(b.ballDiameter) || BALL,
        thickness: Number(b.thickness),
        center: Number(b.centerDistance) || CENTER_NORMAL,
        diameter: Number(b.targetBendingDiameter),
        xa1: Number(b.xA1) || -493,
        ya1: Number(b.yA1) || 0,
        theta: Number(b.theta) || THETA,
      })
      if (d == null) return { success: false, pistonPosition: 0, error: 'Bu parametrelerle büküm yapılamaz' }
      return { success: true, pistonPosition: d, xArc: 0, yArc: 0, discriminant: 0, ballRadius: BALL / 2, arcRadius: Number(b.targetBendingDiameter) / 2, k: 0, r2: 0 }
    }
    if (path === '/api/bending/geometric/preview') {
      const target = Number(b.targetPositionMm) || 0
      const step = Number(b.stepDistanceMm) || 10
      // Backend BendingCalculator.GeneratePasoSteps: global hedef 0'dan adım adım (ilk adım firstStepDistanceMm
      // verilirse o) hedefe kadar artar, sonra karşı tarafta 1 TEKRAR pasosu → toplam = ceil(hedef/adım) + 1
      const firstStep = Number(b.firstStepDistanceMm) > 0 ? Number(b.firstStepDistanceMm) : step
      const pushes: number[] = []
      for (let g = 0; pushes.length < 10_000; ) {
        g += pushes.length === 0 ? firstStep : step
        if (g >= target) {
          pushes.push(target)
          break
        }
        pushes.push(g)
      }
      pushes.push(target) // tekrar pasosu (karşı taraf)
      const totalPasos = pushes.length
      // EXCEL 32 — geometri verildiyse paso başına beklenen R (backend LiveBendRadiusEstimator ile aynı ters hesap)
      const geo =
        Number(b.ballDiameterMm) > 0 && Number(b.thicknessMm) > 0 && Number(b.centerDistanceMm) > 0
          ? {
              ball: Number(b.ballDiameterMm),
              thickness: Number(b.thicknessMm),
              center: Number(b.centerDistanceMm),
              xa1: Number(b.xA1) || -493,
              ya1: Number(b.yA1) || 0,
              theta: Number(b.thetaDeg) || THETA,
            }
          : null
      const side = b.activeSensorSide === 'Right' ? 'Right' : 'Left'
      const pasoSteps = pushes.map((push, i) => {
        const r = geo ? radiusFromPush(push, geo) : null
        return {
          pasoNumber: i + 1,
          activeSide: (i % 2 === 0) === (side === 'Left') ? 'Left' : 'Right',
          activePistonTargetMm: Math.round(push * 100) / 100,
          passivePistonTargetMm: SAFE_BACKWARD_MM,
          rotationDirection: (i % 2 === 0) === (side === 'Left') ? -1 : 1,
          rotationDistanceMm: Math.max(0, (Number(b.partLengthMm) || 0) - 2 * (Number(b.safetyMarginMm) || 0)),
          isRepeatPaso: i === totalPasos - 1,
          expectedRadiusMm: r != null ? Math.round(r * 10) / 10 : null,
        }
      })
      return { success: true, totalPasos, pasoSteps }
    }
    if (path === '/api/bending/arc/validate-plan') {
      // Backend BendingController.ValidateArcPlan + ArcExtensionPlanner ile aynı (parça uzatma / ters sıra)
      const segs = ((b.segments as PlannerSegment[]) ?? []).map((s) => ({
        segmentOrder: Number(s.segmentOrder) || 0,
        radiusMm: Number(s.radiusMm) || 0,
        angleDeg: Number(s.angleDeg) || 0,
        straightAfterMm: Number(s.straightAfterMm) || 0,
      }))
      if (segs.length === 0) demoFail(400, rawUrl, 'Segments zorunlu', { success: false })
      const xa1Abs = Number(b.xa1AbsMm) > 0 ? Number(b.xa1AbsMm) : 465
      const profileA = Number(b.profileAMm) || 0
      const chosenSt = Number(b.stageNumber) > 0 ? [this.stageDef(Number(b.stageNumber))].find((s) => s != null && profileA <= s.maxProfileAMm) : undefined
      const measurementDistanceMm = profileA > 0 ? Math.abs((chosenSt ?? this.recommendStage(profileA)).xa1) || xa1Abs : xa1Abs
      const r = planArc({ segments: segs, partLengthMm: Number(b.partLengthMm) || 0, xa1AbsMm: xa1Abs, measurementDistanceMm })
      if (!r.canBend) demoFail(400, rawUrl, r.errorMessage ?? 'Plan oluşturulamadı', { success: false })
      return {
        success: true, isReversed: r.isReversed, extensionMm: r.extensionMm, side: r.side,
        isMeasurementOnly: r.isMeasurementOnly, adjustedPartLengthMm: r.adjustedPartLengthMm,
        adjustedSegments: r.adjustedSegments, warningMessage: r.warningMessage,
        bendIssue: r.bendIssue, measureIssue: r.measureIssue, orderIssue: r.orderIssue,
      }
    }
    if (path === '/api/preparation/recommend-stage') {
      const s = this.recommendStage(Number(u.searchParams.get('profileA')) || 0)
      return { stageNumber: s.stageNumber, stageId: s.stageId, name: s.name, maxProfileAMm: s.maxProfileAMm, leftOffsetMm: s.left, rightOffsetMm: s.right, lowerOffsetMm: s.lower, reason: 'Profil A uygun en küçük stage' }
    }
    if (path === '/api/preparation/stage') {
      const rulerBlock = this.safeGonye.blockReason()
      if (rulerBlock) throw new HttpError(409, rawUrl, rulerBlock, { success: false, errorMessage: rulerBlock, operationName: 'Stage' })
      await this.applyStage(Number(b.targetStage) || 1, Number(b.speedPercent) || 50)
      return { success: true }
    }
    if (path === '/api/preparation/unload/stop') {
      // Tahliye DURDUR — devam eden tahliyeyi keser (runToken), üst top + rotasyon yerinde durur.
      // Tahliye yoksa success=true döner ama hiçbir ekseni durdurmaz (bilinçli fark): gerçek backend
      // tahliye yokken çalışan büküm varsa stop GÖNDERMEZ, yoksa üst top + rotasyona stop gönderir —
      // demoda tahliye/job dışında süren hareket olmadığından sonuç aynı. Çalışan job'a dokunmaz.
      if (this.unloadRunning) this.stopMotion()
      return { success: true, errorMessage: null }
    }
    if (path === '/api/preparation/unload') {
      // Tahliye (SEKIL-18): üst top seçilen mm kadar GERİ çekilir (baskı biter), ardından
      // seçilen mesafe kadar rotasyon (işaret = yön). Yan toplar oynamaz.
      // Cevap sözleşmesi: { success, errorMessage, appliedUpperRetractMm, appliedRotationMm, cancelled }
      // Hatalar gerçek backend gibi 400/409 + aynı gövde (EngineApiClient body'yi normalize eder).
      const fail = (status: number, errorMessage: string): never => {
        throw new HttpError(status, rawUrl, errorMessage, {
          success: false, errorMessage, appliedUpperRetractMm: 0, appliedRotationMm: 0, cancelled: false,
        })
      }
      if (this.pressureTest.active) fail(409, 'Basınç düşüş testi çalışıyor — önce durdurun')
      const retract = Number(b.upperRetractMm)
      const rot = Number(b.rotationMm)
      if (!Number.isFinite(retract) || retract < 0 || retract > UNLOAD_MAX_UPPER_MM)
        fail(400, `Üst top geri çekme 0-${UNLOAD_MAX_UPPER_MM} mm arasında olmalı`)
      if (!Number.isFinite(rot) || Math.abs(rot) > UNLOAD_MAX_ROTATION_MM)
        fail(400, `Rotasyon mesafesi en fazla ${UNLOAD_MAX_ROTATION_MM} mm olabilir`)
      if (this.activeJobId != null && this.jobs.get(this.activeJobId)?.status === 3)
        fail(409, 'Çalışan bir büküm var — tahliye yapılamaz')
      if (this.unloadRunning) fail(409, 'Tahliye zaten devam ediyor')

      const token = this.runToken
      const upper0 = this.state.upperPiston.positionMm
      const rot0 = this.state.rotation.positionMm
      // NOT: demo applied* = ÖLÇÜLEN gerçekleşen hareket (iptalde kısmi); gerçek backend
      // appliedRotationMm = KOMUT (tam mm) ve üst topu gönye güvenli geri sınırına kırpar (demo 0'a).
      // UI bu alanları göstermiyor — fark kabul edildi.
      const applied = () => ({
        appliedUpperRetractMm: Math.round(Math.max(0, upper0 - this.state.upperPiston.positionMm) * 100) / 100,
        appliedRotationMm: Math.round((this.state.rotation.positionMm - rot0) * 100) / 100,
      })
      this.unloadRunning = true
      this.pressureHold = null
      try {
        if (retract > 0) {
          const target = Math.max(0, upper0 - retract) // gönye referansının altına inmez (kırpılır, applied'da görünür)
          await this.movePistons({ upperPiston: target }, token, 50)
        }
        // Süreli rotasyon (gerçek makinede üst top açıkken encoder ilerlemez) — demo sadece süreyi bekler
        const rotSec = Number(b.rotationSeconds) || 0
        if (Math.abs(rotSec) > 60) fail(400, 'Rotasyon süresi en fazla 60 sn olabilir')
        if (Math.abs(rotSec) >= 0.1) await this.sleep(Math.abs(rotSec) * 1000, token)
        else if (Math.abs(rot) > 0.5) await this.rotateTo(rot0 + rot, token, 60)
        return { success: true, errorMessage: null, ...applied(), cancelled: false }
      } catch (err) {
        if (err instanceof Cancelled) {
          return { success: false, errorMessage: 'Tahliye durduruldu', ...applied(), cancelled: true }
        }
        throw err
      } finally {
        this.unloadRunning = false
      }
    }
    if (path === '/api/preparation/gonye') {
      // 2026-11-19 GÜVENLİ GÖNYE — her gönye güvenli (demoSafeGonye.ts; 409 onay / 403 yetki / 400 engel)
      // 2026-11-20: yan dayamalar önce en geriye (ayar SideSupportGonyeRetractEnabled)
      if (this.machineSettings.sideSupportGonyeRetractEnabled !== false) this.sideRulers.retractAll(this.machineSettings)
      return this.safeGonye.run(rawUrl, b)
    }

    // ── job ──
    if (path === '/api/bending-jobs' && method === 'POST') {
      const id = this.nextJobId++
      const job: DemoJob = {
        ...(b as object),
        id,
        status: 2,
        method: Number(b.method) || 0,
        profileA: Number(b.profileA) || 40,
        targetDiameterMm: Number(b.targetDiameterMm) || 1000,
        partLengthMm: Number(b.partLengthMm) || 3000,
        stepDistanceMm: Number(b.stepDistanceMm) || 10,
        safetyMarginMm: Number(b.safetyMarginMm) || 50,
        totalPasos: Number(b.totalPasos) || 0,
        createdAt: new Date().toISOString(),
        // EXCEL 33 — gerçek DataApi gibi yeni kayıt işaretsiz başlar
        hasFailedMeasurement: false,
        failedMeasurementReason: null,
      } as DemoJob
      this.jobs.set(id, job)
      return job
    }
    if (path === '/api/bending-jobs' && method === 'GET') {
      // BÜKÜM GEÇMİŞİ — gerçek DataApi gibi CreatedAt desc, limit 1..1000, opsiyonel status
      this.seedJobHistory()
      const limit = Math.min(1000, Math.max(1, Number(u.searchParams.get('limit') ?? 50) || 50))
      const st = u.searchParams.get('status')
      return [...this.jobs.values()]
        .filter((j) => st == null || j.status === Number(st))
        .sort((a, b) => utcMs(b.createdAt) - utcMs(a.createdAt))
        .slice(0, limit)
    }
    if (path === '/api/bending-logs' && method === 'GET') {
      this.seedJobHistory()
      const jobId = Number(u.searchParams.get('jobId'))
      if (!(jobId > 0)) demoFail(400, rawUrl, 'jobId zorunlu')
      const cat = u.searchParams.get('category')
      const errorsOnly = u.searchParams.get('errorsOnly') === 'true'
      const limit = Math.min(20_000, Math.max(1, Number(u.searchParams.get('limit') ?? 500) || 500))
      const logs = (this.jobLogs.get(jobId) ?? [])
        .filter((l) => (!cat || l.category === cat) && (!errorsOnly || l.isError))
        .slice(0, limit)
      return { jobId, count: logs.length, logs }
    }
    if (path === '/api/bending-jobs/active') {
      return this.activeJobId != null ? (this.jobs.get(this.activeJobId) ?? null) : null
    }
    // AI ÖĞRENME KURALLARI (2026-11-19) — eşleşme + kurallar + ?explain=true (demoAiRecipeRules.ts)
    if (path === '/api/bending-jobs/similar' || path === '/api/ai-recipe-rules') return demoAiRecipeRules(rawUrl, path, method, u, b)
    if ((m = /^\/api\/bending-jobs\/(\d+)\/segments$/.exec(path))) {
      const job = this.jobs.get(Number(m[1]))
      if (job) job.segments = [...(job.segments ?? []), b as never]
      return ok
    }
    if ((m = /^\/api\/bending-jobs\/(\d+)$/.exec(path))) {
      const job = this.jobs.get(Number(m[1]))
      if (!job) throw new HttpError(404, rawUrl, 'Job bulunamadı')
      // DataApi PUT gibi gelen alanlar işe yazılır (ör. manualTargetLocked, calculatedPistonPositionMm) — id/durum korunur
      if (method === 'PUT') {
        const { id: _id, status: _st, ...rest } = b
        Object.assign(job, rest)
      }
      return job
    }
    if ((m = /^\/api\/bending-job\/(\d+)\/start$/.exec(path))) {
      const job = this.jobs.get(Number(m[1]))
      if (!job) return { success: false, error: 'Job bulunamadı' }
      if (this.pressureTest.active) {
        const error = 'Basınç düşüş testi çalışıyor — önce durdurun'
        throw new HttpError(409, rawUrl, error, { success: false, error })
      }
      // STANDART SÜRÜM (2026-11-17): backend gibi geri esneme düzeltmesi her zaman atlanır
      job.skipAutoCorrect = IS_STANDARD || u.searchParams.get('skipAutoCorrect') === 'true'
      // ELLE KONUMLANDIRMA (sensörsüz) — gerçek BendingJobController.StartJob ile aynı doğrulama
      const manualPlacement = u.searchParams.get('manualPlacement') === 'true'
      if (manualPlacement) {
        const side = u.searchParams.get('manualPlacementSide')
        const jobSide = String(job.activeSensorSide ?? 'Left')
        let err: string | null = null
        if (side !== 'Left' && side !== 'Right') err = "Elle konumlandırmada manualPlacementSide 'Left' veya 'Right' olmalı"
        else if (side.toLowerCase() !== jobSide.toLowerCase())
          err = `Elle konumlandırma tarafı (${side}) job tarafı (${jobSide}) ile aynı olmalı`
        if (err) throw new HttpError(400, rawUrl, err, { success: false, error: err })
      }
      job.manualPlacement = manualPlacement
      // 2026-11-19 GÜVENLİ GÖNYE — cetveller geçersizse 409 (gerçek StartJob gibi)
      const rulerBlock = this.safeGonye.blockReason()
      if (rulerBlock) throw new HttpError(409, rawUrl, rulerBlock, { success: false, error: rulerBlock })
      // EXCEL 34 — bakım kilidi (gerçek StartJob gibi 409; job Ready kalır)
      demoMaintenanceLockEnabled = this.machineSettings.maintenanceLockEnabled === true
      const maintLock = demoMaintenanceLock()
      if (maintLock.lockActive === true) {
        const msg = String(maintLock.lockMessage)
        throw new HttpError(409, rawUrl, msg, { success: false, error: msg })
      }
      if (this.activeJobId != null && this.jobs.get(this.activeJobId)?.status === 3)
        return { success: false, error: 'Zaten çalışan bir büküm var' }
      // EXCEL 27 — büküm başı güvenlik kontrolü (engel sadece safetyBlockingEnabled=true iken)
      const safetyBlock = this.safetyCheck('StartJob', job.id)
      if (safetyBlock) throw new HttpError(400, rawUrl, safetyBlock, { success: false, error: safetyBlock })
      if (DEMO_ENCODER_STALL) setTimeout(() => this.emitEncoderStall('Rotation'), 2500)
      void this.runJob(job)
      return { success: true, message: 'Büküm başlatıldı', jobId: job.id }
    }
    if (/^\/api\/bending-job\/\d+\/cancel$/.test(path) || path === '/api/machine/emergency-stop') {
      // EXCEL 26 — acil stop'ta durdurmadan önceki anın snapshot'ı (iş iptali kayıt açmaz)
      if (path === '/api/machine/emergency-stop') this.captureErrorSnapshot('EmergencyStop', 'Acil stop (yazılım)')
      this.abort()
      return ok
    }
    // STANDART SÜRÜM (2026-11-17) — elle düzeltme pasosu (BÜKÜM SONUCU ekranı)
    if ((m = /^\/api\/bending-job\/(\d+)\/manual-correct(\/status|\/stop)?$/.exec(path))) {
      return this.handleManualCorrect(Number(m[1]), m[2] ?? '', method, rawUrl, b)
    }
    // 2026-11-01 — acil stop kesintisi: demoda kesinti üretilmez, alarm sayfası açılırsa devam yok
    if (/^\/api\/bending-job\/\d+\/resume-status$/.test(path))
      return { canResume: false, reason: 'Demo modunda kaldığı yerden devam yok', alertCode: null, phase: null, completedPasos: 0, pendingChecks: [] }
    if (/^\/api\/bending-job\//.test(path)) return ok

    // ── manuel kontrol ──
    if ((m = /^\/api\/piston\/(\w+)\/(jog|position|pressure|stop)$/.exec(path))) {
      const key = PISTON_BY_NAME[m[1]]
      if (key) {
        const p = this.state[key]
        if (m[2] === 'jog') {
          const dir = Number(b.direction) || 0
          // UI: -1 = ileri (encoder artar), +1 = geri
          this.targets[key] = dir === 0 ? p.positionMm : dir < 0 ? 400 : -30
          this.pistonSpeedPct[key] = Number(b.speedPercent) || 30
          if (dir !== 0 && this.manualPressKey === key) this.releaseManualPress()
        } else if (m[2] === 'position') {
          // 2026-11-19 (tuş takımı hedef gönder): backend gibi motor + güvenli sınır kontrolü
          const mm = Number(b.positionMm) || 0
          if (this.state.hydraulicMotorState !== 2) throw new HttpError(400, rawUrl, 'Hidrolik motor hazır değil (3 saniye beklenmeli)', { success: false, error: 'Hidrolik motor hazır değil (3 saniye beklenmeli)' })
          const lim = p.safeForwardMm - p.safeBackwardMm > 0.1
          const err = !lim ? null
            : mm < p.safeBackwardMm - 0.01 ? `Pozisyon güvenli geri sınırın (${p.safeBackwardMm.toFixed(2)}mm) altında: ${mm.toFixed(2)}mm`
            : mm > p.safeForwardMm + 0.01 ? `Pozisyon güvenli ileri sınırın (${p.safeForwardMm.toFixed(2)}mm) üstünde: ${mm.toFixed(2)}mm`
            : null
          if (err) throw new HttpError(400, rawUrl, err, { success: false, error: err })
          this.targets[key] = mm
          this.pistonSpeedPct[key] = Number(b.speedPercent) || 50
          if (this.manualPressKey === key) this.releaseManualPress()
        } else if (m[2] === 'pressure') {
          // 2026-11-19: yön +1 ileri → sahte temasa kadar (≈15 mm, güvenli ileri sınırla kırpılır) gider ve
          // hedef basıncı tutar (S1 göstergesi); -1 geri → güvenli geri sınıra (mekanik limit benzeri) çekilir.
          const bar = Math.round(Number(b.pressureBar) || 0)
          const dir = Number(b.direction ?? 1)
          if (this.state.hydraulicMotorState !== 2) throw new HttpError(400, rawUrl, 'Hidrolik motor hazır değil (3 saniye beklenmeli)', { success: false, error: 'Hidrolik motor hazır değil (3 saniye beklenmeli)' })
          if (dir !== 1 && dir !== -1) throw new HttpError(400, rawUrl, 'Yön -1 (Geri) veya 1 (İleri) olmalı', { success: false, error: 'Yön -1 (Geri) veya 1 (İleri) olmalı' })
          if (bar < 0 || bar > 250) {
            const e = `Basınç 0-250 bar arasında olmalı: ${bar}`
            throw new HttpError(400, rawUrl, e, { success: false, error: e })
          }
          const lim = p.safeForwardMm - p.safeBackwardMm > 0.1
          this.targets[key] = dir > 0
            ? (lim ? Math.min(p.safeForwardMm, p.positionMm + 15) : p.positionMm + 15)
            : (lim ? p.safeBackwardMm : p.positionMm - 15)
          this.pistonSpeedPct[key] = Number(b.speedPercent) || 30
          if (dir > 0) {
            this.manualPressKey = key
            this.pressureHold = bar
          } else if (this.manualPressKey === key) {
            this.releaseManualPress()
          }
        } else {
          this.targets[key] = p.positionMm
        }
      }
      return ok
    }
    if ((m = /^\/api\/rotation\/(jog|position|distance|stop)$/.exec(path))) {
      const r = this.state.rotation
      if (m[1] === 'jog') {
        const dir = Number(b.direction) || 0
        this.rotationTarget = dir === 0 ? this.glideStop() : r.positionMm + dir * 100_000
        this.rotationSpeedPct = Number(b.speedPercent) || 30
      } else if (m[1] === 'position') {
        // Gerçek sözleşme { positionMm: int } (eski demo çağrıları 'position' gönderiyordu)
        this.rotationTarget = Number(b.positionMm ?? b.position) || 0
        this.rotationSpeedPct = Number(b.speedPercent) || 50
      } else if (m[1] === 'distance') {
        // Gerçek sözleşme { direction, distanceMm }: PLC'de CW (1) encoder AZALTIR, CCW (-1) ARTIRIR
        const dist = b.distanceMm != null ? (Number(b.direction) === -1 ? 1 : -1) * (Number(b.distanceMm) || 0) : Number(b.distance) || 0
        this.rotationTarget = r.positionMm + dist
        this.rotationSpeedPct = Number(b.speedPercent) || 50
      } else {
        this.rotationTarget = this.glideStop()
      }
      return ok
    }
    if (path === '/api/machine/motor') {
      // 2026-11-27 — BAKIM MODU KİLİDİ (backend MaintenanceMachineLockService gibi): bakım modunda motor çalıştırılamaz
      if (b.value && demoMaintenanceState.isInMaintenanceMode) {
        demoFail(400, rawUrl, 'BAKIM MODU AÇIK — hidrolik motor çalıştırılamaz. Önce bakım modundan çıkın.', { success: false })
      }
      this.state.hydraulicMotorState = b.value ? 2 : 0
      return ok
    }
    // MAKİNE DEĞERLERİ (2026-11-19) — fan / alarm aç-kapat
    if (path === '/api/machine/fan') {
      this.state.fanActive = !!b.value
      this.fanAuto.onManual(!!b.value) // OTOMATİK FAN: elle komut öncelikli
      return ok
    }
    if (path === '/api/machine/alarm') {
      this.state.alarmActive = !!b.value
      this.state.alarmMuted = false
      return ok
    }
    if (path === '/api/machine/alarm/unmute') {
      this.state.alarmActive = true
      this.state.alarmMuted = false
      return ok
    }
    if (path === '/api/machine/alarm/mute') {
      this.state.alarmActive = false
      this.state.alarmMuted = true
      return ok
    }
    if ((m = /^\/api\/pneumatic\/(left|right)\/(control|forward|backward|stop)$/.exec(path))) {
      // Manuel pnömatik basılı-tut: yön verilince tick'te hareket eder (0..120), stop'ta durur
      const side = m[1] as 'left' | 'right'
      const dir = m[2] === 'forward' ? 1 : m[2] === 'backward' ? -1 : m[2] === 'stop' ? 0 : Math.sign(Number(b.direction) || 0)
      this.manualPneuDir[side] = dir
      const pn = side === 'left' ? this.state.leftPneumatic : this.state.rightPneumatic
      pn.activeDirection = dir
      return ok
    }
    if ((m = /^\/api\/side-support\/(left|right)\/(joint|body|reel)\/position$/.exec(path))) {
      // 2026-11-20 — konuma gönder (PLC FB_SideSupportPosition benzetimi)
      const err = this.sideRulers.moveTo(m[1] as 'left' | 'right', m[2] as 'joint' | 'body' | 'reel', Number(b.mm), this.machineSettings)
      if (err) throw new HttpError(400, rawUrl, err, { success: false, error: err })
      return ok
    }
    if ((m = /^\/api\/side-support\/(left|right)\/(joint|body|reel)\/(forward|backward|stop)$/.exec(path))) {
      // 2026-11-19 — yan dayama cetveli komut aktifken hareket eder (demoSideRulers.ts)
      this.sideRulers.command(m[1] as 'left' | 'right', m[2] as 'joint' | 'body' | 'reel', m[3])
      return ok
    }
    if (/^\/api\/(machine|pneumatic|side-support)\//.test(path)) return ok

    // ── DataApi yan servisler ──
    if ((m = /^\/api\/user-preferences\/([^/]+)\/([^/]+)$/.exec(path))) {
      const key = `${m[1]}/${m[2]}`
      if (method === 'PUT') {
        const pref = { userKey: decodeURIComponent(m[1]), prefKey: decodeURIComponent(m[2]), valueJson: b.valueJson, updatedAt: new Date().toISOString() }
        this.prefs.set(key, pref)
        return pref
      }
      return this.prefs.get(key) ?? undefined
    }
    if (path === '/api/settings/stages' && method === 'GET') {
      const all = this.stageRecords()
      return u.searchParams.get('includeInactive') === 'true' ? all : all.filter((s) => s.isActive !== false)
    }
    if (path === '/api/settings/stages' && method === 'POST') {
      const id = 100 + this.extraStages.length
      const st = { ...this.withComputedLower(b), id, isActive: true } as (typeof this.extraStages)[number]
      this.extraStages.push(st)
      return st
    }
    if ((m = /^\/api\/settings\/stages\/(\d+)$/.exec(path)) && method === 'PUT') {
      const id = Number(m[1])
      const edit = this.withComputedLower(b)
      this.stageEdits.set(id, { ...this.stageEdits.get(id), ...edit, id })
      return { ...edit, id }
    }
    if (path === '/api/settings/reload') return ok
    if (path === '/api/settings/machine') {
      if (method === 'PUT') {
        this.machineSettings = { ...this.machineSettings, ...b, updatedAt: new Date().toISOString() }
        // 2026-11-19 — gerçek Api gibi: kayıttan hemen sonra güvenlik kontrolü yeni eşiklerle (otomatik fan bir sonraki tick'te)
        setTimeout(() => this.safetyCheck('Periodic'), 100)
      }
      return this.machineSettings
    }
    if (path === '/api/settings/gonye') {
      if (method === 'PUT') this.gonyeSettings = { ...this.gonyeSettings, ...b }
      return this.gonyeSettings
    }
    // Sıkıştırma telemetrisi — demoda canlı kayıt yok; makineden alınan CSV'ler (CSV İÇE AKTAR) gösterilir (2026-11-05)
    if (path === '/api/clamp-telemetry/sessions' && method === 'GET') {
      const page = Math.max(1, Number(u.searchParams.get('page') ?? 1) || 1)
      const pageSize = Math.min(100, Math.max(1, Number(u.searchParams.get('pageSize') ?? 20) || 20))
      const jobId = Number(u.searchParams.get('jobId')) || undefined
      return listClampLogs(page, pageSize, jobId)
    }
    {
      const mm = /^\/api\/clamp-telemetry\/sessions\/(\d+)$/.exec(path)
      if (mm && method === 'GET') {
        const s = getClampLog(Number(mm[1]))
        if (!s) demoFail(404, rawUrl, 'Oturum yok')
        const phase = u.searchParams.get('phase')
        const all = phase ? s!.samples.filter((x) => x.phase === phase.toUpperCase()) : s!.samples
        // 2026-12-10: gerçek DataApi gibi ?limit= → ilk N örnek + sampleTotal
        const limit = Number(u.searchParams.get('limit'))
        if (limit > 0) return { ...s, samples: all.slice(0, limit), sampleTotal: all.length }
        return phase ? { ...s, samples: all } : s
      }
    }
    if (path === '/api/error-snapshots' && method === 'GET') {
      // Hata anı snapshot'ları — gerçek DataApi sözleşmesiyle birebir (sayfalı özet, en yeni önce)
      this.seedErrorSnapshots()
      const page = Math.max(1, Number(u.searchParams.get('page') ?? 1) || 1)
      const pageSize = Number(u.searchParams.get('pageSize') ?? 30)
      if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) demoFail(400, rawUrl, 'pageSize 1-100 arası olmalı')
      const trig = u.searchParams.get('triggerType')
      const jid = u.searchParams.get('jobId')
      const rows = this.errorSnapshots.filter((s) =>
        (!trig || s.triggerType === trig) && (jid == null || s.bendingJobId === Number(jid)))
      const items = rows.slice((page - 1) * pageSize, page * pageSize).map((s) => {
        const { machineState: _ms, progress: _p, job: _j, logs: _l, ...summary } = s
        return summary
      })
      return { total: rows.length, page, pageSize, items }
    }
    if ((m = /^\/api\/error-snapshots\/(\d+)$/.exec(path)) && method === 'GET') {
      const s = this.errorSnapshots.find((x) => x.id === Number(m![1]))
      if (!s) demoFail(404, rawUrl, `Snapshot #${m[1]} bulunamadı`)
      return s
    }
    if (path === '/api/reports/bending-count' && method === 'GET') {
      // KIVRIM ADETLERİ RAPORU — demo büküm geçmişinden (BÜKÜM GEÇMİŞİ ile aynı işler)
      this.seedJobHistory()
      return demoBendingCountReport(rawUrl, u.searchParams, [...this.jobs.values()])
    }
    if (path === '/api/usage-time/summary' && method === 'GET') {
      // Kullanım süreleri — gerçek DataApi sözleşmesiyle birebir (BÜYÜK HARF kategori, saniye)
      const days = Number(u.searchParams.get('days') ?? 30)
      if (!Number.isInteger(days) || days < 1 || days > 366) {
        throw new HttpError(400, rawUrl, 'days 1..366 aralığında olmalı', { error: 'days 1..366 aralığında olmalı' })
      }
      return demoUsageSummary(days)
    }
    if ((m = /^\/api\/certificates\/([^/]+)$/.exec(path)) && method === 'GET') {
      // Sertifika sorgula — gerçek DataApi sözleşmesiyle birebir (büyük harf kod, 404 = bulunamadı)
      const code = decodeURIComponent(m[1]).trim().toUpperCase()
      if (!code) throw new HttpError(400, rawUrl, 'Sertifika kodu boş olamaz', { error: 'Sertifika kodu boş olamaz' })
      const cert = demoCertificate(code)
      if (!cert) {
        const error = `'${code}' kodlu sertifika bulunamadı`
        throw new HttpError(404, rawUrl, error, { error })
      }
      // Bulut v2 — sertifika kaynağı (bulut aktive ise buluttan sorgulanmış sayılır)
      return { ...cert, source: demoCloudActivated() ? 'cloud' : 'local' }
    }
    if (path === '/api/customer-change/request' && method === 'POST') {
      return demoCustomerChangeRequest(rawUrl, b)
    }
    if (path === '/api/customer-change/confirm' && method === 'POST') {
      return demoCustomerChangeConfirm(rawUrl, b)
    }
    if (path === '/api/customer-change/history' && method === 'GET') {
      const limit = Math.min(Math.max(Number(u.searchParams.get('limit') ?? 50) || 50, 1), 500)
      return DEMO_CUSTOMER_CHANGE_LOGS.slice(0, limit)
    }
    if (path === '/api/machine-identity') {
      // Müşteri değişikliği (OTP) demoda da kimliği günceller → aynı nesne döner
      return { ...demoIdentity }
    }
    if (path.startsWith('/api/maintenance')) {
      demoMaintenanceLockEnabled = this.machineSettings.maintenanceLockEnabled === true
      const res = demoMaintenance(rawUrl, path, method, u, b)
      // UYARI KAYITLARI (2026-11-19) — bakım tamamlandı → o periyodun uyarı bölümü kapanır (demoAlertAcks.ts)
      if (path === '/api/maintenance/mark-completed' && method === 'POST') demoResolveMaintenanceAlerts(u.searchParams.get('period'))
      return res
    }
    // UYARI KAYITLARI (2026-11-19) — demoAlertAcks.ts
    if (path === '/api/alert-acks' || path.startsWith('/api/alert-acks/')) return demoAlertAcks(rawUrl, path, method, u, b)
    // Rol sistemi — giriş / kullanıcı yönetimi (demoAuth.ts; operator|admin|super, şifre 1234)
    if (path.startsWith('/api/auth/') || path === '/api/users' || path.startsWith('/api/users/')) {
      return demoAuth(rawUrl, path, method, b)
    }
    if (/^\/api\/service\/(tickets|requests|reports)$/.test(path) && method === 'GET') return []
    // EXCEL 28 — usta öğrenme programı / makro (demoMacros.ts)
    if (path === '/api/macros' || path.startsWith('/api/macros/')) return demoMacros(rawUrl, path, method, b)
    if (path === '/api/saved-bends' || path.startsWith('/api/saved-bends/')) return demoSavedBends(rawUrl, path, method, b, this.machineSettings as Record<string, unknown>)
    if (path === '/api/profile-bend-settings') return demoProfileBend(method, b) // 2026-12-01
    if (path === '/api/material-bend-settings') return demoMaterialBend(method, b) // 2026-12-02
    // Bulut bağlantısı (BULUT_API.md §4) — demoCloud.ts
    if (path.startsWith('/api/cloud/')) return demoCloud(rawUrl, path, method, b)
    // BASINÇ DÜŞÜŞ TESTİ (Admin Ayarları > TEST) — demoPressureTest.ts
    if (path === '/api/pressure-drop-test/status') return this.pressureTest.status(Number(u.searchParams.get('samples') ?? 60))
    if (path === '/api/pressure-drop-test/stop' && method === 'POST') {
      const stopped = this.pressureTest.stop()
      return { success: stopped, errorMessage: stopped ? null : 'Basınç düşüş testi çalışmıyor', status: this.pressureTest.status() }
    }
    if (path === '/api/pressure-drop-test/logs' && method === 'GET') return this.pressureTest.logs()
    if (path.startsWith('/api/pressure-drop-test/logs/') && method === 'GET') {
      return this.pressureTest.log(decodeURIComponent(path.slice('/api/pressure-drop-test/logs/'.length)), (st, msg, body) => {
        throw new HttpError(st, rawUrl, msg, body)
      })
    }
    // SENSÖR DENEMESİ (2026-11-29) — demo: boşta 1000, kısa vuruş piki, sonra sabit değer (simdeki temas modeli gibi)
    if (path === '/api/sensor-test/stop' && method === 'POST') {
      const was = this.sensorTestAbort !== null
      this.sensorTestAbort?.()
      return { success: was }
    }
    if (path === '/api/sensor-test' && method === 'POST') {
      const side = (b as { side?: string } | null)?.side
      if (side !== 'Left' && side !== 'Right') throw new HttpError(400, rawUrl, 'side', { success: false, error: "Taraf 'Left' veya 'Right' olmalı" })
      if (this.sensorTestAbort) throw new HttpError(409, rawUrl, 'busy', { success: false, error: 'Sensör denemesi zaten çalışıyor' })
      let aborted = false
      this.sensorTestAbort = () => { aborted = true }
      try {
        // 2026-11-30 — gerçek ölçüm gibi ayarlardan: temastan sonra şok beklemesi, sonra N okuma ± tolerans
        const ms0 = this.machineSettings as Record<string, unknown>
        const count = Math.max(2, Number(ms0.measureStableSampleCount ?? 10))
        const tol = Math.max(0, Number(ms0.measureStableTolerancePulses ?? 4))
        const settle = Math.max(0, Number(ms0.measureSettleMs ?? 1000))
        const samples: { ms: number; raw: number }[] = []
        const stable = 5800 + Math.round(Math.random() * 300)
        const contactAt = 14 + Math.round(Math.random() * 6)
        let settleEnd = -1
        let from = -1
        const buf: number[] = []
        for (let i = 0; i < 400; i++) {
          if (aborted) return { success: false, error: 'Ölçüm iptal edildi', side, diagnostics: null }
          const sinceContact = (i - contactAt) * 62
          // temasta pik, sonra ~1 sn sönen titreşim (± 40 pulse → ± 2)
          const ring = sinceContact < 0 ? 0 : Math.round(40 * Math.exp(-sinceContact / 300) * Math.sin(i * 1.7))
          const raw = i < contactAt ? 1000 + Math.round(Math.random() * 2) : i === contactAt ? 7000 : stable + ring + Math.round(Math.random() * 4) - 2
          samples.push({ ms: i * 62, raw })
          await new Promise((r) => setTimeout(r, 62))
          if (i < contactAt || sinceContact < settle) continue
          if (settleEnd < 0) settleEnd = i
          buf.push(raw)
          if (buf.length > count) buf.shift()
          if (buf.length === count && Math.max(...buf) - Math.min(...buf) <= 2 * tol) { from = i - count + 1; break }
        }
        await new Promise((r) => setTimeout(r, 1500)) // geri çekme (demo kısaltılmış)
        if (from < 0) return { success: false, error: 'Ölçüm sabitlenmedi', side, diagnostics: null }
        const avgRaw = samples.slice(from).reduce((a, s) => a + s.raw, 0) / count
        const H = (avgRaw - 1000) * 0.0012
        // 2026-12-10 — L sensör başına (SAĞ = slpisLRightMm, yoksa SOL)
        const L = (side === 'Right' ? Number(ms0.slpisLRightMm) : NaN) || Number(ms0.slpisLMm ?? 70) || 70
        const rawR = (L * L + H * H) / (2 * H)
        // 2026-12-01 — gerçek ölçüm gibi rulman düzeltmesi (ayar açıkken R − rulman çapı / 2)
        const rollerR = ms0.measureSubtractRollerRadiusEnabled === false ? 0 : (Number(ms0.slpisRulmanCapMm ?? 35) || 0) / 2
        const R = rawR - rollerR
        return {
          success: true, error: null, side, sensorValueMm: H, sensorRawValue: Math.round(avgRaw), radiusMm: R, diameterMm: 2 * R, halfWidthMm: L,
          rawRadiusMm: rawR, rollerRadiusMm: rollerR,
          measurementDurationMs: samples[samples.length - 1].ms, totalDurationMs: samples[samples.length - 1].ms + 1500,
          pneumaticExtendWaitMs: 5000, pneumaticRetractWaitMs: 5000, sampleDurationMs: 5000,
          diagnostics: {
            mode: 'STABLE', outcome: `SABİTLENDİ, H ${H.toFixed(4)} mm`, baselineRaw: 1000, contactMinPulses: 100, tolerancePulses: tol,
            stableSampleCount: count, maxDurationMs: 10000 + settle, settleMs: settle, settleEndIndex: settle > 0 ? settleEnd : -1, contactIndex: contactAt, stableFrom: from, stableTo: samples.length - 1,
            peakDeviationPulses: 6000, samples,
          },
        }
      } finally {
        this.sensorTestAbort = null
      }
    }
    if (path === '/api/pressure-drop-test/start' && method === 'POST') {
      const status = this.pressureTest.start(b, (st, msg, body) => {
        throw new HttpError(st, rawUrl, msg, body)
      })
      return { success: true, errorMessage: null, status }
    }

    log.warn('DEMO: karşılanmayan istek', { method, path })
    throw new HttpError(404, rawUrl, 'Demo modunda desteklenmiyor')
  }

  // ── STANDART SÜRÜM (2026-11-17): elle düzeltme pasosu — docs/STANDART_SURUM.md §3.2 ──
  // Geri esneme düzeltmesinin TEK iterasyonunun hareketi, ölçüm YOK: üst top boşluk → parçanın olduğu taraftaki
  // top yeni hedefe → swap + bölünmüş rotasyon karşıya. Bitince job.calculatedPistonPositionMm = yeni hedef.

  private handleManualCorrect(jobId: number, sub: string, method: string, rawUrl: string, b: Record<string, unknown>): unknown {
    const fail = (status: number, error: string): never => {
      throw new HttpError(status, rawUrl, error, { error })
    }
    const job = this.jobs.get(jobId)
    if (sub === '/status') {
      return (
        this.manualCorrect.get(jobId) ?? {
          state: 'Idle', message: null, pushDepthMm: null, previousPushDepthMm: null, startedAt: null, finishedAt: null,
        }
      )
    }
    if (sub === '/stop') {
      if (this.manualCorrectRunning === jobId) this.stopMotion()
      return { success: true }
    }
    if (method !== 'POST') fail(404, 'Demo modunda desteklenmiyor')
    if (!job) fail(404, `İş #${jobId} bulunamadı`)
    const pushDepthMm = Number(b.pushDepthMm)
    if (!Number.isFinite(pushDepthMm) || pushDepthMm <= 0) fail(400, "pushDepthMm 0'dan büyük olmalı")
    if (job!.status !== 4) fail(400, 'Elle düzeltme sadece tamamlanmış işte yapılabilir')
    if (this.manualCorrectRunning != null) fail(409, 'Elle düzeltme zaten sürüyor')
    if (this.unloadRunning) fail(409, 'Tahliye sürüyor — elle düzeltme yapılamaz')
    if (this.activeJobId != null && this.jobs.get(this.activeJobId)?.status === 3) fail(409, 'Çalışan bir büküm var')
    if (this.state.hydraulicMotorState !== 2) fail(409, 'Hidrolik motor çalışmıyor')
    const prev = Number(job!.calculatedPistonPositionMm) || 0
    if (!(pushDepthMm > prev + 0.05))
      fail(400, 'YENİ HEDEF MEVCUT HEDEFTEN BÜYÜK OLMALI — PARÇA FAZLA BÜKÜLDÜYSE YENİ PARÇAYLA BÜKÜN')
    const speedPct = Math.min(100, Math.max(1, Number(b.speedPercent) || 100))
    void this.runManualCorrect(job!, prev, pushDepthMm, speedPct)
    return { started: true }
  }

  private async runManualCorrect(job: DemoJob, prev: number, pushDepthMm: number, speedPct: number): Promise<void> {
    const token = ++this.runToken
    const rec: Record<string, unknown> = {
      state: 'Running', message: 'Elle düzeltme başlıyor...', pushDepthMm, previousPushDepthMm: prev,
      startedAt: new Date().toISOString(), finishedAt: null,
    }
    this.manualCorrect.set(job.id, rec)
    this.manualCorrectRunning = job.id
    const st = this.currentStage()
    const map = this.circleDisplay.get(job.id) ?? {
      pushMax: prev || pushDepthMm, rest: Math.max(st.left, st.right),
      far: Math.max(300, Math.round(job.partLengthMm - 2 * (job.safetyMarginMm || 50))),
      shortDelta: this.swapShortDelta(st.xa1, job.profileA, job.partLengthMm),
    }
    const disp = this.displayMapper(map.pushMax, map.rest)
    const f2 = (v: number) => v.toFixed(2).replace('.', ',')
    try {
      const partOnRight = this.state.rotation.positionMm > map.far / 2
      const act: PistonKey = partOnRight ? 'rightPiston' : 'leftPiston'
      const pas: PistonKey = partOnRight ? 'leftPiston' : 'rightPiston'
      const target = partOnRight ? 0 : map.far
      const pos = Math.min(400, disp(pushDepthMm))
      // 1) üst top boşluk alma
      rec.message = 'Üst top boşluk alıyor'
      this.pressureHold = null
      await this.movePistons({ upperPiston: this.state.upperPiston.positionMm + SLACK_UPPER_MM }, token, 30)
      // 2) parça tarafındaki top yeni hedefe (pasif güvenli geride)
      rec.message = `Düzeltme bükümü (${partOnRight ? 'SAĞ' : 'SOL'} top ${f2(pushDepthMm)} mm)`
      await this.movePistons({ [pas]: SAFE_BACKWARD_MM }, token, 100)
      await this.movePistons({ [act]: pos }, token, speedPct)
      // 3) swap + bölünmüş rotasyon karşıya (kısa rot → büken top geri → diğer top aynı konuma → uzun rot)
      rec.message = 'Parça karşı tarafa geçiriliyor'
      const cur = this.state.rotation.positionMm
      const dir = target > cur ? 1 : -1
      let mid = cur + dir * map.shortDelta
      if ((dir > 0 && mid > target) || (dir < 0 && mid < target)) mid = target
      if (Math.abs(mid - cur) > 0.5) await this.rotateTo(mid, token, 100)
      await this.movePistons({ [act]: SAFE_BACKWARD_MM }, token, 100)
      await this.movePistons({ [pas]: pos }, token, 100)
      if (Math.abs(mid - target) > 0.5) await this.rotateTo(target, token, 100)
      job.calculatedPistonPositionMm = pushDepthMm
      this.addJobLog(job.id, 'General', `ELLE DÜZELTME ${f2(prev)}→${f2(pushDepthMm)} mm`, [prev, pushDepthMm], 'fromMm|toMm')
      rec.state = 'Completed'
      rec.message = `Elle düzeltme tamamlandı (${f2(prev)} → ${f2(pushDepthMm)} mm)`
    } catch (err) {
      if (err instanceof Cancelled) {
        rec.state = 'Cancelled'
        rec.message = 'Elle düzeltme durduruldu'
        this.addJobLog(job.id, 'General', 'Elle düzeltme durduruldu', null, null, true)
      } else {
        rec.state = 'Failed'
        rec.message = (err as Error).message || 'Elle düzeltme başarısız'
        this.addJobLog(job.id, 'General', `Elle düzeltme başarısız: ${String(rec.message)}`, null, null, true)
      }
    } finally {
      rec.finishedAt = new Date().toISOString()
      if (this.manualCorrectRunning === job.id) this.manualCorrectRunning = null
    }
  }

  /** Durdurma: mevcut hızdan rampa ile duracağı nokta */
  private glideStop(): number {
    const v = this.rotationVel
    return this.state.rotation.positionMm + (Math.sign(v) * v * v) / (2 * ROTATION_ACCEL)
  }

  /** Hareketi kes: bekleyen pipeline/tahliye adımları Cancelled ile düşer, toplar yerinde durur */
  private stopMotion(): void {
    this.runToken++
    for (const k of Object.keys(this.targets) as PistonKey[]) this.targets[k] = this.state[k].positionMm
    this.rotationTarget = this.glideStop()
    for (const side of ['left', 'right'] as const) {
      this.manualPneuDir[side] = 0
      ;(side === 'left' ? this.state.leftPneumatic : this.state.rightPneumatic).activeDirection = 0
    }
  }

  private abort(): void {
    this.stopMotion()
    if (this.activeJobId != null) {
      const id = this.activeJobId
      this.setProgress(id, this.progress?.completedPasos ?? 0, this.progress?.totalPasos ?? 0, 'İptal edildi')
    }
  }
}

// ─────────────────────────────────────────────────────────────
// Makine kimliği + müşteri değişikliği (OTP) demo verisi
// POST /api/customer-change/request · /confirm · GET /history — gerçek DataApi sözleşmesiyle birebir
// (aynı durum kodları ve hata gövdeleri: 400/404/409/410/429, { error, remainingAttempts? }).
// ─────────────────────────────────────────────────────────────

// ---------- Bakım durumu (DataApi /api/maintenance sözleşmesi) ----------
// Demoda bakım uyarısı görünsün diye haftalık bakım 9 gün gecikmiş başlar (2. hafta → sarı uyarı).
// CORVENTA_DEMO_MAINT_LOCK=1 → haftalık bakım 23 gün gecikmiş + bakım kilidi ayarı açık (EXCEL 34 kilit ekranı).
const DEMO_MAINT_LOCK = process.env.CORVENTA_DEMO_MAINT_LOCK === '1'
// mark-completed / mode / PUT gerçek DataApi gibi state'i değiştirir (süreç boyunca bellekte).
const DEMO_DAY_MS = 86_400_000
const demoMaintenanceState = (() => {
  const now = Date.now()
  const iso = (ms: number) => new Date(ms).toISOString()
  return {
    id: 1,
    lastDailyAt: iso(now - 2 * 3600_000) as string | null,
    lastWeeklyAt: iso(now - (7 + (DEMO_MAINT_LOCK ? 23 : 9)) * DEMO_DAY_MS - 3600_000) as string | null,
    lastMonthlyAt: iso(now - 10 * DEMO_DAY_MS) as string | null,
    last6MonthlyAt: iso(now - 60 * DEMO_DAY_MS) as string | null,
    last12MonthlyAt: iso(now - 120 * DEMO_DAY_MS) as string | null,
    isInMaintenanceMode: false,
    createdAt: iso(now - 365 * DEMO_DAY_MS),
    updatedAt: iso(now),
  }
})()

const DEMO_MAINTENANCE_FIELDS: Record<string, 'lastDailyAt' | 'lastWeeklyAt' | 'lastMonthlyAt' | 'last6MonthlyAt' | 'last12MonthlyAt'> = {
  daily: 'lastDailyAt',
  weekly: 'lastWeeklyAt',
  monthly: 'lastMonthlyAt',
  'six-monthly': 'last6MonthlyAt',
  'twelve-monthly': 'last12MonthlyAt',
}

// Bakım modu kuralları (DataApi MaintenanceModeService ile aynı sözleşme): min süre / hatırlatma / otomatik kapanma.
// DEMO: değerler bilerek KISA — sunumda "X DK SONRA" düğmesi, DEVAM EDİYOR MUSUNUZ? hatırlatması ve
// otomatik kapanma birkaç dakikada görülebilsin (gerçek varsayılanlar: 10/30/60/120/240 dk, hatırlatma 180 dk,
// otomatik kapanma 15 dk). Admin Ayarları'ndan kayıtta backend aralıkları geçerli (hatırlatma ≥ 15 dk).
const demoMaintenanceRules: { periodKey: string; minDurationMinutes: number }[] = [
  { periodKey: 'daily', minDurationMinutes: 1 },
  { periodKey: 'weekly', minDurationMinutes: 2 },
  { periodKey: 'monthly', minDurationMinutes: 3 },
  { periodKey: 'six-monthly', minDurationMinutes: 5 },
  { periodKey: 'twelve-monthly', minDurationMinutes: 10 },
]
const demoMaintenanceTiming = { reminderAfterMinutes: 3, autoCloseAfterMinutes: 2 }
const demoMaintenanceMode = {
  startedAt: null as number | null,
  reminderDueAt: null as number | null,
  lastAutoClosedAt: null as string | null,
}

function demoMaintenanceSetMode(on: boolean): void {
  const st = demoMaintenanceState
  const now = Date.now()
  if (on && !st.isInMaintenanceMode) {
    st.isInMaintenanceMode = true
    demoMaintenanceMode.startedAt = now
    demoMaintenanceMode.reminderDueAt = now + demoMaintenanceTiming.reminderAfterMinutes * 60_000
  } else if (!on && st.isInMaintenanceMode) {
    st.isInMaintenanceMode = false
    demoMaintenanceMode.startedAt = null
    demoMaintenanceMode.reminderDueAt = null
  }
  st.updatedAt = new Date(now).toISOString()
}

/** Süre dolmuşsa otomatik kapat (backend lazy kontrolü gibi) */
function demoMaintenanceEnforce(): void {
  const m = demoMaintenanceMode
  if (!demoMaintenanceState.isInMaintenanceMode || m.reminderDueAt == null) return
  if (Date.now() >= m.reminderDueAt + demoMaintenanceTiming.autoCloseAfterMinutes * 60_000) {
    demoMaintenanceSetMode(false)
    m.lastAutoClosedAt = new Date().toISOString()
  }
}

// ---------- BAKIM KİLİDİ (EXCEL 34) — backend MaintenanceLockRules ile aynı formül ----------
// sonraki = son + aralık gün; gecikme = floor((now − sonraki) / gün) (now > sonraki ise); ≥ 21 → kilit.
const DEMO_MAINT_LOCK_DAYS = 21
const DEMO_MAINT_PERIODS: { key: string; label: string; days: number }[] = [
  { key: 'daily', label: 'Günlük', days: 1 },
  { key: 'weekly', label: 'Haftalık', days: 7 },
  { key: 'monthly', label: 'Aylık', days: 30 },
  { key: 'six-monthly', label: '6 Aylık', days: 180 },
  { key: 'twelve-monthly', label: '12 Aylık', days: 365 },
]
/** Ayar (MachineSettings.maintenanceLockEnabled) — DemoMachine her istekte günceller */
let demoMaintenanceLockEnabled = DEMO_MAINT_LOCK

function demoMaintenanceLock(): Record<string, unknown> {
  const now = Date.now()
  const locked: { periodKey: string; label: string; overdueDays: number }[] = []
  for (const p of DEMO_MAINT_PERIODS) {
    const last = demoMaintenanceState[DEMO_MAINTENANCE_FIELDS[p.key]]
    if (!last) continue
    const nextAt = new Date(last).getTime() + p.days * DEMO_DAY_MS
    if (now <= nextAt) continue
    const overdueDays = Math.max(0, Math.floor((now - nextAt) / DEMO_DAY_MS))
    if (overdueDays >= DEMO_MAINT_LOCK_DAYS) locked.push({ periodKey: p.key, label: p.label, overdueDays })
  }
  const active = demoMaintenanceLockEnabled && locked.length > 0
  return {
    lockEnabled: demoMaintenanceLockEnabled,
    lockActive: active,
    lockReason: active ? locked.map((l) => `${l.label} bakım vadesinin üzerinden ${l.overdueDays} gün geçti`).join('; ') : null,
    lockMessage: active ? `BAKIM KİLİDİ: ${locked.map((l) => l.label).join(', ')} bakımı yapılmadan büküm başlatılamaz` : null,
    lockAfterOverdueDays: DEMO_MAINT_LOCK_DAYS,
    lockedPeriods: locked,
  }
}

function demoMaintenanceView(): Record<string, unknown> {
  const m = demoMaintenanceMode
  const now = Date.now()
  const open = demoMaintenanceState.isInMaintenanceMode && m.startedAt != null && m.reminderDueAt != null
  const iso = (ms: number | null) => (ms == null ? null : new Date(ms).toISOString())
  return {
    ...demoMaintenanceState,
    modeStartedAt: open ? iso(m.startedAt) : null,
    elapsedMinutes: open ? Math.max(0, Math.floor((now - m.startedAt!) / 60_000)) : null,
    reminderDueAt: open ? iso(m.reminderDueAt) : null,
    reminderActive: open ? now >= m.reminderDueAt! : false,
    autoCloseAt: open ? iso(m.reminderDueAt! + demoMaintenanceTiming.autoCloseAfterMinutes * 60_000) : null,
    lastAutoClosedAt: m.lastAutoClosedAt,
    reminderAfterMinutes: demoMaintenanceTiming.reminderAfterMinutes,
    autoCloseAfterMinutes: demoMaintenanceTiming.autoCloseAfterMinutes,
    rules: demoMaintenanceRules.map((r) => ({ ...r })),
    ...demoMaintenanceLock(),
  }
}

function demoMaintenanceRulesView(): Record<string, unknown> {
  return { rules: demoMaintenanceRules.map((r) => ({ ...r })), ...demoMaintenanceTiming }
}

function demoMaintenance(rawUrl: string, path: string, method: string, u: URL, b: Record<string, unknown>): unknown {
  const st = demoMaintenanceState
  const now = new Date().toISOString()
  demoMaintenanceEnforce()
  if (path === '/api/maintenance' && method === 'GET') return demoMaintenanceView()
  if (path === '/api/maintenance/lock' && method === 'GET') {
    const { lockAfterOverdueDays: _days, ...lock } = demoMaintenanceLock()
    return lock
  }
  if (path === '/api/maintenance' && method === 'PUT') {
    // Elle düzeltme (min süre kuralını atlar) — gerçek DataApi gibi SUPERADMIN'e kilitli (401/403)
    demoRequireRole(rawUrl, 'SUPERADMIN')
    for (const f of Object.values(DEMO_MAINTENANCE_FIELDS)) {
      const v = b[f]
      st[f] = typeof v === 'string' && v ? v : null
    }
    demoMaintenanceSetMode(b.isInMaintenanceMode === true)
    st.updatedAt = now
    return demoMaintenanceView()
  }
  if (path === '/api/maintenance/mark-completed' && method === 'POST') {
    const period = (u.searchParams.get('period') ?? '').trim().toLowerCase()
    if (!period) demoFail(400, rawUrl, 'period query param zorunlu')
    const field = DEMO_MAINTENANCE_FIELDS[period]
    if (!field) {
      demoFail(400, rawUrl, `Geçersiz periyot '${period}'. Beklenen: daily|weekly|monthly|six-monthly|twelve-monthly`)
    }
    const startedAt = demoMaintenanceMode.startedAt
    if (!st.isInMaintenanceMode || startedAt == null) {
      demoFail(409, rawUrl, 'Bakım tamamlandı demek için önce bakım modunu açın')
    }
    const minMinutes = demoMaintenanceRules.find((r) => r.periodKey === period)?.minDurationMinutes ?? 0
    const elapsedMin = (Date.now() - startedAt) / 60_000
    if (elapsedMin < minMinutes) {
      const remaining = Math.ceil(minMinutes - elapsedMin)
      demoFail(409, rawUrl, `Minimum bakım süresi dolmadı — ${remaining} dk kaldı`, { remainingMinutes: remaining })
    }
    st[field] = now
    st.updatedAt = now
    return demoMaintenanceView()
  }
  if (path === '/api/maintenance/mode' && method === 'POST') {
    demoMaintenanceSetMode(u.searchParams.get('on') === 'true')
    return demoMaintenanceView()
  }
  if (path === '/api/maintenance/continue' && method === 'POST') {
    if (!st.isInMaintenanceMode) demoFail(409, rawUrl, 'Bakım modu açık değil')
    demoMaintenanceMode.reminderDueAt = Date.now() + demoMaintenanceTiming.reminderAfterMinutes * 60_000
    st.updatedAt = now
    return demoMaintenanceView()
  }
  if (path === '/api/maintenance/rules' && method === 'GET') return demoMaintenanceRulesView()
  if (path === '/api/maintenance/rules' && method === 'PUT') {
    // ADMIN+ — Bearer başlığı interceptor'a gelmiyor; demoAuth main'deki oturum token'ından doğrular (401/403)
    demoRequireRole(rawUrl, 'ADMIN')
    const rules = Array.isArray(b.rules) ? (b.rules as Record<string, unknown>[]) : []
    const updates: { periodKey: string; minDurationMinutes: number }[] = []
    for (const r of rules) {
      const key = String(r.periodKey ?? '').trim().toLowerCase()
      if (!demoMaintenanceRules.some((x) => x.periodKey === key)) {
        demoFail(400, rawUrl, `Geçersiz periodKey '${String(r.periodKey)}'. Beklenen: daily|weekly|monthly|six-monthly|twelve-monthly`)
      }
      const min = Number(r.minDurationMinutes)
      if (!Number.isInteger(min) || min < 1 || min > 1440) {
        demoFail(400, rawUrl, `${key} minimum süresi 1..1440 dk olmalı (gelen ${String(r.minDurationMinutes)})`)
      }
      updates.push({ periodKey: key, minDurationMinutes: min })
    }
    const rem = b.reminderAfterMinutes
    if (rem != null && (!Number.isInteger(rem) || (rem as number) < 15 || (rem as number) > 1440)) {
      demoFail(400, rawUrl, `reminderAfterMinutes 15..1440 olmalı (gelen ${String(rem)})`)
    }
    const ac = b.autoCloseAfterMinutes
    if (ac != null && (!Number.isInteger(ac) || (ac as number) < 1 || (ac as number) > 120)) {
      demoFail(400, rawUrl, `autoCloseAfterMinutes 1..120 olmalı (gelen ${String(ac)})`)
    }
    for (const up of updates) {
      const r = demoMaintenanceRules.find((x) => x.periodKey === up.periodKey)
      if (r) r.minDurationMinutes = up.minDurationMinutes
    }
    if (rem != null) demoMaintenanceTiming.reminderAfterMinutes = rem as number
    if (ac != null) demoMaintenanceTiming.autoCloseAfterMinutes = ac as number
    return demoMaintenanceRulesView()
  }
  return demoFail(404, rawUrl, 'Demo modunda desteklenmiyor')
}

const demoIdentity = {
  id: 1, serialNo: 'CRV-DEMO-001', customerName: 'Corventa',
  warrantyStartDate: '2026-01-01T00:00:00Z', warrantyEndDate: '2028-01-01T00:00:00Z', ownershipType: 'SATIS',
  customerCompany: null as string | null, customerTaxNo: null as string | null, customerPhone: null as string | null,
  customerEmail: null as string | null, customerAddress: null as string | null,
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
}

/** DEMO OTP — demo modunda e-posta gönderilmez, kod HER ZAMAN 123456'dır (yalnızca bu dosyada). */
const DEMO_OTP = '123456'
const DEMO_OTP_VALID_MS = 10 * 60_000
const DEMO_OTP_MAX_ATTEMPTS = 5
const DEMO_OTP_SENT_TO = 'de***@corventa.com'

const REASON_TO_OWNERSHIP: Record<string, string> = { SALE: 'SATIS', TRADE: 'TAKAS', GRANT: 'HIBE' }

type DemoChangeRequest = {
  requestId: string; reason: string; expiresAt: number; attempts: number
  status: 'Pending' | 'Confirmed' | 'Superseded'
  fields: {
    newCustomerName: string; newCustomerCompany: string | null; newCustomerTaxNo: string | null
    newCustomerPhone: string | null; newCustomerEmail: string | null; newCustomerAddress: string | null; note: string | null
  }
}

const demoChangeRequests = new Map<string, DemoChangeRequest>()
const DEMO_CUSTOMER_CHANGE_LOGS: Record<string, unknown>[] = []

/** ISO zaman → ms; "Z"/ofset eksikse UTC kabul edilir (DataApi SQLite tarihleri eksiz gelir) */
function utcMs(v: unknown): number {
  const s = String(v ?? '')
  return Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + 'Z') || 0
}

function demoFail(status: number, rawUrl: string, error: string, extra: Record<string, unknown> = {}): never {
  throw new HttpError(status, rawUrl, error, { error, ...extra })
}

/** Boş/whitespace → null, aksi halde trim (backend gibi) */
/** Backend CustomerChangeController.LooksLikeEmail ile aynı kural (UI CustomerChangePage.isValidEmail de aynı) */
function demoLooksLikeEmail(s: string): boolean {
  const at = s.indexOf('@')
  return at > 0 && at === s.lastIndexOf('@') && s.indexOf('.', at) > at + 1 && !s.endsWith('.') && !s.includes(' ')
}

function demoOpt(v: unknown): string | null {
  const s = typeof v === 'string' ? v.trim() : ''
  return s ? s : null
}

function demoCustomerChangeRequest(rawUrl: string, b: Record<string, unknown>): unknown {
  const reason = String(b.reason ?? '').trim().toUpperCase()
  if (!REASON_TO_OWNERSHIP[reason]) demoFail(400, rawUrl, "reason 'SALE', 'TRADE' veya 'GRANT' olmalı (satış/takas/hibe)")
  const fields = {
    newCustomerName: demoOpt(b.newCustomerName) ?? '',
    newCustomerCompany: demoOpt(b.newCustomerCompany),
    newCustomerTaxNo: demoOpt(b.newCustomerTaxNo),
    newCustomerPhone: demoOpt(b.newCustomerPhone),
    newCustomerEmail: demoOpt(b.newCustomerEmail),
    newCustomerAddress: demoOpt(b.newCustomerAddress),
    note: demoOpt(b.note),
  }
  if (!fields.newCustomerName) demoFail(400, rawUrl, 'Yeni müşteri adı boş olamaz')
  const limits: [keyof typeof fields, number][] = [
    ['newCustomerName', 200], ['newCustomerCompany', 200], ['newCustomerTaxNo', 50], ['newCustomerPhone', 50],
    ['newCustomerEmail', 200], ['newCustomerAddress', 500], ['note', 1000],
  ]
  for (const [k, max] of limits) {
    if ((fields[k]?.length ?? 0) > max) demoFail(400, rawUrl, `${k} en fazla ${max} karakter olabilir`)
  }
  if (fields.newCustomerEmail && !demoLooksLikeEmail(fields.newCustomerEmail)) {
    demoFail(400, rawUrl, 'Yeni müşteri e-posta adresi geçersiz')
  }
  // Yeni talep → bekleyen eski talepler geçersiz (backend gibi)
  for (const r of demoChangeRequests.values()) if (r.status === 'Pending') r.status = 'Superseded'
  const requestId = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
  const expiresAt = Date.now() + DEMO_OTP_VALID_MS
  demoChangeRequests.set(requestId, { requestId, reason, expiresAt, attempts: 0, status: 'Pending', fields })
  log.info(`DEMO: müşteri değişikliği talebi — OTP ${DEMO_OTP}`, { requestId, reason })
  return { requestId, expiresAt: new Date(expiresAt).toISOString(), sentTo: DEMO_OTP_SENT_TO }
}

function demoCustomerChangeConfirm(rawUrl: string, b: Record<string, unknown>): unknown {
  const requestId = String(b.requestId ?? '').trim()
  const otp = String(b.otp ?? '').trim()
  if (!requestId || !otp) demoFail(400, rawUrl, 'requestId ve otp zorunlu')
  const r = demoChangeRequests.get(requestId)
  if (!r) return demoFail(404, rawUrl, 'Talep bulunamadı')
  if (r.status === 'Confirmed') demoFail(409, rawUrl, 'Bu talep zaten onaylandı')
  if (r.status === 'Superseded') demoFail(410, rawUrl, 'Bu talep geçersiz — daha yeni bir talep açıldı')
  if (Date.now() > r.expiresAt) demoFail(410, rawUrl, 'OTP süresi doldu — yeni talep açın')
  if (r.attempts >= DEMO_OTP_MAX_ATTEMPTS) demoFail(429, rawUrl, 'Deneme hakkı bitti — yeni talep açın', { remainingAttempts: 0 })
  if (otp !== DEMO_OTP) {
    r.attempts++
    const remaining = Math.max(0, DEMO_OTP_MAX_ATTEMPTS - r.attempts)
    if (remaining === 0) demoFail(429, rawUrl, 'OTP hatalı — deneme hakkı bitti, yeni talep açın', { remainingAttempts: 0 })
    demoFail(400, rawUrl, 'OTP hatalı', { remainingAttempts: remaining })
  }

  const now = new Date().toISOString()
  const newOwnership = REASON_TO_OWNERSHIP[r.reason]
  const change = {
    id: DEMO_CUSTOMER_CHANGE_LOGS.length + 1,
    requestId: r.requestId,
    reason: r.reason,
    oldCustomerName: demoIdentity.customerName,
    oldCustomerCompany: demoIdentity.customerCompany,
    oldCustomerTaxNo: demoIdentity.customerTaxNo,
    oldCustomerPhone: demoIdentity.customerPhone,
    oldCustomerEmail: demoIdentity.customerEmail,
    oldCustomerAddress: demoIdentity.customerAddress,
    oldOwnershipType: demoIdentity.ownershipType,
    ...r.fields,
    newOwnershipType: newOwnership,
    otpSentTo: DEMO_OTP_SENT_TO,
    changedAt: now,
  }
  Object.assign(demoIdentity, {
    customerName: r.fields.newCustomerName,
    customerCompany: r.fields.newCustomerCompany,
    customerTaxNo: r.fields.newCustomerTaxNo,
    customerPhone: r.fields.newCustomerPhone,
    customerEmail: r.fields.newCustomerEmail,
    customerAddress: r.fields.newCustomerAddress,
    ownershipType: newOwnership,
    updatedAt: now,
  })
  r.status = 'Confirmed'
  DEMO_CUSTOMER_CHANGE_LOGS.unshift(change)
  return { machineIdentity: { ...demoIdentity }, change }
}

// ─────────────────────────────────────────────────────────────
// Sertifika demo verisi (GET /api/certificates/{code})
// ─────────────────────────────────────────────────────────────

type DemoCertificate = {
  id: number; code: string; ownerName: string; ownerCompany: string | null; courseName: string
  certifiedBy: string; issuedAt: string; validUntil: string | null; createdAt: string
}

const DEMO_CERTIFICATES: readonly DemoCertificate[] = [
  { id: 1, code: 'CRV-2026-001', ownerName: 'Ahmet Yılmaz', ownerCompany: 'Demo Metal A.Ş.', courseName: 'Temel Operatör Eğitimi', certifiedBy: 'Corventa Teknik Eğitim', issuedAt: '2026-02-15T00:00:00Z', validUntil: '2028-02-15T00:00:00Z', createdAt: '2026-02-15T09:00:00Z' },
  { id: 2, code: 'CRV-2025-042', ownerName: 'Mehmet Demir', ownerCompany: null, courseName: 'İleri Seviye Bakım Eğitimi', certifiedBy: 'Corventa Teknik Eğitim', issuedAt: '2025-06-10T00:00:00Z', validUntil: null, createdAt: '2025-06-10T09:00:00Z' },
  { id: 4, code: 'CRV-2026-017', ownerName: 'Ayşe Kaya', ownerCompany: 'Kaya Profil Ltd.', courseName: 'Kalıp Kodu ve Lisans Eğitimi', certifiedBy: 'Corventa Teknik Eğitim', issuedAt: '2026-09-05T00:00:00Z', validUntil: '2028-09-05T00:00:00Z', createdAt: '2026-09-05T09:00:00Z' },
  { id: 5, code: 'CRV-2026-022', ownerName: 'Serkan Öztürk', ownerCompany: 'KELESTEK', courseName: 'Yetkili Servis Eğitimi', certifiedBy: 'Corventa Teknik Eğitim', issuedAt: '2026-10-12T00:00:00Z', validUntil: '2027-10-12T00:00:00Z', createdAt: '2026-10-12T09:00:00Z' },
  { id: 3, code: 'CRV-2024-018', ownerName: 'Osman Şahin', ownerCompany: 'Demo Metal A.Ş.', courseName: 'Temel Operatör Eğitimi', certifiedBy: 'Corventa Teknik Eğitim', issuedAt: '2024-03-20T00:00:00Z', validUntil: '2026-03-20T00:00:00Z', createdAt: '2024-03-20T09:00:00Z' },
]

/** Kod ile demo sertifika — isExpired backend gibi istek anında hesaplanır (validUntil null = süresiz) */
function demoCertificate(code: string): (DemoCertificate & { isExpired: boolean }) | null {
  const c = DEMO_CERTIFICATES.find((x) => x.code === code)
  if (!c) return null
  return { ...c, isExpired: c.validUntil != null && new Date(c.validUntil).getTime() < Date.now() }
}

// ─────────────────────────────────────────────────────────────
// Kullanım süreleri demo verisi (GET /api/usage-time/summary)
// ─────────────────────────────────────────────────────────────

type DemoUsageMap = { PRESSURE: number; STANDBY: number; ERROR: number; MAINTENANCE: number; SERVICE: number }

/** Yerel tarih "yyyy-MM-dd" (backend'in gün anahtarı gibi) */
function localDateKey(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Tarihten sabit sözde rastgele [0,1) — demo her açılışta aynı geçmişi gösterir */
function dayRand(key: string, salt: number): number {
  let h = 2166136261 ^ salt
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return ((h >>> 0) % 10_000) / 10_000
}

/** Bir günün sahte kullanımı (saniye). Pazar kapalı; bugün günün geçen kısmına göre ölçeklenir. */
function demoUsageDay(d: Date, fraction = 1): DemoUsageMap {
  const key = localDateKey(d)
  if (d.getDay() === 0) return { PRESSURE: 0, STANDBY: 0, ERROR: 0, MAINTENANCE: 0, SERVICE: 0 }
  const r = (salt: number): number => dayRand(key, salt)
  const scale = (sec: number): number => Math.round(sec * fraction)
  return {
    PRESSURE: scale(3 * 3600 + r(1) * 2.5 * 3600),
    STANDBY: scale(1.5 * 3600 + r(2) * 1.5 * 3600),
    ERROR: scale(r(3) < 0.35 ? 120 + r(4) * 1500 : 0),
    MAINTENANCE: scale(d.getDay() === 1 ? 1200 + r(5) * 1800 : 0),
    SERVICE: scale(r(6) < 0.06 ? 3600 + r(7) * 5400 : 0),
  }
}

function demoUsageSummary(days: number): unknown {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  // Bugün: 08:00-18:00 vardiyasının geçen kısmı kadar
  const hour = now.getHours() + now.getMinutes() / 60
  const todayFraction = Math.min(1, Math.max(0, (hour - 8) / 10))
  const daily: ({ date: string } & DemoUsageMap)[] = []
  const rangeTotals: DemoUsageMap = { PRESSURE: 0, STANDBY: 0, ERROR: 0, MAINTENANCE: 0, SERVICE: 0 }
  let todayMap: DemoUsageMap = { PRESSURE: 0, STANDBY: 0, ERROR: 0, MAINTENANCE: 0, SERVICE: 0 }
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
    const m = demoUsageDay(d, i === 0 ? todayFraction : 1)
    daily.push({ date: localDateKey(d), ...m })
    for (const k of Object.keys(rangeTotals) as (keyof DemoUsageMap)[]) rangeTotals[k] += m[k]
    if (i === 0) todayMap = m
  }
  // Tüm zamanlar = aralık + kurulumdan beri sabit geçmiş (≈1 yıl)
  const base: DemoUsageMap = { PRESSURE: 1_150 * 3600, STANDBY: 640 * 3600, ERROR: 31 * 3600, MAINTENANCE: 48 * 3600, SERVICE: 19 * 3600 }
  const totals = { ...rangeTotals }
  for (const k of Object.keys(totals) as (keyof DemoUsageMap)[]) totals[k] += base[k]
  return {
    days,
    from: daily[0].date,
    to: daily[daily.length - 1].date,
    totals,
    rangeTotals,
    today: { ...todayMap },
    daily,
  }
}

export const demoMachine = new DemoMachine()
