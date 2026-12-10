import { useEffect, useState } from 'react'
import PhysicalMeasureNotice from '@/components/PhysicalMeasureNotice/PhysicalMeasureNotice'
import { chosenStage } from '@/services/stageChoice'
import { fillHiddenProfileFields, useVisibleProfileFields } from '@/constants/profileFields'
import { useNavigate } from 'react-router-dom'
import { useBendingJobStore, type ArcSegmentParams } from '@/store/bendingJobStore'
import PageHeader from '@/components/PageHeader/PageHeader'
import StatusBar from '@/components/StatusBar/StatusBar'
import MaterialHardnessPicker from '@/components/MaterialHardnessPicker/MaterialHardnessPicker'
import ArcMeasurementForm, {
  ArcFormStage,
  ArcInputMode,
  ArcMeasurementValues,
  ArcSegmentValues,
  isArcBelowMin,
  mainFieldsValid,
} from './ArcMeasurementForm'
import ArcPlanConfirmModal, { arcExtensionFix } from './ArcPlanConfirmModal'
import ArcPlanSummary from './ArcPlanSummary'
import ApiNoticeModal from '@/components/ApiNoticeModal/ApiNoticeModal'
import styles from './ArcBendingMeasurementsPage.module.css'
import artificialIntelligenceIcon from '@/assets/images/artificial.png'
import type { ValidateArcPlanResponse, ValidateArcPlanSegment } from '@shared/types'
import { applyMeasureDefaults, loadMachineSpeedH } from '@/services/operatorPrefs'
import { useT } from '@/i18n'
import { useBendingModeLabel } from '@/hooks/useBendingModeLabel'
import { useMoldHint } from '@/components/MoldLockHint/useMoldHint'
import { FEATURES } from '@shared/edition'

const EMPTY: ArcMeasurementValues = {
  A: '', B: '', S: '', H: '', P: '', G: '', LT: '',
  segments: [],
}

// 2026-09-08 refactor:
//   Aşama 2'de ONAYLA basılınca backend'in ArcExtensionPlanner'ına gönderilir. Backend
//   bükülebilirlik + ölçülebilirlik kontrolü + gerekiyorsa parça uzatma + sıralama
//   tersine çevirme kararı döner. Uzatma varsa modal ile onay istenir; onaydan sonra
//   segments/LT store'da ayarlanıp part-loading'e geçilir.
//   isComplete artık SADECE ana alanların dolu, segment alanlarının dolu, budget aşımı
//   yok ve min-yay ihlali yok kontrolü yapar. Bükülebilirlik/ölçülebilirlik backend'de.
function isComplete(v: ArcMeasurementValues, mode: ArcInputMode): boolean {
  const mainRequired: Array<keyof Omit<ArcMeasurementValues, 'segments'>> = [
    'A', 'B', 'S', 'H', 'P', 'G', 'LT',
  ]
  if (!mainRequired.every((k) => v[k].trim() !== '')) return false
  const p = parseInt(v.P, 10)
  if (!Number.isFinite(p) || p <= 0) return false
  if (v.segments.length !== p) return false
  const segRequired: ArcSegmentValues =
    mode === 'angle'
      ? { R: 'x', Alpha: 'x', ArcLen: '', L: 'x' }
      : { R: 'x', Alpha: '', ArcLen: 'x', L: 'x' }
  const allFieldsFilled = v.segments.every((seg) =>
    (Object.keys(segRequired) as Array<keyof ArcSegmentValues>).every(
      (k) => segRequired[k] === '' || seg[k].trim() !== '',
    ),
  )
  if (!allFieldsFilled) return false

  // Budget overflow — segmentlerin toplam RAW mesafesi LT'yi aşmamalı.
  const ltMm = parseFloat(v.LT) || 0
  let cumulativeRaw = 0
  for (const seg of v.segments) {
    const R = parseFloat(seg.R)
    const alpha = parseFloat(seg.Alpha)
    const L = parseFloat(seg.L)
    if (!(R > 0 && alpha > 0 && alpha < 180)) return false
    const arc = (2 * Math.PI * R * (180 - alpha)) / 360
    if (isArcBelowMin(arc)) return false
    cumulativeRaw += arc + (Number.isFinite(L) ? L : 0)
  }
  if (cumulativeRaw > ltMm) return false

  return true
}

function segmentToStore(seg: ArcSegmentValues): ArcSegmentParams {
  return {
    R: seg.R !== '' ? parseFloat(seg.R) : null,
    Alpha: seg.Alpha !== '' ? parseFloat(seg.Alpha) : null,
    L: seg.L !== '' ? parseFloat(seg.L) : null,
  }
}

function segmentFromStore(seg: ArcSegmentParams): ArcSegmentValues {
  return {
    R: seg.R != null ? String(seg.R) : '',
    Alpha: seg.Alpha != null ? String(seg.Alpha) : '',
    ArcLen: '',
    L: seg.L != null ? String(seg.L) : '',
  }
}

function fromStore(
  stored: ReturnType<typeof useBendingJobStore.getState>['params']['arcBending'],
): ArcMeasurementValues {
  if (!stored) return { ...EMPTY, segments: [] }
  return {
    A: stored.A != null ? String(stored.A) : '',
    B: stored.B != null ? String(stored.B) : '',
    S: stored.S != null ? String(stored.S) : '',
    H: stored.H != null ? String(stored.H) : '',
    P: stored.P != null ? String(stored.P) : '',
    G: stored.G != null ? String(stored.G) : '',
    LT: stored.LTotal != null ? String(stored.LTotal) : '',
    segments: (stored.segments ?? []).map(segmentFromStore),
  }
}

export default function ArcBendingMeasurementsPage() {
  const t = useT()
  const modeLabel = useBendingModeLabel()
  // Kalıp kodu seçiliyse alt şeritte kalıp + kilit + önerilen adım (BULUT_API_V2.md §2.4)
  const moldHint = useMoldHint()
  const navigate = useNavigate()
  const arcBending = useBendingJobStore((s) => s.params.arcBending)
  const setParams = useBendingJobStore((s) => s.setParams)
  // Profil başına A/B/S alanları — görünmeyenler her zaman "0" (constants/profileFields)
  const visibleFields = useVisibleProfileFields()
  const [values, setRawValues] = useState<ArcMeasurementValues>(() =>
    applyMeasureDefaults(fillHiddenProfileFields(fromStore(arcBending), visibleFields)),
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
  const setValues = (v: ArcMeasurementValues) => setRawValues(fillHiddenProfileFields(v, visibleFields))
  const [inputMode, setInputMode] = useState<ArcInputMode>('angle')
  const [stage, setStage] = useState<ArcFormStage>('main')

  // ONAYLA akışı state'i.
  const [validating, setValidating] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  //   planResult: backend'den dönen ham sonuç. Modal (extension/reversal onayı) için.
  //   acceptedPlan: kullanıcı modal'ı onayladıktan sonra (veya modal gerekmediyse) saklanır;
  //   aşama 3 (summary) bunu okur, tekrar segmentleri düzenlemek istenirse null'a döner.
  const [planResult, setPlanResult] = useState<ValidateArcPlanResponse | null>(null)
  const [acceptedPlan, setAcceptedPlan] = useState<ValidateArcPlanResponse | null>(null)
  // 2026-11-27 (kullanıcı): uzatma gerekiyorsa operatör ölçüleri KENDİSİ değiştirir (ayar ArcExtensionRequireLengthEdit, vars. AÇIK)
  const [requireLengthEdit, setRequireLengthEdit] = useState(true)
  //   Ölçü ekranına dönülünce yeniden ONAYLA'ya kadar alt çubukta hatırlatma (girilmesi gereken değerler)
  const [lengthFixHint, setLengthFixHint] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    window.corventa.settings
      .getMachine()
      .then((m) => {
        if (alive) setRequireLengthEdit((m as Record<string, unknown>).arcExtensionRequireLengthEdit !== false)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  function handleReset() {
    setValues(applyMeasureDefaults({ ...EMPTY, segments: [] }))
    setParams({ arcBending: null })
    setStage('main')
    setValidationError(null)
    setPlanResult(null)
    setAcceptedPlan(null)
    setLengthFixHint(null)
  }

  // Segmentleri backend planner formatına çevir (α her durumda dolu — form sync effect halleder).
  function segmentsToPlannerRequest(): ValidateArcPlanSegment[] {
    return values.segments.map((seg, i) => ({
      segmentOrder: i + 1,
      radiusMm: parseFloat(seg.R),
      angleDeg: parseFloat(seg.Alpha),
      straightAfterMm: parseFloat(seg.L),
    }))
  }

  async function handleConfirmClick() {
    setValidating(true)
    setValidationError(null)
    setPlanResult(null)
    try {
      const req = {
        partLengthMm: parseFloat(values.LT),
        xa1AbsMm: 0, // Backend default (Stage 2 = 465). Gelecekte stage'e göre doldurulabilir.
        // Ölçülebilirlik: backend profileA'ya göre stage seçer, |XA1|'ini ölçüm mesafesi olarak kullanır
        profileAMm: parseFloat(values.A) || 0,
        // 2026-11-26 — operatörün seçtiği stage (yoksa backend önerileni kullanır)
        stageNumber: chosenStage(parseFloat(values.A) || 0) ?? undefined,
        segments: segmentsToPlannerRequest(),
      }
      const res = await window.corventa.bending.validateArcPlan(req)
      if (!res || res.success === false) {
        setValidationError(res?.error || t('Backend hesaplama başarısız'))
        setValidating(false)
        return
      }
      setPlanResult(res)
      setValidating(false)
      setLengthFixHint(null)
      // Uzatma YOK ve ters YOK ise direkt aşama 3'e geç — modal göstermeye gerek yok.
      if ((res.extensionMm ?? 0) === 0 && !res.isReversed) {
        acceptPlanAndGoToSummary(res)
      }
    } catch (err: unknown) {
      setValidationError(err instanceof Error ? err.message : String(err))
      setValidating(false)
    }
  }

  // 2026-09-08: Plan kabul → store'a yaz + aşama 3 (summary) göster.
  //   Part-loading'e geçiş operatörün "İLERİ" onayına bırakıldı → aşama 3 → part-loading.
  function acceptPlanAndGoToSummary(res: ValidateArcPlanResponse) {
    const p = parseInt(values.P, 10)

    // Ayarlanmış segmentler backend'den geldiyse onları kullan, yoksa mevcut.
    const adjSegs = res.adjustedSegments && res.adjustedSegments.length === p
      ? res.adjustedSegments.map<ArcSegmentParams>((s) => ({
          R: s.radiusMm,
          Alpha: s.angleDeg,
          L: s.straightAfterMm,
        }))
      : values.segments.slice(0, p).map(segmentToStore)

    const finalLT = res.adjustedPartLengthMm && res.adjustedPartLengthMm > 0
      ? res.adjustedPartLengthMm
      : parseFloat(values.LT)

    setParams({
      arcBending: {
        A: parseFloat(values.A),
        B: parseFloat(values.B),
        S: parseFloat(values.S),
        H: parseFloat(values.H),
        P: p,
        G: parseFloat(values.G),
        LTotal: finalLT,
        segments: adjSegs.length === p
          ? adjSegs
          : Array.from({ length: p }, (_, i) => adjSegs[i] ?? {
              R: null, Alpha: null, L: null,
            } as ArcSegmentParams),
        isReversedOrder: res.isReversed ?? false,
      },
    })
    setAcceptedPlan(res)
    setStage('summary')
    setPlanResult(null) // Modal'ı kapat (varsa)
  }

  function handleSummaryProceed() {
    navigate('/bending/ai/roll-arrangement') // önce vals topu dizilimi onayı
  }

  function handleSummaryBack() {
    // Aşama 3'ten aşama 2'ye dön — kullanıcı segment düzenlemek isteyebilir. Plan sıfırlanır,
    // ONAYLA tekrar bastırılacak. Store'daki değerler kalır (kullanıcı geri gelirse görür).
    setAcceptedPlan(null)
    setStage('segments')
  }

  return (
    <div className={styles.page}>
      <PageHeader
        icon={artificialIntelligenceIcon}
        iconAlt="Artificial Intelligence"
        label={modeLabel}
      />
      {/* 2026-12-02 (kullanıcı) — fiziksel ölçü uyarısı */}
      <PhysicalMeasureNotice />
      <h2 className={styles.title}>{t('KIVRIM ÖLÇÜLERİNİ GİRİNİZ')}</h2>

      <div className={styles.content}>
        {stage === 'summary' && acceptedPlan ? (
          <ArcPlanSummary values={values} plan={acceptedPlan} />
        ) : (
          <ArcMeasurementForm
            values={values}
            onChange={setValues}
            onReset={handleReset}
            onConfirm={stage === 'main' ? () => setStage('segments') : undefined}
            confirmDisabled={!mainFieldsValid(values)}
            inputMode={inputMode}
            onInputModeChange={setInputMode}
            stage={stage}
          />
        )}
      </div>

      {stage === 'main' && (
        <StatusBar
          backTo="/bending/ai/method"
          center={<MaterialHardnessPicker />}
          confirmDisabled={!mainFieldsValid(values)}
          onConfirm={() => setStage('segments')}
          hint={lengthFixHint ?? (FEATURES.moldLicense ? moldHint : undefined)}
        />
      )}
      {stage === 'segments' && (
        <StatusBar
          onBack={() => setStage('main')}
          confirmDisabled={!isComplete(values, inputMode) || validating}
          onConfirm={handleConfirmClick}
          hint={lengthFixHint ?? undefined}
        />
      )}
      {stage === 'summary' && (
        <StatusBar
          onBack={handleSummaryBack}
          confirmDisabled={false}
          onConfirm={handleSummaryProceed}
        />
      )}

      {/* Loading overlay (validate-plan sırasında) */}
      {validating && (
        <div className={styles.loadingOverlay}>
          <div className={styles.loadingBox}>
            <div className={styles.spinner} />
            <div>{t('KIVRIM PLANI HESAPLANIYOR...')}</div>
          </div>
        </div>
      )}

      {/* Hata modalı */}
      {/* 2026-11-19: sakin bilgi penceresi (ApiNoticeModal) — kırmızı "HESAPLAMA HATASI" yerine */}
      {validationError && (
        <ApiNoticeModal title="HESAP YAPILAMADI" message={validationError} onClose={() => setValidationError(null)} />
      )}

      {/* Plan sonuç modalı — sadece extension veya reversal varsa */}
      {planResult && ((planResult.extensionMm ?? 0) > 0 || planResult.isReversed) && (
        <ArcPlanConfirmModal
          plan={planResult}
          requireEdit={requireLengthEdit}
          onEdit={() => {
            // Ölçü ekranına (LT) dön — operatör parça boyunu (baştan uzatmada L1'i de) kendisi artırır
            const fix = arcExtensionFix(planResult)
            if (fix) {
              const lt = t('PARÇA BOYU (LT) EN AZ {b} mm', { b: fix.newLen.toFixed(0) })
              setLengthFixHint(fix.l1To != null ? `${lt} · ${t('L1 EN AZ {b} mm', { b: fix.l1To.toFixed(0) })}` : lt)
            }
            setPlanResult(null)
            setStage('main')
          }}
          onCancel={() => setPlanResult(null)}
          onAccept={() => {
            const p = planResult
            acceptPlanAndGoToSummary(p)
          }}
        />
      )}
    </div>
  )
}
