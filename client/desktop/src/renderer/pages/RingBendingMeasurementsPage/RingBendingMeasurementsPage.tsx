import { useEffect, useState } from 'react'
import PhysicalMeasureNotice from '@/components/PhysicalMeasureNotice/PhysicalMeasureNotice'
import { fillHiddenProfileFields, useVisibleProfileFields } from '@/constants/profileFields'
import { useNavigate } from 'react-router-dom'
import { useBendingJobStore } from '@/store/bendingJobStore'
import { useMachineStateStore } from '@/stores/machineStateStore'
import PageHeader from '@/components/PageHeader/PageHeader'
import StatusBar from '@/components/StatusBar/StatusBar'
import MaterialHardnessPicker from '@/components/MaterialHardnessPicker/MaterialHardnessPicker'
import AiRecipePreviewModal from '@/components/AiRecipePreviewModal/AiRecipePreviewModal'
import MeasurementForm, { MeasurementValues, type PlanPreview } from './MeasurementForm'
import { computeRingPlan } from '@/services/bendingPlanPreview'
import { chosenStage } from '@/services/stageChoice'
import { useStageOptions } from '@/components/StageChoice/StageChoiceField'
import CapacityCheckModal from './CapacityCheckModal'
import { checkCapacity, type CapacityCheck, type CapacityIssue } from '@/constants/capacityCatalog'
import styles from './RingBendingMeasurementsPage.module.css'
import artificialIntelligenceIcon from '@/assets/images/artificial.png'
import type { SimilarBendingJobRequest } from '@shared/types'
import { applyMeasureDefaults, loadMachineSpeedH } from '@/services/operatorPrefs'
import { cachedLowerBallDiameterMm, loadLowerBallDiameterMm, loadRollOverlap, rollOverlapMessage, type RollOverlapInfo, loadPartMinLength, partMinLengthMessage, type PartMinLengthInfo } from '@/services/machineGeometry'
import { useT } from '@/i18n'
import { useBendingModeLabel } from '@/hooks/useBendingModeLabel'
import { useMoldHint } from '@/components/MoldLockHint/useMoldHint'
import { FEATURES } from '@shared/edition'

const EMPTY: MeasurementValues = { A: '', B: '', S: '', R: '', H: '', G: '', L: '' }

function isComplete(v: MeasurementValues) {
  return Object.values(v).every((val) => val.trim() !== '')
}

function fromStore(stored: ReturnType<typeof useBendingJobStore.getState>['params']['ringBending']): MeasurementValues {
  if (!stored) return { ...EMPTY }
  return {
    A: stored.A != null ? String(stored.A) : '',
    B: stored.B != null ? String(stored.B) : '',
    S: stored.S != null ? String(stored.S) : '',
    R: stored.R != null ? String(stored.R) : '',
    H: stored.H != null ? String(stored.H) : '',
    G: stored.G != null ? String(stored.G) : '',
    L: stored.L != null ? String(stored.L) : '',
  }
}

export default function RingBendingMeasurementsPage() {
  const t = useT()
  const modeLabel = useBendingModeLabel()
  // Kalıp kodu seçiliyse alt şeritte kalıp + kilit + önerilen adım (BULUT_API_V2.md §2.4)
  const moldHint = useMoldHint()
  const navigate = useNavigate()
  const ringBending = useBendingJobStore((s) => s.params.ringBending)
  const setParams = useBendingJobStore((s) => s.setParams)
  // Elle hedef (kayıtlı büküm / BÜKÜM SONUCU) bu ölçülere aitse onun stage'i kilitli gösterilir
  const manualTarget = useBendingJobStore((s) => s.params.manualTarget)
  const profileIdForKey = useBendingJobStore((s) => s.params.profileId)
  // Profil başına A/B/S alanları — görünmeyenler her zaman "0" (constants/profileFields)
  const visibleFields = useVisibleProfileFields()
  const [values, setRawValues] = useState<MeasurementValues>(() =>
    applyMeasureDefaults(fillHiddenProfileFields(fromStore(ringBending), visibleFields)),
  )
  // 2026-11-12: H (kıvrım hızı) makine ayarındaki KIVRIM HIZI'ndan gelir — sayfa açılınca güncel değeri yaz
  useEffect(() => {
    let alive = true
    void loadMachineSpeedH().then((h) => {
      if (alive && h != null) setRawValues((v) => ({ ...v, H: String(h) }))
    })
    return () => {
      alive = false
    }
  }, [])
  const setValues = (v: MeasurementValues) => setRawValues(fillHiddenProfileFields(v, visibleFields))

  // 2026-11-20 ÜST-ALT TOP BİNDİRME — A top dış/iç çap farkından küçükse kırmızı uyarı + ONAYLA'da engel
  const [overlapInfo, setOverlapInfo] = useState<RollOverlapInfo | null>(null)
  useEffect(() => {
    let alive = true
    void loadRollOverlap().then((i) => { if (alive) setOverlapInfo(i) })
    return () => {
      alive = false
    }
  }, [])
  // 2026-11-27 (kullanıcı) EN KISA PARÇA BOYU — L < sıfırlama mesafesi + emniyet payı → kırmızı uyarı + ONAYLA'da engel
  const [partMinInfo, setPartMinInfo] = useState<PartMinLengthInfo | null>(null)
  useEffect(() => {
    let alive = true
    void loadPartMinLength().then((i) => { if (alive) setPartMinInfo(i) })
    return () => {
      alive = false
    }
  }, [])
  const overlapMsg = rollOverlapMessage(overlapInfo, parseFloat(values.A)) ?? partMinLengthMessage(partMinInfo, parseFloat(values.L))

  // AI RECIPE FAZ 4B UI (2026-09-04) — İLERİ tıklanınca AI preview modal aç
  const [aiModalRequest, setAiModalRequest] = useState<SimilarBendingJobRequest | null>(null)

  // Kapasite kataloğu kontrolü (min. çap / deformasyon / pekleşme) — İLERİ öncesi
  const profileId = useBendingJobStore((s) => s.params.profileId)
  const bendingDirection = useBendingJobStore((s) => s.params.bendingDirection)
  const [capacityCheck, setCapacityCheck] = useState<CapacityCheck | null>(null)
  // Canlı kapasite uyarısı — numpad onayında A/B/R/G değişince aynı checkCapacity çalışır (engellemez,
  // ONAYLA'daki kontrol aynen kalır). Formun altında kırmızı metin olarak gösterilir.
  const [liveCapacityIssues, setLiveCapacityIssues] = useState<CapacityIssue[]>([])
  const formIssues: CapacityIssue[] = overlapMsg
    ? [{ severity: 'block', message: overlapMsg }, ...liveCapacityIssues]
    : liveCapacityIssues

  // 2026-11-16 — çap (R) girilince HEDEF KONUM + ADIM SAYISI (G ile) önizlemesi. Sadece gösterim;
  // büküm akışı ONAYLA'da kendi hesabını yapar. A ve R şart, adım sayısı için G ve L de gerekir.
  const [plan, setPlan] = useState<PlanPreview>({ state: 'idle' })
  // 2026-11-26 — operatör STAGE seçerse hedef konum o stage'e göre yeniden hesaplanır
  const stageChoice = useBendingJobStore((s) => s.params.stageChoice)
  const hardness = useBendingJobStore((s) => s.params.materialHardness)
  useEffect(() => {
    const a = parseFloat(values.A)
    const d = parseFloat(values.R)
    if (!(a > 0) || !(d > 0)) {
      setPlan({ state: 'idle' })
      return
    }
    const g = parseFloat(values.G)
    const l = parseFloat(values.L)
    let alive = true
    setPlan((p) => ({ ...p, state: 'loading' }))
    const timer = setTimeout(() => {
      computeRingPlan({ a, diameterMm: d, stepMm: g > 0 ? g : 30, partLengthMm: l > 0 ? l : null, stageNumber: chosenStage(a), hardness })
        .then((r) => { if (alive) setPlan({ state: 'ok', targetMm: r.targetMm, totalSteps: r.totalSteps }) })
        .catch(() => { if (alive) setPlan({ state: 'error' }) })
    }, 250)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [values.A, values.R, values.G, values.L, stageChoice, hardness])

  const manualStage =
    manualTarget?.stageNumber != null && manualTarget.stageNumber > 0 && manualTarget.pushDepthMm > 0 &&
    (manualTarget.paramsKey == null ||
      manualTarget.paramsKey === [profileIdForKey, 'ring', parseFloat(values.A) || '', parseFloat(values.R) || ''].join('|'))
      ? manualTarget.stageNumber
      : null

  // 2026-11-30 (kullanıcı) — kapasite kataloğu tüm profiller + stage: boru tipi (yön ekranı), kullanılacak stage
  // (kilitli elle hedef > operatör seçimi > önerilen) ve ayar (CapacityCatalogAllProfilesEnabled, vars. AÇIK)
  const pipeType = useBendingJobStore((s) => s.params.profileSubType)
  const { selected: selectedStage } = useStageOptions(parseFloat(values.A) || 0)
  const effectiveStage = manualStage ?? selectedStage?.stageNumber ?? null
  const [capacityAllProfiles, setCapacityAllProfiles] = useState(true)
  useEffect(() => {
    let alive = true
    window.corventa.settings
      .getMachine()
      .then((m) => {
        if (alive) setCapacityAllProfiles((m as Record<string, unknown> | null)?.capacityCatalogAllProfilesEnabled !== false)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  function runCapacityCheck(v: MeasurementValues) {
    return checkCapacity({
      profileId,
      direction: bendingDirection,
      a: parseFloat(v.A),
      b: parseFloat(v.B),
      s: parseFloat(v.S),
      pipeType,
      diameterMm: parseFloat(v.R),
      stepMm: parseFloat(v.G),
      stageNumber: effectiveStage,
      allProfiles: capacityAllProfiles,
    })
  }

  // Canlı kapasite uyarısı — ölçüler, stage veya ayar değişince (A/B/S/R/G hepsi girilmişse)
  useEffect(() => {
    const keys = ['A', 'B', 'S', 'R', 'G'] as const
    const allPresent = keys.every((k) => values[k].trim() !== '' && Number.isFinite(parseFloat(values[k])))
    setLiveCapacityIssues(allPresent ? runCapacityCheck(values).issues : [])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.A, values.B, values.S, values.R, values.G, effectiveStage, capacityAllProfiles, profileId, bendingDirection, pipeType])

  function handleFormChange(v: MeasurementValues) {
    setValues(v)
  }

  function handleReset() {
    setValues(applyMeasureDefaults({ ...EMPTY }))
    setParams({ ringBending: null })
    setLiveCapacityIssues([])
  }

  function persistAndNavigate() {
    setParams({
      ringBending: {
        A: parseFloat(values.A),
        B: parseFloat(values.B),
        S: parseFloat(values.S),
        R: parseFloat(values.R),
        H: parseFloat(values.H),
        G: parseFloat(values.G),
        L: parseFloat(values.L),
      },
    })
    navigate('/bending/ai/roll-arrangement') // önce vals topu dizilimi onayı
  }

  const bendingMode = useBendingJobStore((s) => s.params.bendingMode)

  function handleConfirm() {
    if (overlapMsg) return // bindirme: uyarı formda gösteriliyor
    const check = runCapacityCheck(values)
    if (check.issues.length > 0) {
      setCapacityCheck(check)
      return
    }
    proceed()
  }

  function proceed() {
    // Yari oto mod'da AI recipe uygulanmiyor (skipAutoCorrect=true → AutoCorrect
    // adimi atlanir, recipe fetch bloku da orada). Preview modal bilgi amaciyla
    // acilirdi ama gereksiz — direkt PartLoading'e gec.
    // STANDART SÜRÜM (2026-11-17): AI reçete özelliği yoksa modal hiç açılmaz (yarı oto gibi)
    if (bendingMode === 'semi' || !FEATURES.aiRecipe) {
      persistAndNavigate()
      return
    }

    // AI mod: parametreler tamsa AI eşleşme modalını aç.
    // Yağ sıcaklığı sadece burada lazım — abone olmadan anlık okunur (form 10 Hz yeniden çizilmesin)
    const oilTempC = useMachineStateStore.getState().state.sensors.oilTempC
    const base: Omit<SimilarBendingJobRequest, 'ballDiameterMm'> = {
      targetDiameterMm: parseFloat(values.R),
      partLengthMm: parseFloat(values.L),
      stepDistanceMm: parseFloat(values.G),
      profileA: parseFloat(values.A),
      profileB: parseFloat(values.B),
      profileS: parseFloat(values.S),
      oilTempC: oilTempC > 0 ? oilTempC : undefined,
    }
    // Eşleşme, işin kaydedileceği çapla (makine ayarındaki ALT TOP ÇAPI) aranır — sabit 220 değil.
    // Ayar okunamazsa AI önizleme atlanır (büküm akışı da ayarı ister, orada hata gösterilir).
    void loadLowerBallDiameterMm()
      .catch(() => cachedLowerBallDiameterMm())
      .then((d) => {
        if (d == null) {
          persistAndNavigate()
          return
        }
        setAiModalRequest({ ...base, ballDiameterMm: d })
      })
  }

  return (
    <div className={styles.page}>

      {/* ── Header ──────────────────────────────── */}
      <PageHeader
        icon={artificialIntelligenceIcon}
        iconAlt="Artificial Intelligence"
        label={modeLabel}
      />
      {/* 2026-12-02 (kullanıcı) — fiziksel ölçü uyarısı */}
      <PhysicalMeasureNotice />

      {/* ── Title ───────────────────────────────── */}
      <h2 className={styles.title}>{t('KIVRIM ÖLÇÜLERİNİ GİRİNİZ')}</h2>

      {/* ── Content ─────────────────────────────── */}
      <div className={styles.content}>
        <MeasurementForm
          values={values}
          onChange={handleFormChange}
          onReset={handleReset}
          onConfirm={handleConfirm}
          confirmDisabled={!isComplete(values)}
          capacityIssues={formIssues}
          plan={plan}
          lockedStage={manualStage}
        />
      </div>

      {/* ── Bottom status bar ───────────────────── */}
      <StatusBar
        backTo="/bending/ai/method"
        center={<MaterialHardnessPicker />}
        confirmDisabled={!isComplete(values)}
        onConfirm={handleConfirm}
        hint={FEATURES.moldLicense ? moldHint : undefined}
      />

      {capacityCheck && (
        <CapacityCheckModal
          check={capacityCheck}
          onFix={() => setCapacityCheck(null)}
          onProceed={() => {
            setCapacityCheck(null)
            proceed()
          }}
        />
      )}

      {/* AI RECIPE FAZ 4B UI — parametre onayı sonrası eşleşme preview modali */}
      {aiModalRequest && (
        <AiRecipePreviewModal
          request={aiModalRequest}
          onProceed={() => {
            setAiModalRequest(null)
            persistAndNavigate()
          }}
          onClose={() => setAiModalRequest(null)}
        />
      )}

    </div>
  )
}
