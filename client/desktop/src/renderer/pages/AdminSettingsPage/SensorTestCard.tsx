// SENSÖR DENEMESİ — Admin Ayarları > TEST (2026-11-29, kullanıcı: "aynı geri esneme ölçümünde olduğu gibi pnömatiği açsa okusa,
// sonra geri çekse ve bize ne değer okuduğunu söylese ve okumaları log olarak atsa … aynı bükümde olduğu gibi çalışmalı;
// operatör istediği parçayı koyarak parça çapını öğrenebilir").
// Backend POST /api/sensor-test — bükümdeki ölçüm komutunun aynısı, aynı ayarlarla (gövde geri → pnömatik uzar → okur → geri çekilir →
// sorunsuzsa gövde yerine). Ekranda H / R / Ø + tüm okumalar (grafik + liste: temas başı, sabit sayılan okumalar). Okumalar API loguna da yazılır.
// Eldivenle kullanılabilsin: taraf seçimi ve ÖLÇ / DURDUR büyük düğmeler.

import { useEffect, useRef, useState } from 'react'
import type { SensorTestResult, SensorTestSide } from '@shared/types'
import { InfoButton, settingsFormStyles as styles } from '@/components/SettingsForm/SettingsForm'
import { useT } from '@/i18n'
import css from './SensorTestCard.module.css'

const INFO =
  'Bükümdeki geri esneme ölçümünün aynısı, aynı ayarlarla çalışır: ölçüm tarafındaki gövde geri çekilir, pnömatik uzar, sensör ' +
  'okunur (parçaya değmeden önceki okumalar ve ilk vuruş piki sayılmaz; art arda 5 okuma sabitlenince ölçüm biter), pnömatik geri ' +
  'çekilir, ölçüm sorunsuzsa gövde yerine döner. Hatalı ya da durdurulan denemede gövde geride bekler; sorunsuz bir denemeden sonra ' +
  'yerine döner. Parçayı sensörün önüne koyup ÖLÇ deyin — sonuçta parçanın çapı görünür. Tüm okumalar makine loguna da yazılır. ' +
  'Hidrolik motor çalışıyor olmalı; büküm, tahliye ya da başka bir test sürerken deneme yapılamaz.'

export default function SensorTestCard({ bendingActive }: { bendingActive: boolean }) {
  const t = useT()
  const [side, setSide] = useState<SensorTestSide>('Left')
  const [running, setRunning] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [result, setResult] = useState<SensorTestResult | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const startedAt = useRef(0)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setElapsed(Date.now() - startedAt.current), 200)
    return () => clearInterval(id)
  }, [running])

  async function run() {
    setErr(null)
    setResult(null)
    setRunning(true)
    startedAt.current = Date.now()
    setElapsed(0)
    try {
      const r = await window.corventa.bending.sensorTestRun(side)
      if (r.success || r.diagnostics) setResult(r)
      if (!r.success) setErr(r.error ?? t('Ölçüm yapılamadı'))
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setRunning(false)
      setStopping(false)
    }
  }

  async function stop() {
    setStopping(true)
    try {
      await window.corventa.bending.sensorTestStop()
    } catch {
      /* ölçüm isteği zaten dönecek */
    }
  }

  const d = result?.diagnostics ?? null
  const ok = result?.success === true
  const blocked = bendingActive ? t('Büküm devam ediyor — deneme yapılamaz.') : null

  return (
    <>
      {/* ── Sol sütun: taraf + ÖLÇ / DURDUR + sonuç ── */}
      <div className={styles.card}>
        <div className={css.head}>
          <span className={styles.sectionTitle}>{t('SENSÖR DENEMESİ')}</span>
          <InfoButton title={t('SENSÖR DENEMESİ')} text={t(INFO)} />
        </div>

        <span className={css.groupLabel}>{t('ÖLÇÜM SENSÖRÜ')}</span>
        <div className={css.sides}>
          {(['Left', 'Right'] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={css.sideBtn}
              data-on={side === s || undefined}
              disabled={running}
              onClick={() => setSide(s)}
            >
              {s === 'Left' ? t('SOL') : t('SAĞ')}
            </button>
          ))}
        </div>

        <div className={css.actions}>
          {running ? (
            <button type="button" className={`${styles.resetBtn} ${css.bigBtn}`} disabled={stopping} onClick={() => void stop()}>
              {stopping ? t('DURDURULUYOR…') : t('DURDUR')}
            </button>
          ) : (
            <button type="button" className={`${styles.saveBtn} ${css.bigBtn}`} disabled={!!blocked} onClick={() => void run()}>
              {t('ÖLÇ')}
            </button>
          )}
        </div>

        {running && (
          <p className={css.status} data-kind="run">
            {t('ÖLÇÜLÜYOR — gövde geri, pnömatik uzar, sensör okunur, pnömatik geri çekilir…')} {(elapsed / 1000).toFixed(1)} {t('sn')}
          </p>
        )}
        {!running && (err || blocked) && (
          <p className={css.status} data-kind="err">
            {err ?? blocked}
          </p>
        )}
        {!running && !err && !blocked && !result && <p className={css.status}>{t('Parçayı sensörün önüne koyun ve ÖLÇ deyin.')}</p>}

        {ok && result && (
          <div className={css.big}>
            <span className={css.bigLabel}>{t('PARÇA ÇAPI (Ø)')}</span>
            <span className={css.bigValue}>{fmt(result.diameterMm, 1)} mm</span>
          </div>
        )}
        {result && (
          <div className={css.cells}>
            <Cell label={t('SEHİM (H)')} value={ok ? `${fmt(result.sensorValueMm, 4)} mm` : '—'} />
            <Cell label={t('YARIÇAP (R)')} value={ok ? `${fmt(result.radiusMm, 2)} mm` : '—'} />
            <Cell label={t('YARIM GENİŞLİK (L)')} value={`${fmt(result.halfWidthMm, 1)} mm`} />
            <Cell label={t('OKUMA SÜRESİ')} value={result.measurementDurationMs != null ? `${(result.measurementDurationMs / 1000).toFixed(1)} ${t('sn')}` : '—'} />
            <Cell label={t('TOPLAM SÜRE')} value={result.totalDurationMs != null ? `${(result.totalDurationMs / 1000).toFixed(1)} ${t('sn')}` : '—'} />
            <Cell label={t('OKUMA SAYISI')} value={d ? String(d.samples.length) : '—'} />
          </div>
        )}
        {result && (
          <p className={css.note}>
            {t('Ayarlar: uzatma bekleme {a} ms · ölçüm süresi {b} ms · geri çekme {c} ms', {
              a: result.pneumaticExtendWaitMs ?? '—',
              b: result.sampleDurationMs ?? '—',
              c: result.pneumaticRetractWaitMs ?? '—',
            })}
          </p>
        )}
      </div>

      {/* ── Sağ sütun: okumalar (grafik + liste) ── */}
      <div className={styles.card} style={{ breakBefore: 'column' }}>
        <span className={styles.sectionTitle}>{t('OKUMALAR')}</span>
        {d ? (
          <>
            <p className={css.outcome} data-kind={ok ? 'ok' : 'err'}>
              {d.outcome}
              {d.mode === 'STABLE' &&
                ` · ${t('boştaki {b} · temas eşiği {c} · ±{t} pulse', { b: d.baselineRaw, c: d.contactMinPulses, t: d.tolerancePulses })}`}
            </p>
            <Chart d={d} />
            <div className={css.legend}>
              <span><i className={css.swatch} style={{ background: '#2563eb' }} />{t('Okuma (ham)')}</span>
              <span><i className={css.swatch} style={{ background: '#f59e0b' }} />{t('Temas başı')}</span>
              <span><i className={css.swatch} style={{ background: '#16a34a' }} />{t('Sabit sayılan')}</span>
            </div>
            <div className={css.samples}>
              {visibleSamples(d).map((i, k) =>
                i < 0 ? (
                  <span key={`gap${k}`} className={css.gap}>…</span>
                ) : (
                  <span
                    key={i}
                    className={css.sample}
                    data-contact={i === d.contactIndex || undefined}
                    data-stable={(d.stableFrom >= 0 && i >= d.stableFrom && i <= d.stableTo) || undefined}
                  >
                    {d.samples[i].ms}:{d.samples[i].raw}
                  </span>
                ),
              )}
            </div>
            <p className={css.note}>
              {t('Biçim ms:ham · turuncu = temas başı · yeşil = sabit sayılan (H bunların ortalaması)')}
              {d.samples.length > MAX_LIST &&
                ` · ${t('{n} okumanın {m} tanesi gösteriliyor, tamamı makine logunda', { n: d.samples.length, m: visibleSamples(d).filter((i) => i >= 0).length })}`}
            </p>
          </>
        ) : (
          <p className={css.status}>{running ? t('Ölçüm bitince okumalar burada görünür.') : t('Henüz deneme yapılmadı.')}</p>
        )}
      </div>
    </>
  )
}

const MAX_LIST = 72

/** Listede gösterilecek okumalar: az ise hepsi; çoksa ilk 6 + (…) + temastan 6 önce başlayıp sona kadar (en fazla MAX_LIST). -1 = boşluk */
function visibleSamples(d: NonNullable<SensorTestResult['diagnostics']>): number[] {
  const n = d.samples.length
  const all = Array.from({ length: n }, (_, i) => i)
  if (n <= MAX_LIST) return all
  const head = 6
  const tailCount = MAX_LIST - head
  const anchor = d.contactIndex >= 0 ? Math.max(head, d.contactIndex - 6) : n - tailCount
  const from = Math.max(head, Math.min(anchor, n - tailCount))
  const tail = all.slice(from, from + tailCount)
  const out = [...all.slice(0, head), -1, ...tail]
  if (tail.length > 0 && tail[tail.length - 1] < n - 1) out.push(-1)
  return out
}

function fmt(v: number | null | undefined, digits: number): string {
  return v == null || !Number.isFinite(v) ? '—' : v.toFixed(digits)
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className={css.cell}>
      <span className={css.cellLabel}>{label}</span>
      <span className={css.cellValue}>{value}</span>
    </div>
  )
}

function Chart({ d }: { d: NonNullable<SensorTestResult['diagnostics']> }) {
  const W = 480
  const H = 170
  const P = 8
  const s = d.samples
  if (s.length < 2) return null
  const xs = s.map((p) => p.ms)
  const ys = s.map((p) => p.raw)
  const ref = d.mode === 'STABLE' ? [d.baselineRaw, d.baselineRaw + d.contactMinPulses] : []
  const minY = Math.min(...ys, ...ref)
  const maxY = Math.max(...ys, ...ref)
  const spanY = Math.max(1, maxY - minY)
  const maxX = Math.max(1, xs[xs.length - 1])
  const x = (ms: number) => P + (ms / maxX) * (W - 2 * P)
  const y = (raw: number) => H - P - ((raw - minY) / spanY) * (H - 2 * P)
  const line = s.map((p) => `${x(p.ms).toFixed(1)},${y(p.raw).toFixed(1)}`).join(' ')
  const sf = d.stableFrom
  const st = d.stableTo
  return (
    <svg className={css.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden>
      {sf >= 0 && st >= sf && (
        <rect x={x(s[sf].ms) - 3} y={P} width={Math.max(6, x(s[st].ms) - x(s[sf].ms) + 6)} height={H - 2 * P} fill="#dcfce7" />
      )}
      {d.mode === 'STABLE' && (
        <>
          <line x1={P} x2={W - P} y1={y(d.baselineRaw)} y2={y(d.baselineRaw)} stroke="#9ca3af" strokeDasharray="4 4" />
          <line
            x1={P}
            x2={W - P}
            y1={y(d.baselineRaw + d.contactMinPulses)}
            y2={y(d.baselineRaw + d.contactMinPulses)}
            stroke="#f59e0b"
            strokeDasharray="4 4"
          />
        </>
      )}
      <polyline points={line} fill="none" stroke="#2563eb" strokeWidth={2} />
      {d.contactIndex >= 0 && d.contactIndex < s.length && (
        <circle cx={x(s[d.contactIndex].ms)} cy={y(s[d.contactIndex].raw)} r={5} fill="#f59e0b" />
      )}
      {sf >= 0 && s.slice(sf, st + 1).map((p, i) => <circle key={i} cx={x(p.ms)} cy={y(p.raw)} r={3.5} fill="#16a34a" />)}
    </svg>
  )
}
