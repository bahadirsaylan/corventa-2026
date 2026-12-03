// Admin Ayarları > ÖLÇÜM & SENSÖR — radyus (Keyence GT2) sensörleri (2026-11-02, web Dashboard'daki kartların karşılığı).
// Canlı okuma (SignalR state) + SIFIRLA (o anki değer sıfır olur, ofset DB'ye yazılır) + TEMİZLE (sıfır kaldırılır)
// + PLC ENCODER SIFIRLA (GT-5102 sayacı donanımsal 0 — onaylı). Hareket komutu yok; büküm sırasında kilitli.
// SIFIRLA / TEMİZLE backend'de ofseti DB'ye yazar → formdaki SIFIR OFSETİ alanı onUpdatedOffset ile eşitlenir
// (aksi halde eski değer formda kalır ve sonraki KAYDET yeni sıfırı ezerdi).

import { useState } from 'react'

import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import { settingsFormStyles as styles } from '@/components/SettingsForm/SettingsForm'
import { useT, tp } from '@/i18n'
import { useMachineStateStore } from '@/stores/machineStateStore'
import LiveText from '@/components/LiveText/LiveText'
import own from './RadiusSensorCard.module.css'

type Side = 'left' | 'right'
type Action = 'zero' | 'clear' | 'reset-encoder'

const OFFSET_KEY: Record<Side, string> = {
  left: 'leftRadiusSensorZeroOffsetMm',
  right: 'rightRadiusSensorZeroOffsetMm',
}

const errMsg = (e: unknown) => (tp(e instanceof Error ? e.message : String(e)))

interface Props {
  bendingActive: boolean
  /** Backend ofseti DB'ye yazdı → form değerini (kayıtlı + düzenlenen) bu değere eşitle */
  onUpdatedOffset: (key: string, value: number) => void
}

export default function RadiusSensorCard({ bendingActive, onUpdatedOffset }: Props) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ side: Side; ok: boolean; text: string } | null>(null)
  const [confirmReset, setConfirmReset] = useState<Side | null>(null)

  async function run(side: Side, action: Action) {
    setBusy(true)
    setMsg(null)
    try {
      const r = (await window.corventa.bending.radiusSensorAction(side, action)) as { offsetMm?: number } | undefined
      if (action === 'zero' && typeof r?.offsetMm === 'number') onUpdatedOffset(OFFSET_KEY[side], r.offsetMm)
      if (action === 'clear') onUpdatedOffset(OFFSET_KEY[side], 0)
      const sideText = side === 'left' ? t('SOL') : t('SAĞ')
      setMsg({
        side,
        ok: true,
        text:
          action === 'zero'
            ? t('{side} SENSÖR SIFIRLANDI', { side: sideText })
            : action === 'clear'
              ? t('{side} SENSÖR SIFIRI TEMİZLENDİ', { side: sideText })
              : t('{side} PLC ENCODER SIFIRLANDI', { side: sideText }),
      })
    } catch (e) {
      setMsg({ side, ok: false, text: errMsg(e) })
    } finally {
      setBusy(false)
    }
  }

  const locked = busy || bendingActive

  // 2026-11-04 — Admin sayfası iki sütunlu (PagedColumns, yarım genişlik). Tek kart içinde iki sütun sığmıyordu
  // (butonlar taşıyor, kart kayıyordu) → her sensör kendi kartında; kartlar sütunlara yan yana akar.
  return (
    <>
      {(['left', 'right'] as const).map((side) => (
        <div key={side} className={`${styles.card} ${own.card}`}>
          <div className={styles.sectionTitle}>
            {side === 'left' ? t('SOL RADYUS SENSÖRÜ') : t('SAĞ RADYUS SENSÖRÜ')}
          </div>
          {side === 'left' && (
            <p className={styles.sectionNote}>
              {t('SIFIRLA: sensörün o anki değeri sıfır kabul edilir ve ofset kaydedilir. TEMİZLE: sıfır kaldırılır, ham değer kullanılır. PLC ENCODER SIFIRLA: sensör sayacı PLC içinde sıfırlanır.')}
            </p>
          )}
          {bendingActive && (
            <p className={styles.message} data-kind="err">
              {t('Büküm devam ediyor — sensör sıfırlanamaz.')}
            </p>
          )}
          {msg && msg.side === side && (
            <p className={styles.message} data-kind={msg.ok ? 'ok' : 'err'}>
              {msg.text}
            </p>
          )}
          <SensorColumn side={side} locked={locked} onAction={run} onResetEncoder={() => setConfirmReset(side)} />
        </div>
      ))}

      {confirmReset && (
        <ConfirmModal
          message={t('{side} radyus sensörünün PLC encoder sayacı sıfırlanacak. Ölçüm çubuğu geri çekili ve parçaya değmiyor olmalı.', {
            side: confirmReset === 'left' ? t('SOL') : t('SAĞ'),
          })}
          confirmLabel="SIFIRLA"
          variant="danger"
          onCancel={() => setConfirmReset(null)}
          onConfirm={() => {
            const side = confirmReset
            setConfirmReset(null)
            void run(side, 'reset-encoder')
          }}
        />
      )}
    </>
  )
}

function SensorColumn({
  side,
  locked,
  onAction,
  onResetEncoder,
}: {
  side: Side
  locked: boolean
  onAction: (side: Side, action: Action) => void
  onResetEncoder: () => void
}) {
  const t = useT()
  const left = side === 'left'
  const raw = useMachineStateStore((s) => (left ? s.state.leftRadiusSensorRaw : s.state.rightRadiusSensorRaw) ?? 0)
  const mm = useMachineStateStore((s) => (left ? s.state.leftRadiusSensorMm : s.state.rightRadiusSensorMm) ?? 0)
  const eff = useMachineStateStore(
    (s) => (left ? s.state.leftRadiusSensorEffectiveMm : s.state.rightRadiusSensorEffectiveMm) ?? 0,
  )
  const zeroed = useMachineStateStore(
    (s) => (left ? s.state.leftRadiusSensorZeroed : s.state.rightRadiusSensorZeroed) === true,
  )

  return (
    <div className={own.col}>
      <div className={own.head}>
        <span className={own.badge} data-zeroed={zeroed || undefined}>
          {zeroed ? t('SIFIRLI') : t('HAM')}
        </span>
      </div>
      {/* 2026-12-02: canlı değerler canvas'ta — sayfalı sütunlarda metin değişimi tüm yerleşimi yeniden hesaplatıyordu (donma) */}
      <LiveText className={own.value} segs={[{ text: (zeroed ? eff : mm).toFixed(4), size: 26, weight: 900 }, { text: 'mm', size: 14, weight: 700 }]} />
      <LiveText
        className={own.sub}
        lines={2}
        lineHeight={16}
        segs={[{ text: `PULSE: ${raw}${zeroed ? ` · ${t('HAM')}: ${mm.toFixed(4)} mm` : ''}`, size: 12, weight: 500 }]}
      />
      <div className={own.btnRow}>
        <button type="button" className={styles.saveBtn} disabled={locked} onClick={() => onAction(side, 'zero')}>
          {t('SIFIRLA')}
        </button>
        <button type="button" className={styles.resetBtn} disabled={locked || !zeroed} onClick={() => onAction(side, 'clear')}>
          {t('TEMİZLE')}
        </button>
      </div>
      <button type="button" className={`${styles.resetBtn} ${own.encoderBtn}`} disabled={locked} onClick={onResetEncoder}>
        {t('PLC ENCODER SIFIRLA')}
      </button>
    </div>
  )
}
