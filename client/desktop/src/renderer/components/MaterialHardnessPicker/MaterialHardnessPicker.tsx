// 2026-12-10 (kullanıcı) MALZEME SERTLİĞİ — büküm ölçülerinin girildiği ekranlarda (dairesel / çok açılı / serpantin / sıvama)
// alt çubukta seçilir, işe yazılır. Seçilen tipin EKSEN KAYMASI (Operatör Ayarları > BÜKÜM / GERİ ESNEME: 1,8 / 2,2 / 3 mm)
// merkez mesafesine eklenir (backend Core/Models/MaterialHardness). Ayar kapalıysa (Admin > BÜKÜM) gösterilmez.
import { useEffect, useState } from 'react'
import { useBendingJobStore } from '@/store/bendingJobStore'
import { hardnessAxisOffsetMm, type MaterialHardnessKey } from '@/services/machineGeometry'
import { useT } from '@/i18n'
import css from './MaterialHardnessPicker.module.css'

const OPTIONS: { key: MaterialHardnessKey; label: string; hint: string }[] = [
  { key: 'SOFT', label: 'YUMUŞAK', hint: 'Alüminyum, bakır vb.' },
  { key: 'NORMAL', label: 'NORMAL', hint: 'Standart lama ve borular' },
  { key: 'HARD', label: 'SERT', hint: 'IPN, UPN, HEB, paslanmaz vb.' },
]

export default function MaterialHardnessPicker() {
  const t = useT()
  const value = useBendingJobStore((s) => s.params.materialHardness) ?? 'NORMAL'
  const setParams = useBendingJobStore((s) => s.setParams)
  const [machine, setMachine] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    let alive = true
    ;(window.corventa.settings.getMachine() as Promise<Record<string, unknown>>)
      .then((m) => alive && setMachine(m))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  if (!machine || machine.materialHardnessAxisOffsetEnabled === false) return null
  return (
    <div className={css.wrap} role="radiogroup" aria-label={t('MALZEME')}>
      <span className={css.title}>{t('MALZEME')}</span>
      {OPTIONS.map((o) => {
        const off = hardnessAxisOffsetMm(machine, o.key)
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={value === o.key}
            className={css.btn}
            data-on={value === o.key || undefined}
            title={t(o.hint)}
            onClick={() => setParams({ materialHardness: o.key })}
          >
            <span className={css.label}>{t(o.label)}</span>
            <span className={css.sub}>{off != null ? `${off.toLocaleString('tr-TR')} mm` : ''}</span>
          </button>
        )
      })}
    </div>
  )
}
