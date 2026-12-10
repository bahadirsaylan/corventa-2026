// Admin Ayarları > ÖLÇÜM & SENSÖR — YAN DAYAMA CETVELLERİ (2026-11-19). Her cetvel kendi kartında (PagedColumns
// iki sütun, kaydırmasız sayfalama): canlı ham + kalibre mm + ofsetli mm, EN GERİ / EN İLERİ HAM DEĞER, STROK,
// SIFIR OFSETİ alanları ve düğmeler. Düğmeler SADECE formu doldurur — kayıt normal KAYDET (onaylı) ile yapılır.
//   EN GERİ DEĞERİ KAYDET  → RawMin = anlık ham      EN İLERİ DEĞERİ KAYDET → RawMax = anlık ham
//   BURAYI SIFIR YAP       → OffsetMm = anlık kalibre mm (formdaki kalibrasyonla)   SIFIRI KALDIR → OffsetMm = 0
// Ham değer alanı elle ya da düğmeyle değişince KALİBRASYON = KALİBRE EDİLDİ olur (sol taraf varsayılanla gelir).
// Sadece gösterim — yan dayama hareketine etkisi yok. Eski PLC programında cetvel yoksa canlı satır "OKUNAMIYOR".

import { FieldRow, settingsFormStyles as styles, type SettingValue, type Values } from '@/components/SettingsForm/SettingsForm'
import { useT } from '@/i18n'
import { useMachineStateStore } from '@/stores/machineStateStore'
import { SIDE_RULERS, sideRulerToMm, type SideRulerDef } from '@shared/sideRulers'
import { SIDE_RULER_FIELD_DEFS } from './settingsFields'
import own from './SideRulerCards.module.css'
import LiveText from '@/components/LiveText/LiveText'

const same = (a: SettingValue | undefined, b: SettingValue | undefined) => a === b || (a == null && b == null)

interface Props {
  values: Values
  original: Values
  onChange: (key: string, v: SettingValue) => void
}

export default function SideRulerCards({ values, original, onChange }: Props) {
  const t = useT()
  // Bölüm başlığı + açıklama AYRI küçük kartta: tüm cetvel kartları aynı (kısa) boyda kalır, sütuna bölünmeden sığar
  return (
    <>
      <div className={`${styles.card} ${own.card}`}>
        <div className={styles.sectionTitle}>{t('YAN DAYAMA CETVELLERİ')}</div>
        <p className={styles.sectionNote}>
          {t('Yan dayama cetvelleri sadece gösterim içindir. Dayamayı en geriye / en ileriye sürüp değeri kaydedin; düğmeler formu doldurur, KAYDET ile kaydedilir.')}
        </p>
      </div>
      {SIDE_RULERS.map((r) => (
        <RulerCard key={r.key} def={r} values={values} original={original} onChange={onChange} />
      ))}
    </>
  )
}

function RulerCard({ def, values, original, onChange }: Props & { def: SideRulerDef }) {
  const t = useT()
  const f = SIDE_RULER_FIELD_DEFS(def.key)
  // 2026-12-02 (kullanıcı: bu sekmede PC donuyor): canlı ham değer SADECE RulerLive'da — kart (4 ayar satırı + düğmeler) cetvel
  // titredikçe saniyede 10 kez yeniden çizilmesin. Kart sadece "okunuyor mu" (nadiren değişir) bilgisine abone; düğmeler anlık
  // değeri basıldığı anda store'dan okur.
  const available = useMachineStateStore((s) => s.state.sideSupportRulers?.[def.key]?.available === true)
  const readRaw = (): number | null => {
    const r = useMachineStateStore.getState().state.sideSupportRulers?.[def.key]
    return r?.available === true ? r.raw : null
  }

  const num = (key: string, d: number) => {
    const v = Number(values[key])
    return Number.isFinite(v) ? v : d
  }
  const rawMin = num(f.rawMin.key, def.rawMin)
  const rawMax = num(f.rawMax.key, def.rawMax)
  const stroke = num(f.strokeMm.key, def.strokeMm)
  const offset = num(f.offsetMm.key, 0)
  const calibrated = values[f.calibrated.key] !== false
  const hasSettings = values[f.rawMin.key] !== undefined

  const setRaw = (key: string, v: SettingValue) => {
    onChange(key, v)
    if (!calibrated) onChange(f.calibrated.key, true)
  }

  const row = (fd: typeof f.rawMin, handler: (k: string, v: SettingValue) => void) => (
    <FieldRow
      field={fd}
      value={values[fd.key]}
      changed={!same(values[fd.key], original[fd.key])}
      onChange={(v) => handler(fd.key, v)}
      disabled={!hasSettings}
    />
  )

  return (
    <div className={`${styles.card} ${own.card}`}>
      {/* 2026-12-03 (kullanıcı: OFSET düğmeleri sağ sütuna kayıyordu) — kart sütundan (400 px) uzundu, tarayıcı ikiye bölüyordu:
          canlı değer başlık satırında, açıklama tek satır, 4 düğme tek satır → kart sütuna sığar */}
      <div className={own.head}>
        <span className={styles.sectionTitle}>{t(def.label)}</span>
        {!calibrated && <span className={own.badge}>{t('KALİBRE EDİLMEDİ')}</span>}
        <RulerLive part="big" rulerKey={def.key} rawMin={rawMin} rawMax={rawMax} stroke={stroke} offset={offset} />
      </div>
      <RulerLive part="sub" rulerKey={def.key} rawMin={rawMin} rawMax={rawMax} stroke={stroke} offset={offset} />
      {!hasSettings && (
        <p className={styles.message} data-kind="err">
          {t('Bu cetvelin ayarları makine yazılımında yok — yazılımı güncelleyin.')}
        </p>
      )}
      <div className={styles.rows}>
        {row(f.rawMin, setRaw)}
        {row(f.rawMax, setRaw)}
        {row(f.strokeMm, onChange)}
        {row(f.offsetMm, onChange)}
      </div>
      <div className={own.btnRow}>
        <button type="button" className={styles.resetBtn} disabled={!available || !hasSettings} onClick={() => { const r = readRaw(); if (r != null) setRaw(f.rawMin.key, r) }}>
          {t('EN GERİ DEĞERİ KAYDET')}
        </button>
        <button type="button" className={styles.resetBtn} disabled={!available || !hasSettings} onClick={() => { const r = readRaw(); if (r != null) setRaw(f.rawMax.key, r) }}>
          {t('EN İLERİ DEĞERİ KAYDET')}
        </button>
        <button
          type="button"
          className={styles.resetBtn}
          disabled={!available || !hasSettings}
          onClick={() => {
            const r = readRaw()
            if (r != null) onChange(f.offsetMm.key, sideRulerToMm(r, rawMin, rawMax, stroke))
          }}
        >
          {t('BURAYI SIFIR YAP')}
        </button>
        <button type="button" className={styles.resetBtn} disabled={!hasSettings || offset === 0} onClick={() => onChange(f.offsetMm.key, 0)}>
          {t('SIFIRI KALDIR')}
        </button>
      </div>
    </div>
  )
}

/** Canlı cetvel satırı — sadece bu küçük bileşen ham değer değiştikçe yeniden çizilir (formdaki kalibrasyonla hesap). */
function RulerLive({ part, rulerKey, rawMin, rawMax, stroke, offset }: { part: 'big' | 'sub'; rulerKey: SideRulerDef['key']; rawMin: number; rawMax: number; stroke: number; offset: number }) {
  const t = useT()
  const available = useMachineStateStore((s) => s.state.sideSupportRulers?.[rulerKey]?.available === true)
  const raw = useMachineStateStore((s) => s.state.sideSupportRulers?.[rulerKey]?.raw ?? null)
  if (!available || raw == null) {
    // 2026-12-10 (donma denetimi): kutu hep yerinde — cetvel okunur / okunmaz olunca düğüm eklenip silinmesin (sütun yeniden yerleşimi)
    if (part === 'big')
      return <span className={own.bigBox}><LiveText className={own.big} segs={[{ text: '—', size: 22, weight: 900 }, { text: 'mm', size: 13, weight: 700 }]} /></span>
    return (
      <div className={own.live}>
        <span className={own.sub}>{t('CETVEL OKUNAMIYOR (PLC programı eski olabilir)')}</span>
      </div>
    )
  }
  const calMm = sideRulerToMm(raw, rawMin, rawMax, stroke)
  const shownMm = Math.round((calMm - offset) * 100) / 100
  // 2026-12-02: canlı değerler canvas'ta — sayfalı sütunlarda metin değişimi tüm yerleşimi yeniden hesaplatıyordu (donma)
  if (part === 'big')
    return <span className={own.bigBox}><LiveText className={own.big} segs={[{ text: shownMm.toFixed(1), size: 22, weight: 900 }, { text: 'mm', size: 13, weight: 700 }]} /></span>
  return (
    <LiveText
      className={own.sub}
      lines={1}
      lineHeight={16}
      segs={[{ text: `${t('HAM')}: ${raw} · ${t('KALİBRE')}: ${calMm.toFixed(1)} mm · ${t('OFSET')}: ${offset.toFixed(1)} mm`, size: 12, weight: 500 }]}
    />
  )
}
