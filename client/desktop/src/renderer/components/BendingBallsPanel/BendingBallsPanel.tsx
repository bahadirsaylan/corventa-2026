// Makine paneli — iki varyant (2026-10-02):
//   variant="control" (orta alan, her zaman): başlık (BASINÇ / AI / TOLERANS + İPTAL),
//      Serpantin yan dayama onayı ve manuel tuş takımı (ManualControlPad).
//   variant="monitor" (üst alan, sadece otomatik büküm aktifken): 4 vals topu pozisyonu
//      + rotasyon + paso ilerlemesi. Salt-okunur — büküm sırasında manuel jog kilitli.
// Backend SignalR /machineHub'tan gelen MachineState'i selector ile dinler.

import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { BendingMethod, type BendingJob, type BendingMeasurementInfo, type BendingProgress } from '@shared/types'

import ProfileArcStage from './ProfileArcStage'
import { arcBendingOrder } from '@/components/BottomStatsPanel/ArcBendingStrip'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import ManualControlPad from '@/components/ManualControlPad/ManualControlPad'
import MacroRecordBar from '@/pages/MacroPages/MacroRecordBar'
import { useBendingProgress, usePiston } from '@/hooks/useMachineState'
import { useMachineStateStore } from '@/stores/machineStateStore'
import { useMacroRecorderStore } from '@/stores/macroRecorderStore'
import { useBendingJobStore } from '@/store/bendingJobStore'
import { AXIS_LABELS } from '@/services/macroAxes'
import { useBendingActive, useBendingActivityStore } from '@/stores/bendingActivityStore'
import {
  PRODUCTION_TOLERANCE_LEVELS,
  PRODUCTION_TOL_EVENT,
  formatProductionTolerance,
  isValidProductionTolerance,
  readApplyProductionTolerance,
  readProductionToleranceLevel,
  readProductionToleranceValues,
  saveProductionToleranceLevel,
  saveProductionToleranceValues,
  type ProductionToleranceLevel,
} from '@/services/operatorPrefs'
import NumpadModal from '@/components/NumpadModal/NumpadModal'
import { t as tr, translateProgress, useLang, useT, type LangCode } from '@/i18n'
import { Icon, IconLabel } from '@/components/Icon'
import styles from './BendingBallsPanel.module.css'
import artificialIntelligenceIcon from '@/assets/images/artificial.png'
import { IS_STANDARD, FEATURES } from '@shared/edition'

interface Props {
  variant: 'control' | 'monitor' | 'macro'
}

export default function BendingBallsPanel({ variant }: Props) {
  if (variant === 'macro') return <MacroMonitorPanel />
  return variant === 'control' ? <ControlPanel /> : <MonitorPanel />
}

// ─────────────────────────────────────────────────────────────
// Orta alan — başlık + tuş takımı
// ─────────────────────────────────────────────────────────────

function ControlPanel() {
  // Sadece kullanılan alanlar (primitive) dinlenir — BendingProgress büküm sırasında her 100 ms yeni
  // nesne geldiği için tüm nesneye abone olmak paneli (ve ManualControlPad'i) 10 Hz yeniden çizdiriyordu.
  const progressJobId = useMachineStateStore((s) => s.bendingProgress?.jobId ?? null)
  const awaitingSideSupport = useMachineStateStore((s) => s.bendingProgress?.awaitingSideSupportConfirmation === true)
  const bendingActive = useBendingActive()
  // 2026-11-02 — BASINÇ = S2 (sağ + sol vals topları)
  const s2Pressure = useMachineStateStore((s) => s.state.sensors.s2PressureBar)
  const t = useT()
  // 2026-11-17 (QA): başlıktaki mod göstergesi bulunulan ekrana göre — manuel / makro ekranlarında
  // ve usta kaydı sürerken MANUEL MOD (el ikonu), Yarı Oto akışında (Manuel > Yarı Oto, /bending/* ekranları) YARI OTOMATİK MOD
  // (usta ikonu); diğer her yerde eski gösterim (AI: YAPAY ZEKA MODU, Standart: OTOMATİK MOD).
  const { pathname } = useLocation()
  const bendingMode = useBendingJobStore((s) => s.params.bendingMode)
  const macroRecording = useMacroRecorderStore((s) => s.recording)
  const headerMode: 'manual' | 'semi' | 'auto' = macroRecording || /^\/bending\/(manual|macros)/.test(pathname)
    ? 'manual'
    : !IS_STANDARD && bendingMode === 'semi' && pathname.startsWith('/bending/')
      ? 'semi'
      : 'auto'

  // ── İptal butonu state'i ────────────────────────
  // Önce emergency-stop (makineyi durdurur), sonra job iptali (/bending-job/{id}/cancel → Cancelled).
  // İptal çağrısı başarısızsa job state temizlenmeyebilir; operatöre net uyarı verilir.
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelInfo, setCancelInfo] = useState<string | null>(null)

  // ── Üretim toleransı seçimi (başlıktaki TOLERANS'a dokununca) ──
  // 2026-11-16: seçim SEVİYE (hassas / standart), değer ayardan; menüden DEĞİŞTİR ile değer düzenlenir.
  // Operatör Ayarları'ndaki değişiklik PRODUCTION_TOL_EVENT ile buraya yansır.
  const [tolLevel, setTolLevel] = useState<ProductionToleranceLevel>(readProductionToleranceLevel)
  const [tolValues, setTolValues] = useState(readProductionToleranceValues)
  const [tolApplied, setTolApplied] = useState(readApplyProductionTolerance)
  const [tolMenuOpen, setTolMenuOpen] = useState(false)
  const [tolEditing, setTolEditing] = useState<ProductionToleranceLevel | null>(null)
  const [tolError, setTolError] = useState<string | null>(null)
  useEffect(() => {
    const sync = () => {
      setTolLevel(readProductionToleranceLevel())
      setTolValues(readProductionToleranceValues())
      setTolApplied(readApplyProductionTolerance())
    }
    window.addEventListener(PRODUCTION_TOL_EVENT, sync)
    return () => window.removeEventListener(PRODUCTION_TOL_EVENT, sync)
  }, [])
  function chooseTolerance(level: ProductionToleranceLevel) {
    setTolLevel(level)
    saveProductionToleranceLevel(level)
    setTolError(null)
    setTolMenuOpen(false)
  }
  function commitToleranceValue(level: ProductionToleranceLevel, raw: string) {
    const def = PRODUCTION_TOLERANCE_LEVELS.find((o) => o.level === level)!
    const n = Number(raw)
    if (raw.trim() === '' || !isValidProductionTolerance(level, n)) {
      setTolError(t('{label}: ±{min} – ±{max} mm ARASINDA OLMALI', { label: t(def.label), min: def.min, max: def.max }))
      return
    }
    setTolError(null)
    saveProductionToleranceValues({ [level]: n })
    setTolValues(readProductionToleranceValues())
  }

  useEffect(() => {
    if (!cancelInfo) return
    const timer = setTimeout(() => setCancelInfo(null), 8000)
    return () => clearTimeout(timer)
  }, [cancelInfo])

  async function confirmCancel() {
    setShowCancelModal(false)
    try {
      // EXCEL 24 — jobId acil stop'la birlikte gider: backend iptali makineyi durdurmadan ÖNCE işaretler,
      // pipeline'ın acil stop'la ürettiği sonuç Failed değil Cancelled yazılır (yarış yok).
      const jobId = useBendingActivityStore.getState().runningJobId ?? progressJobId
      await window.corventa.machine.emergencyStop(jobId)
      // Job kaydını da kapat: backend /bending-job/{id}/cancel → iş Cancelled (zaten Cancelled ise 200)
      // (pipeline durur, bekleyen segment/onay iptal). Başarısızsa eski uyarı gösterilir.
      let jobCancelled = false
      if (jobId != null) {
        try {
          await window.corventa.bending.cancelJob(jobId)
          jobCancelled = true
        } catch {
          // Job zaten bitmiş / Running değil (400) veya backend'e ulaşılamadı
        }
      }
      setCancelInfo(
        jobCancelled
          ? t('BÜKÜM İPTAL EDİLDİ.')
          : t('BÜKÜM İPTAL TALEBİ GÖNDERİLDİ. İŞİN DURUMUNU BÜKÜM GEÇMİŞİNDEN KONTROL EDİN.'), // 2026-11-17 (QA): teknik terim yok
      )
    } catch (e) {
      setCancelInfo(t('İPTAL ÇAĞRISI BAŞARISIZ: {err}', { err: e instanceof Error ? e.message : String(e) }))
    }
  }

  // ── Serpantin yan dayama onayı ──────────────────
  // Pipeline ilk 3/4 rotasyondan sonra durur, operatör yan dayama ayarını yapıp onaylar.
  const [confirming, setConfirming] = useState(false)
  async function handleConfirmSideSupport() {
    if (progressJobId == null || confirming) return
    setConfirming(true)
    try {
      await window.corventa.bending.confirmSideSupport(progressJobId)
    } catch (e) {
      setCancelInfo(t('ONAY BAŞARISIZ: {err}', { err: e instanceof Error ? e.message : String(e) }))
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className={styles.panel}>
      {/* ── Header row ─────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.headerLabel}>{t('BASINÇ')}</span>
          <span className={styles.headerValue}>{s2Pressure}</span>
          <span className={styles.headerUnit}>BAR</span>
          {/* 2026-11-19 (kullanıcı): İPTAL sağda tolerans düğmesiyle birlikte orta mod göstergesini (YAPAY ZEKA MODU
              logosu + yazısı) sıkıştırıyordu → sol tarafa, basıncın yanına taşındı */}
          {bendingActive && (
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={() => setShowCancelModal(true)}
              aria-label={t('Bukumu iptal et')}
            >
              <IconLabel icon="stop">{t('İPTAL')}</IconLabel>
            </button>
          )}
        </div>

        <div className={styles.headerCenter}>
          {/* STANDART SÜRÜM (2026-11-17): AI görseli / 'YAPAY ZEKA MODU' yerine nötr ikon + 'OTOMATİK MOD' */}
          {headerMode === 'manual' ? (
            <Icon name="hand" size={64} strokeWidth={1.75} className={styles.aiIcon} />
          ) : headerMode === 'semi' ? (
            <Icon name="technician" size={64} strokeWidth={1.75} className={styles.aiIcon} />
          ) : IS_STANDARD ? (
            <Icon name="autoBend" size={64} strokeWidth={1.75} className={styles.aiIcon} />
          ) : (
            <img
              src={artificialIntelligenceIcon}
              alt="Artificial Intelligence"
              className={styles.aiIcon}
              width={80}
              height={80}
            />
          )}
          <span className={styles.aiLabel}>
            {headerMode === 'manual'
              ? t('MANUEL MOD')
              : headerMode === 'semi'
                ? t('YARI OTOMATİK MOD')
                : IS_STANDARD
                  ? t('OTOMATİK MOD')
                  : t('YAPAY ZEKA MODU')}
          </span>
        </div>

        <div className={styles.headerRight}>
          {/* 2026-11-17: Standart sürümde geri esneme ölçümü yok → üretim toleransı seçimi gösterilmez */}
          {FEATURES.springbackMeasure && (
          <button
            type="button"
            className={styles.tolBtn}
            onClick={() => setTolMenuOpen((o) => !o)}
            aria-expanded={tolMenuOpen}
          >
            <span className={styles.headerLabel}>{t('TOLERANS')}</span>
            <span className={styles.headerValue}>±{tolValues[tolLevel]}</span>
            <span className={styles.headerUnit}>mm</span>
            {/* 2026-11-16: TOLERANSI BÜKÜME UYGULA kapalıyken seçim sadece gösterim — küçük soluk not */}
            {!tolApplied && <span className={styles.tolHint}>{t('GÖSTERİM')}</span>}
            <span className={styles.tolCaret}><Icon name="chevronDown" size="md" /></span>
          </button>
          )}
        </div>
      </div>

      {tolMenuOpen && (
        <>
          <div
            className={styles.tolBackdrop}
            onClick={() => {
              setTolMenuOpen(false)
              setTolError(null)
            }}
          />
          <div className={styles.tolMenu} role="menu">
            {PRODUCTION_TOLERANCE_LEVELS.map((o) => (
              <div key={o.level} className={styles.tolOptionRow}>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={tolLevel === o.level}
                  className={styles.tolOption}
                  data-selected={tolLevel === o.level || undefined}
                  onClick={() => chooseTolerance(o.level)}
                >
                  <span className={styles.tolOptionValue}>{formatProductionTolerance(tolValues[o.level])}</span>
                  <span className={styles.tolOptionLabel}>{t(o.label)}</span>
                  {tolLevel === o.level && <span className={styles.tolCheck}><Icon name="check" size="lg" /></span>}
                </button>
                <button
                  type="button"
                  className={styles.tolEditBtn}
                  onClick={() => {
                    setTolError(null)
                    setTolEditing(o.level)
                  }}
                >
                  {t('DEĞİŞTİR')}
                </button>
              </div>
            ))}
            {tolError && <div className={styles.tolError}>{tolError}</div>}
          </div>
        </>
      )}

      {tolEditing && (
        <NumpadModal
          fieldLabel={(() => {
            const d = PRODUCTION_TOLERANCE_LEVELS.find((o) => o.level === tolEditing)!
            return `${t(d.label)} ±mm (${d.min}–${d.max})`
          })()}
          initialValue={String(tolValues[tolEditing])}
          onConfirm={(raw) => commitToleranceValue(tolEditing, raw)}
          onClose={() => setTolEditing(null)}
        />
      )}

      {cancelInfo && <div className={styles.cancelInfoBar}>{cancelInfo}</div>}

      {awaitingSideSupport && (
        <div className={styles.confirmBar}>
          <span className={styles.confirmText}>{t('YAN DAYAMA HAZIR MI?')}</span>
          <button
            type="button"
            className={styles.confirmBtn}
            onClick={handleConfirmSideSupport}
            disabled={confirming}
          >
            {confirming ? '...' : <IconLabel icon="play">{t('DEVAM')}</IconLabel>}
          </button>
        </div>
      )}

      {showCancelModal && (
        <ConfirmModal
          message={
            <>
              {t('BÜKÜM İPTAL EDİLECEK — TÜM HAREKET ANINDA DURDURULACAK')}
              <br />
              <span style={{ fontSize: 14, fontWeight: 500 }}>
                {/* 2026-11-17 (QA): operatöre teknik terim ("job state Failed") gösterilmez */}
                {t('(Hidrolik motor ve valfler kapatılacak, iş İPTAL EDİLDİ olarak kaydedilecek)')}
              </span>
            </>
          }
          variant="danger"
          confirmLabel={t('İPTAL ET')}
          cancelLabel={t('VAZGEÇ')}
          onCancel={() => setShowCancelModal(false)}
          onConfirm={confirmCancel}
        />
      )}

      {/* ── Manuel tuş takımı ──────────────────────── */}
      <div className={styles.padArea}>
        {/* Usta öğrenme kaydı — sadece kayıt açıkken (Manuel Büküm > YENİ KAYIT) görünür */}
        <MacroRecordBar hideWhenIdle />
        <ManualControlPad />
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Üst alan (büküm sırasında) — top pozisyonları + ilerleme

/**
 * 2026-11-02 — SADECE GÖSTERİM. Çok açılı (Arc) bükümde parça sıfırlamada rotasyon encoder'ı İLK DÜZLÜĞÜN
 * SONUNDA (1. radyüs başı) sıfırlanır (ZeroPartArcHandler: zeroAdditionalForward = 1. düzlük − güvenlik payı).
 * Ör. 1. düzlük 500, parça 3000 → parça sonunda encoder 2500. Ters sıralı işte ilk düzlük = parça sonundaki kalan. Gösterilen = encoder + yön × max(1. düzlük,
 * güvenlik payı) → parçanın başından gerçek yol (3000). Hareket / manuel ekran / makro ham encoder'ı kullanır.
 */
function arcRotationDisplayOffset(job: BendingJob | null): number {
  if (!job || job.method !== BendingMethod.Arc || !job.segments?.length) return 0
  // 2026-12-02 (kullanıcı: "sıfırlamadan sonra rotasyon 100 gözüküyor"): TERS sıralı işte backend ilk olarak parçanın
  // SONUNDAKİ düzlüğü (kalan) büker — DB'deki 1. segmentin düzlüğü değil. Büküm sırasındaki ilk düzlük kullanılır
  // (ArcBendingStrip ile aynı dönüşüm = backend BuildReversedSegments). Düz sırada değer eskisiyle aynı.
  const firstStraight = arcBendingOrder(job).segments[0]?.L ?? 0
  const offset = Math.max(firstStraight, job.safetyMarginMm ?? 0)
  // Sol sensörde parça ilerlerken encoder artar, sağda azalır (backend rotForward)
  return (job.activeSensorSide === 'Right' ? -1 : 1) * offset
}
// ─────────────────────────────────────────────────────────────

function MonitorPanel() {
  const top = usePiston('upperPiston')
  const bottom = usePiston('lowerPiston')
  const left = usePiston('leftPiston')
  const right = usePiston('rightPiston')
  const rotationMm = useMachineStateStore((s) => s.state.rotation.positionMm)
  // 2026-11-19: rotasyon dönerken tüm toplar yeşil (ProfileArcStage rotating)
  const rotating = useMachineStateStore((s) => s.state.rotation.activeDirection !== 0)
  const t = useT()
  const lang = useLang()
  const runningJobId = useBendingActivityStore((s) => s.runningJobId)
  const rawProgress = useBendingProgress()
  // Store'da önceki işin son ilerlemesi kalmış olabilir — sadece çalışan job'unkini göster.
  const progress = rawProgress && rawProgress.jobId === runningJobId ? rawProgress : null

  const runningJob = useBendingActivityStore((s) => s.runningJob)
  const pasoView = describePaso(progress, lang)
  // Çok açılıda encoder ilk düzlüğün sonunda sıfırlanır → gösterimde parçanın baştan gerçek yolu
  const rotationShown = rotationMm + arcRotationDisplayOffset(runningJob)
  const radiusLabel = formatRadiusLabel(runningJob, progress)

  return (
    <div className={`${styles.panel} ${styles.monitor}`}>
      {/* ── 4 vals topu (salt-okunur) ──────────────── */}
      <div className={styles.monitorGrid}>
        <ProfileArcStage top={top} bottom={bottom} left={left} right={right} radiusLabel={radiusLabel} rotating={rotating} />
      </div>

      {/* 2026-12-01 (kullanıcı) — son geri esneme ölçümü (sağ üst köşe) */}
      {progress?.lastMeasurement && <LastMeasurementBadge m={progress.lastMeasurement} />}

      {/* ── İlerleme footer ────────────────────────── */}
      <div className={styles.statsBar}>
        <div className={styles.statsCol}>
          <p className={styles.finishLabel}>{t('ROTASYON')}</p>
          <p className={styles.posCurrent}>{rotationShown.toFixed(1)}</p>
          <p className={styles.posSmall}>mm</p>
        </div>

        <div className={`${styles.statsCol} ${styles.statsColCenter}`}>
          {pasoView ? (
            <>
              <p className={styles.finishLabel}>{pasoView.running ? t('BÜKÜLEN PASO') : t('PASO')}</p>
              <p className={styles.posCurrent}>{pasoView.current}</p>
              <p className={styles.posSmall}>{t('TAMAMLANAN: {n}', { n: pasoView.completed })}</p>
            </>
          ) : (
            <p className={styles.posSmall}>{progress
                ? progress.message != null ? translateProgress(progress.message, lang) : t('HAZIRLANIYOR…')
                : t('BÜKÜM BAŞLATILIYOR')}</p>
          )}
        </div>

        <div className={styles.statsCol}>
          {progress ? (
            <>
              <p className={styles.finishLabel}>
                {t('PASO')}{' '}
                <span className={styles.finishValue}>
                  {progress.completedPasos} / {progress.totalPasos}
                </span>{' '}
                <span className={styles.finishPercent}>
                  (%{progress.percentComplete.toFixed(0)})
                </span>
              </p>
              <div className={styles.progressBarOuter}>
                <div
                  className={styles.progressBarFill}
                  style={{
                    width: `${Math.max(0, Math.min(100, progress.percentComplete))}%`,
                  }}
                />
              </div>
              <p className={styles.statusText}>{pasoView?.status ?? translateProgress(progress.message, lang)}</p>
            </>
          ) : (
            <p className={styles.statusText}>{t('HAZIRLANIYOR…')}</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Üst alan (usta öğrenme / makro KAYDI sırasında) — 2026-11-16
// Bükümdeki gibi 4 vals topu; usta hangi topu tuşla oynatıyorsa (kayıtta açık eksen) veya hareket eden
// top YEŞİL. Altta rotasyon, kayıt adım sayısı ve o an oynatılan eksen. Salt-okunur gösterim —
// hareket orta alandaki tuş takımıyla yapılır, kayıt mantığına dokunmaz.
// ─────────────────────────────────────────────────────────────

const BALL_BY_AXIS = { Upper: 'top', Lower: 'bottom', Left: 'left', Right: 'right' } as const

function MacroMonitorPanel() {
  const top = usePiston('upperPiston')
  const bottom = usePiston('lowerPiston')
  const left = usePiston('leftPiston')
  const right = usePiston('rightPiston')
  const rotationMm = useMachineStateStore((s) => s.state.rotation.positionMm)
  const rotationMoving = useMachineStateStore((s) => s.state.rotation.activeDirection !== 0)
  const currentAxis = useMacroRecorderStore((s) => s.current?.axis ?? null)
  const stepCount = useMacroRecorderStore((s) => s.steps.length + (s.current ? 1 : 0))
  const t = useT()

  const ball = currentAxis != null && currentAxis in BALL_BY_AXIS
    ? BALL_BY_AXIS[currentAxis as keyof typeof BALL_BY_AXIS]
    : null
  const highlight = ball ? { [ball]: true } : undefined
  const rotationActive = rotationMoving || currentAxis === 'Rotation'

  return (
    <div className={`${styles.panel} ${styles.monitor}`}>
      <div className={styles.monitorGrid}>
        <ProfileArcStage
          top={top}
          bottom={bottom}
          left={left}
          right={right}
          radiusLabel={t('USTA KAYDI')}
          mode="manual"
          highlight={highlight}
          rotating={rotationMoving}
        />
      </div>

      <div className={styles.statsBar}>
        <div className={styles.statsCol}>
          <p className={styles.finishLabel}>{t('ROTASYON')}</p>
          <p className={`${styles.posCurrent} ${rotationActive ? styles.axisWorking : ''}`}>{rotationMm.toFixed(1)}</p>
          <p className={styles.posSmall}>mm</p>
        </div>
        <div className={`${styles.statsCol} ${styles.statsColCenter}`}>
          <p className={styles.finishLabel}>{t('USTA KAYDI')}</p>
          <p className={styles.posCurrent}>{stepCount}</p>
          <p className={styles.posSmall}>{t('ADIM')}</p>
        </div>
        <div className={styles.statsCol}>
          <p className={styles.finishLabel}>{t('HAREKET EDEN')}</p>
          <p className={`${styles.macroAxis} ${currentAxis ? styles.axisWorking : ''}`}>
            {currentAxis ? t(AXIS_LABELS[currentAxis]) : '—'}
          </p>
        </div>
      </div>
    </div>
  )
}

// 2026-12-01 (kullanıcı): geri esneme ölçümünden sonra ölçülen çap üst ekranın sağ üst köşesinde.
// Yeşil = tolerans içinde, turuncu = tolerans dışı (düzeltme yapılacak), kırmızı = ölçüm hatalı; çok açılıda tolerans kararı
// segmentin kendi kuralı olduğu için renk nötr.
function LastMeasurementBadge({ m }: { m: BendingMeasurementInfo }) {
  const t = useT()
  const side = m.side === 'Right' ? t('SAĞ') : m.side === 'Left' ? t('SOL') : null
  const kind = !m.success ? 'err' : m.withinTolerance === true ? 'ok' : m.withinTolerance === false ? 'warn' : 'info'
  const diff = m.differenceMm
  const num = (v: number, d = 1) => v.toFixed(d)
  return (
    <div className={styles.measBadge} data-kind={kind}>
      <span className={styles.measTitle}>
        {t('SON ÖLÇÜM')}
        {side ? ` · ${side}` : ''}
        {m.segmentOrder != null ? ` · ${t('SEG {n}', { n: m.segmentOrder })}` : ''}
        {` · ${t('{n}. ÖLÇÜM', { n: m.iteration })}`}
      </span>
      {m.success && m.diameterMm != null ? (
        <span className={styles.measValue}>Ø {num(m.diameterMm)}</span>
      ) : (
        <span className={styles.measValue}>{t('ÖLÇÜM HATALI')}</span>
      )}
      <span className={styles.measSub}>
        {t('HEDEF')} Ø {num(m.targetDiameterMm, 0)}
        {m.success && diff != null ? ` · ${t('FARK')} ${diff > 0 ? '+' : ''}${num(diff)}` : ''}
      </span>
      {m.note && <span className={styles.measSub}>{t(m.note)}</span>}
      {m.faultySides && m.faultySides.length > 0 && (
        <span className={styles.measFaulty}>
          {m.faultySides.map((s) => (s === 'Right' ? t('SAĞ') : t('SOL'))).join(' + ')} {t('SENSÖR HATALI')}
        </span>
      )}
      <span className={styles.measState}>
        {kind === 'ok'
          ? t('TOLERANS İÇİNDE')
          : kind === 'warn'
            ? diff != null && diff < 0
              ? t('FAZLA BÜKÜLMÜŞ')
              : t('DÜZELTME YAPILACAK')
            : kind === 'err'
              ? t('TEKRAR ÖLÇÜLECEK')
              : ''}
      </span>
    </div>
  )
}

// Band üstündeki yarıçap etiketi.
// Büküm sırasında backend piston konumundan canlı R gönderir (currentRadiusMm) — varsa o gösterilir.
// Yoksa (düzlük, temas öncesi, ölçüm/düzeltme) statik: Arc'ta o anki segmentin R'si, diğerlerinde hedef Ø / 2.
// EXCEL 32: canlı R yoksa (piston henüz durmadı), backend o an bükülen pasonun GERÇEK aktif piston
// hedefinden (stage-aware, canlı R ile aynı ters hesap) beklenen R'yi gönderir (currentPasoExpectedRadiusMm).
// Önizleme planı paso numarasıyla EŞLENMEZ (adaptif paso 1 / temas / dinamik paso planı farklı).
// Adaptif paso 1, Arc/Serpantin veya eski backend → null → eski statik hesap.
function formatRadiusLabel(job: BendingJob | null, progress: BendingProgress | null): string {
  if (!job) return 'R —'
  const live = progress?.currentRadiusMm
  if (typeof live === 'number' && Number.isFinite(live) && live > 0) return `R ${Math.round(live)}`
  const expected = progress?.currentPasoExpectedRadiusMm
  if (job.method !== BendingMethod.Arc && typeof expected === 'number' && Number.isFinite(expected) && expected > 0) {
    return `R ${Math.round(expected)}`
  }
  let r: number | null = null
  if (job.method === BendingMethod.Arc && job.segments && job.segments.length > 0) {
    const n = job.segments.length
    const done = progress?.completedSegmentOrder ?? 0
    const cur = Math.min(Math.max(done, 0), n - 1)
    // Ters sıralı işte runtime segmentleri sondan başa büker
    const reversed = (job as { isReversedArcOrder?: boolean }).isReversedArcOrder === true
    const seg = job.segments[reversed ? n - 1 - cur : cur]
    r = seg?.radiusMm ?? null
  } else if (job.targetDiameterMm > 0) {
    r = job.targetDiameterMm / 2
  }
  if (r == null || !Number.isFinite(r) || r <= 0) return 'R —'
  return `R ${Number.isInteger(r) ? r : r.toFixed(1)}`
}

// Backend her paso BAŞLARKEN "Paso N bükülüyor", BİTİNCE "Paso N tamamlandı" yazar
// (completedPasos = biten sayısı). Ekranda o an bükülen paso gösterilir.
// Eski backend sadece "tamamlandı" yazıyordu — bu durumda da bükülen = tamamlanan + 1 kabul edilir.
interface PasoView {
  /** Şu an bükülen (ya da bitişte son) paso numarası */
  current: number
  completed: number
  running: boolean
  /** Durum satırı (ekran dilinde — ayrıştırma ham mesajla yapılır) */
  status: string | null
}

function describePaso(progress: BendingProgress | null, lang: LangCode): PasoView | null {
  if (!progress || progress.totalPasos <= 0) return null
  const completed = Math.max(0, progress.completedPasos)
  const total = progress.totalPasos
  const message = progress.message ?? ''
  const pasoBending = /^paso\s+\d+\s+bükülüyor/i.test(message)
  const pasoDone = /^(dinamik\s+)?paso\s+\d+\s+tamamland/i.test(message)
  const running = pasoBending || (completed < total && (pasoDone || completed === 0))
  const current = running ? completed + 1 : Math.max(1, completed)
  let status: string | null = progress.message != null ? translateProgress(progress.message, lang) : null
  if (pasoBending) status = tr('PASO {n} BÜKÜLÜYOR', { n: current })
  else if (running && pasoDone) status = tr('PASO {n} BÜKÜLÜYOR · PASO {done} TAMAMLANDI', { n: current, done: completed })
  return { current, completed, running, status }
}
