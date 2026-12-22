// Ayar ekranları (Operatör / Admin) için ortak form parçaları:
//   SettingsPageShell   — koyu başlık + geri + kaydırılabilir gövde + alt buton satırı
//   SettingsSection     — başlıklı kart; her satır etiket + açıklama + değer (dokununca sayı tuş takımı)
//   ConfirmChangesModal — KAYDET öncesi "eski → yeni" listesi; onaylanmadan hiçbir şey yazılmaz
// Değerler ham sayı olarak tutulur; satıra dokunulmadıkça backend'deki değer birebir korunur.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import NumpadModal from '@/components/NumpadModal/NumpadModal'
import InfoModal from '@/pages/RingBendingMeasurementsPage/InfoModal'
import { useT } from '@/i18n'
import { Icon } from '@/components/Icon'
import styles from './SettingsForm.module.css'

export type SettingValue = number | string | boolean | null

export interface NumberField {
  type?: 'number'
  key: string
  label: string
  unit?: string
  desc?: string
  min?: number
  max?: number
  integer?: boolean
  /** null (boş) değer kabul edilir — "BOŞ" düğmesi gösterilir */
  nullable?: boolean
  /** eksi değer girilebilir (± tuşu) */
  negative?: boolean
}

export interface SelectField {
  type: 'select'
  key: string
  label: string
  desc?: string
  /** boolean değer: MachineSettings'teki aç/kapa ayarları (ör. clampContactAtTargetEnabled) */
  options: { value: string | boolean; label: string }[]
}

export type FieldDef = NumberField | SelectField

export interface SectionDef {
  title: string
  note?: string
  fields: FieldDef[]
}

export type Values = Record<string, SettingValue | undefined>

export interface Change {
  key: string
  label: string
  from: string
  to: string
}

const same = (a: SettingValue | undefined, b: SettingValue | undefined) => a === b || (a == null && b == null)

export function formatValue(v: SettingValue | undefined, unit?: string): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'number') {
    const s = Number.isInteger(v) ? String(v) : String(Number(v.toFixed(6)))
    return unit ? `${s} ${unit}` : s
  }
  return String(v)
}

function display(f: FieldDef, v: SettingValue | undefined, t: (s: string) => string): string {
  if (f.type === 'select') {
    const o = f.options.find((x) => x.value === v)
    return o ? t(o.label) : formatValue(v)
  }
  return formatValue(v, f.unit ? t(f.unit) : undefined)
}

/** Değişen alanlar (eski → yeni) — sadece tanımlı alanlar arasında. */
export function diffValues(
  fields: FieldDef[],
  original: Values,
  current: Values,
  t: (s: string) => string,
): Change[] {
  return fields
    .filter((f) => !same(original[f.key], current[f.key]))
    .map((f) => ({
      key: f.key,
      label: t(f.label),
      from: display(f, original[f.key], t),
      to: display(f, current[f.key], t),
    }))
}

/** Değişen alanları patch nesnesi olarak döndürür. */
export function patchOf(fields: FieldDef[], original: Values, current: Values): Record<string, SettingValue> {
  const p: Record<string, SettingValue> = {}
  for (const f of fields) {
    if (!same(original[f.key], current[f.key])) p[f.key] = current[f.key] ?? null
  }
  return p
}

export function SettingsPageShell({
  title,
  badge,
  onBack,
  children,
  footer,
}: {
  title: string
  badge?: ReactNode
  onBack: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const t = useT()
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={onBack} aria-label={t('Geri')}>
          <Icon name="back" size="lg" />
        </button>
        <h1 className={styles.title}>{title}</h1>
        {badge}
      </div>
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  )
}

/**
 * Uzun ayar listeleri için kaydırmasız sayfalama: içerik iki sütunlu (CSS multi-column) akar,
 * üst alana sığmayan sütunlar sağa taşar ve ‹ › düğmeleriyle sayfa sayfa gezilir.
 * Kartlar sütun içinde bölünmez (sığmayan çok uzun kart satır aralarından bölünür).
 * resetKey değişince (ör. sekme) ilk sayfaya döner.
 */
export function PagedColumns({ children, resetKey }: { children: ReactNode; resetKey?: string | number }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(1)
  const [pad, setPad] = useState(false)

  const stride = (el: HTMLDivElement) => el.clientWidth + (parseFloat(getComputedStyle(el).columnGap) || 0)
  // 2026-12-22 (kullanıcı: "yeni değer giriyorum, hop sayfa kayıyor") — son dokunulan öğe; yerleşim değişince başka sayfaya
  // kaçtıysa onun sayfasına geçilir (operatör değiştirdiği satırı kaybetmez). 10 sn sonra unutulur.
  const touched = useRef<{ el: HTMLElement; at: number } | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      // Sütun sayısı tek ise son sayfa tam kaydırılamaz (scrollWidth yarım sayfada biter) →
      // sona boş bir dolgu sütunu eklenir (colPad). Dolgu sayılmadan gerçek sütun sayısı bulunur.
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0
      const colStride = (el.clientWidth - gap) / 2 + gap
      const hasPad = !!el.querySelector(`.${styles.colPad}`)
      const cols = Math.max(1, Math.round((el.scrollWidth + gap) / colStride)) - (hasPad ? 1 : 0)
      const n = Math.max(1, Math.ceil(cols / 2))
      setPad(cols > 1 && cols % 2 === 1)
      setPages(n)
      const tt = touched.current
      const st = stride(el)
      if (tt && tt.el.isConnected && performance.now() - tt.at < 10000 && st > 0) {
        const left = tt.el.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft
        const tp = Math.min(n - 1, Math.max(0, Math.floor((left + 1) / st)))
        setPage(tp)
      } else setPage((p) => Math.min(p, n - 1))
    }
    measure()
    // 2026-12-02 (kullanıcı: ÖLÇÜM & SENSÖR sekmesinde PC donuyor, "makine bağlantısı koptu"): eskiden HER metin değişikliğinde
    // (characterData — canlı cetvel değerleri saniyede 10 kez) iki sütunlu yerleşimin tamamı zorla yeniden ölçülüyordu → demoda 10 sn'de
    // 98 uzun görev / 8,2 sn kilit. Artık sadece kart eklenip çıkınca (childList) ve boyut değişince; ölçümler birleştirilir (≤ 200 ms'de bir).
    let timer: number | null = null
    const schedule = () => {
      if (timer != null) return
      timer = window.setTimeout(() => {
        timer = null
        measure()
      }, 200)
    }
    const ro = new ResizeObserver(schedule)
    ro.observe(el)
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null
      const row = t?.closest('[data-settings-row]') as HTMLElement | null
      touched.current = t ? { el: row ?? t, at: performance.now() } : null
    }
    el.addEventListener('pointerdown', onDown)
    const mo = new MutationObserver(schedule)
    mo.observe(el, { childList: true, subtree: true })
    return () => {
      el.removeEventListener('pointerdown', onDown)
      ro.disconnect()
      mo.disconnect()
      if (timer != null) window.clearTimeout(timer)
    }
  }, [])

  // 2026-11-29 (kullanıcı: "seçenek aktif edince / veri girince inputlar sağa kayıyor") — fiziksel klavyeyle (Tab vb.) odak gizli
  // sütundaki bir öğeye geçince tarayıcı kutuyu YARIM sayfa kaydırıyordu (ör. 0,89 / 1,44 sayfa) ve scroll olayı gelmediği için
  // hizalanmıyordu. Odak değişince odaklanan öğenin sayfasına TAM hizalı geç; kutu yine de yarım kayarsa en yakın sayfaya oturt.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const snap = () => {
      const st = stride(el)
      if (st <= 0) return
      const p = Math.round(el.scrollLeft / st)
      if (Math.abs(el.scrollLeft - p * st) > 1) el.scrollLeft = p * st
      setPage((cur) => (cur === p ? cur : p))
    }
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null
      if (!t) return
      // tarayıcının odak kaydırmasından SONRA çalışsın (rAF pencere arka plandayken hiç çalışmıyor → setTimeout)
      window.setTimeout(() => {
        const st = stride(el)
        if (st <= 0) return
        const left = t.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft
        const p = Math.max(0, Math.floor((left + 1) / st))
        el.scrollLeft = p * st
        setPage((cur) => (cur === p ? cur : p))
      })
    }
    el.addEventListener('focusin', onFocusIn)
    el.addEventListener('scroll', snap)
    return () => {
      el.removeEventListener('focusin', onFocusIn)
      el.removeEventListener('scroll', snap)
    }
  }, [])

  useEffect(() => {
    touched.current = null
    setPage(0)
  }, [resetKey])

  useLayoutEffect(() => {
    const el = ref.current
    if (el) el.scrollLeft = page * stride(el)
  }, [page, pages, pad])

  return (
    <div className={styles.paged}>
      <div
        ref={ref}
        className={styles.columns}
        // Odak (klavye / sekme) gizli sütuna kaydırırsa sayfayı hizala
        onScroll={(e) => {
          const el = e.currentTarget
          const p = Math.round(el.scrollLeft / stride(el))
          if (p !== page) setPage(p)
        }}
      >
        {children}
        {pad && <div className={styles.colPad} aria-hidden />}
      </div>
      {pages > 1 && (
        <div className={styles.pager}>
          <button
            type="button"
            className={styles.pagerBtn}
            disabled={page === 0}
            onClick={() => { touched.current = null; setPage((p) => Math.max(0, p - 1)) }}
            aria-label={t('Önceki sayfa')}
          >
            <Icon name="chevronLeft" size="lg" />
          </button>
          <span className={styles.pagerInfo}>{t('SAYFA {p} / {n}', { p: page + 1, n: pages })}</span>
          <button
            type="button"
            className={styles.pagerBtn}
            disabled={page >= pages - 1}
            onClick={() => { touched.current = null; setPage((p) => Math.min(pages - 1, p + 1)) }}
            aria-label={t('Sonraki sayfa')}
          >
            <Icon name="chevronRight" size="lg" />
          </button>
        </div>
      )}
    </div>
  )
}

export function SettingsSection({
  section,
  values,
  original,
  onChange,
  disabled,
}: {
  section: SectionDef
  values: Values
  original: Values
  onChange: (key: string, v: SettingValue) => void
  disabled?: boolean
}) {
  const t = useT()
  return (
    <div className={styles.card}>
      <div className={styles.sectionTitle}>{t(section.title)}</div>
      {section.note && <p className={styles.sectionNote}>{t(section.note)}</p>}
      <div className={styles.rows}>
        {section.fields.map((f) => (
          <FieldRow
            key={f.key}
            field={f}
            value={values[f.key]}
            changed={!same(values[f.key], original[f.key])}
            onChange={(v) => onChange(f.key, v)}
            disabled={disabled}
          />
        ))}
      </div>
    </div>
  )
}

/** (2026-11-29, kullanıcı: "her yere yazı yazmak yerine info butonu olsun"; "diğer info işaretleriyle aynı olsun, eldivenle basılabilsin")
 *  etiketin yanında uygulamanın standart mavi (?) işareti (Icon "help", ölçü ekranlarındaki gibi); dokunma alanı 52 px.
 *  Açıklama ortak bilgi penceresinde (InfoModal) açılır — ⊗ veya dışına dokununca kapanır. */
export function InfoButton({ title, text }: { title: string; text: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={styles.infoBtn}
        aria-label={t('Açıklama')}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
      >
        <Icon name="help" size={30} />
      </button>
      {open && <InfoModal variant="settings" title={title} description={text} onClose={() => setOpen(false)} />}
    </>
  )
}

/** Tek ayar satırı — özel kartlar (ör. Admin > yan dayama cetvelleri) için de dışa açık */
export function FieldRow({
  field,
  value,
  changed,
  onChange,
  disabled,
}: {
  field: FieldDef
  value: SettingValue | undefined
  changed: boolean
  onChange: (v: SettingValue) => void
  disabled?: boolean
}) {
  const t = useT()
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function commit(raw: string) {
    if (field.type === 'select') return
    const f = field
    if (raw.trim() === '') {
      if (f.nullable) {
        setError(null)
        onChange(null)
      }
      return
    }
    const n = Number(raw)
    if (!Number.isFinite(n)) return setError(t('Geçersiz sayı'))
    if (f.integer && !Number.isInteger(n)) return setError(t('Tam sayı olmalı'))
    if (f.min != null && n < f.min) return setError(t('En az {v}', { v: f.min }))
    if (f.max != null && n > f.max) return setError(t('En fazla {v}', { v: f.max }))
    setError(null)
    onChange(n)
  }

  return (
    <div className={styles.row} data-settings-row="" data-changed={changed || undefined}>
      <div className={styles.info}>
        {/* Etiket + aralık aynı satırda (dikey yer kazancı — ayar listeleri üst alana sığsın) */}
        <span className={styles.labelLine}>
          <span className={styles.label}>
            {t(field.label)}
            {field.desc && <InfoButton title={t(field.label)} text={t(field.desc)} />}
          </span>
          {/* 2026-12-22 (kullanıcı: "değer giriyorum, sayfa kayıyor") — hata ayrı satırda çıkınca satır uzuyor, sonraki tüm kartlar
              sütun / sayfa değiştiriyordu → hata ARALIK yazısının yerine aynı satırda gösterilir (satır yüksekliği değişmez) */}
          {error ? (
            <span className={styles.error}>{error}</span>
          ) : field.type !== 'select' && (field.min != null || field.max != null) && (
            <span className={styles.range}>
              {t('Aralık')}: {field.min ?? '…'} – {field.max ?? '…'}
              {/* 2026-11-17 (QA): birim çevrilir (İngilizcede 'sn' → 's', 'dk' → 'min') */}
              {field.unit ? ` ${t(field.unit)}` : ''}
            </span>
          )}
        </span>
      </div>

      {field.type === 'select' ? (
        <div className={styles.segmented}>
          {field.options.map((o) => (
            <button
              key={String(o.value)}
              type="button"
              disabled={disabled}
              className={styles.segBtn}
              data-on={value === o.value || undefined}
              onClick={() => onChange(o.value)}
            >
              {t(o.label)}
            </button>
          ))}
        </div>
      ) : (
        <div className={styles.valueBlock}>
          <button type="button" className={styles.valueBtn} disabled={disabled} onClick={() => setEditing(true)}>
            <span className={styles.valueNum}>{formatValue(value)}</span>
            {field.unit && value != null && <span className={styles.unit}>{t(field.unit)}</span>}
          </button>
          {field.nullable && (
            <button
              type="button"
              className={styles.nullBtn}
              disabled={disabled || value == null}
              onClick={() => onChange(null)}
              title={t('Boş bırak (varsayılan kullanılır)')}
            >
              {t('BOŞ')}
            </button>
          )}
        </div>
      )}

      {editing && field.type !== 'select' && (
        <NumpadModal
          fieldLabel={t(field.label)}
          initialValue={value == null ? '' : String(value)}
          allowNegative={field.negative}
          onConfirm={commit}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  )
}

export function ConfirmChangesModal({
  changes,
  busy,
  error,
  warning,
  onConfirm,
  onCancel,
}: {
  changes: Change[]
  busy?: boolean
  error?: string | null
  warning?: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const t = useT()
  return (
    <div className={styles.overlay} onClick={busy ? undefined : onCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalTitle}>{t('DEĞİŞİKLİKLERİ ONAYLA')}</div>
        {warning && <p className={styles.modalWarn}>{t(warning)}</p>}
        <div className={styles.changeList}>
          {changes.map((c) => (
            <div key={c.key} className={styles.changeRow}>
              <span className={styles.changeLabel}>{c.label}</span>
              <span className={styles.changeFrom}>{c.from}</span>
              <span className={styles.changeArrow}>→</span>
              <span className={styles.changeTo}>{c.to}</span>
            </div>
          ))}
        </div>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.modalActions}>
          <button type="button" className={styles.resetBtn} disabled={busy} onClick={onCancel}>
            {t('VAZGEÇ')}
          </button>
          <button type="button" className={styles.saveBtn} disabled={busy} onClick={onConfirm}>
            {busy ? t('KAYDEDİLİYOR…') : t('KAYDET')}
          </button>
        </div>
      </div>
    </div>
  )
}

export { styles as settingsFormStyles }
