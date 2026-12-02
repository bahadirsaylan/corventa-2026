// PROFİL BÜKÜM AYARLARI (2026-12-01, kullanıcı) — profil başına sıkıştırma (BASINÇLI / KONUM + ek mm), rotasyon
// (TOP DEĞİŞİMLİ / TEK ROTASYON) ve yan dayama (OTOMATİK / SABİT). Kaynak DataApi /api/profile-bend-settings (kayıt SERVICEMAN+).
// Admin Ayarları formundan AYRI küçük sayfa — makine ayarları formunu büyütmez. Büküm başında karar verilir ve işe yazılır;
// çalışan iş bu sayfadaki değişiklikten etkilenmez. Kısa parça kuralı (Admin > BÜKÜM > KISA PARÇA) tek rotasyonu zorlayabilir.
// Eldiven: tüm seçimler büyük segment düğmeler; ek mm sayısal tuş takımıyla. 750 px üst alana kaydırmasız (sayfalı).

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ProfileBendSettingRow } from '@shared/types'
import NumpadModal from '@/components/NumpadModal/NumpadModal'
import { InfoButton, SettingsPageShell, settingsFormStyles as fs } from '@/components/SettingsForm/SettingsForm'
import { CLAMP_EXTRA_MAX_MM, CLAMP_EXTRA_MIN_MM, materialGroupOf } from '@/constants/profileBend'
import { tp, useT } from '@/i18n'
import css from './ProfileBendSettingsPage.module.css'

const PER_PAGE = 7

const INFO =
  'Her profil için büküm biçimi. SIKIŞTIRMA: BASINÇLI = bugünkü (üst top temas + basınç). KONUM = basınçsız: üst top hesaplanan temas ' +
  'konumu + EK mm kadar gidip durur, basınç aranmaz (güvenlik sınırı: Admin > SIKIŞTIRMA > KONUM SIKIŞTIRMA BASINÇ SINIRI). ' +
  'ROTASYON (dairesel): TOP DEĞİŞİMLİ = bugünkü (kısa + uzun rotasyon, aradaki vals değişimi). TEK ROTASYON = her pasoda aktif top ' +
  'basılıyken parça tek seferde diğer uca; geri esneme düzeltmesi ve elle düzeltme de aynı. Parça boyu kısa parça sınırından kısaysa ' +
  'her durumda TEK ROTASYON. YAN DAYAMA (dairesel + çok açılı): OTOMATİK = bugünkü. SABİT = sıkıştırmadan önce tüm yan dayamalar ' +
  'konuma gelir, büküm boyunca hareket etmez; ölçümde sadece gövde gidip gelir. Değişiklik bir sonraki bükümde geçerli olur. ' +
  'MALZEME (BOŞ / DOLU) AYARLARI açıkken kutu / boru her zaman KONUM, dolu mil / dolu kare / lama her zaman BASINÇLI sıkıştırılır; ' +
  'bu profillerde EK mm sadece malzeme sayfasında boş bırakılırsa kullanılır.'

type Row = ProfileBendSettingRow
const same = (a: Row, b: Row) =>
  a.clampMode === b.clampMode && a.clampExtraMm === b.clampExtraMm && a.rotationMode === b.rotationMode && a.sideSupportMode === b.sideSupportMode

export default function ProfileBendSettingsPage() {
  const t = useT()
  const navigate = useNavigate()
  const [rows0, setRows0] = useState<Row[] | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [page, setPage] = useState(0)
  const [err, setErr] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [editExtra, setEditExtra] = useState<string | null>(null)
  // 2026-12-02 (kullanıcı): MALZEME (BOŞ / DOLU) açıkken gruplu profilin sıkıştırmasını grup belirler (BOŞ = KONUM, DOLU = BASINÇLI)
  const [materialOn, setMaterialOn] = useState(true)
  useEffect(() => {
    window.corventa.settings.getMachine()
      .then((m) => setMaterialOn((m as { materialGroupSettingsEnabled?: boolean }).materialGroupSettingsEnabled !== false))
      .catch(() => undefined)
  }, [])

  const load = useCallback(async () => {
    setErr(null)
    try {
      const r = await window.corventa.settings.getProfileBend()
      setRows0(r)
      setRows(r)
    } catch (e) {
      setErr(tp(e instanceof Error ? e.message : String(e)))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const changed = useMemo(
    () => (rows0 ? rows.filter((r) => { const o = rows0.find((x) => x.profileKey === r.profileKey); return !o || !same(o, r) }) : []),
    [rows, rows0],
  )
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE))
  const visible = rows.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE)

  function patch(key: string, p: Partial<Row>) {
    setMsg(null)
    setRows((list) => list.map((r) => (r.profileKey === key ? { ...r, ...p } : r)))
  }

  async function save() {
    if (!changed.length) return
    setSaving(true)
    setErr(null)
    setMsg(null)
    try {
      const r = await window.corventa.settings.saveProfileBend(changed)
      setRows0(r)
      setRows(r)
      setMsg(t('Kaydedildi — bir sonraki bükümde geçerli.'))
    } catch (e) {
      setErr(tp(e instanceof Error ? e.message : String(e)))
    } finally {
      setSaving(false)
    }
  }

  const editing = editExtra ? rows.find((r) => r.profileKey === editExtra) : null

  return (
    <SettingsPageShell
      title={t('PROFİL BÜKÜM AYARLARI')}
      onBack={() => navigate(-1)}
      footer={
        <div className={css.footer}>
          {pages > 1 && (
            <div className={css.pager}>
              <button type="button" className={css.pageBtn} disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label={t('Önceki')}>
                ‹
              </button>
              <span className={css.pageText}>{t('SAYFA {a} / {b}', { a: page + 1, b: pages })}</span>
              <button type="button" className={css.pageBtn} disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} aria-label={t('Sonraki')}>
                ›
              </button>
            </div>
          )}
          <span className={css.status} data-kind={err ? 'err' : msg ? 'ok' : undefined}>
            {err ?? msg ?? (changed.length ? t('{n} profilde değişiklik', { n: changed.length }) : t('Değişiklik yok'))}
          </span>
          <button type="button" className={fs.resetBtn} disabled={!changed.length || saving} onClick={() => rows0 && setRows(rows0)}>
            {t('GERİ AL')}
          </button>
          <button type="button" className={fs.saveBtn} disabled={!changed.length || saving} onClick={() => void save()}>
            {saving ? t('KAYDEDİLİYOR…') : t('KAYDET')}
          </button>
        </div>
      }
    >
      <div className={fs.card}>
        <div className={css.head}>
          <span className={fs.sectionTitle}>{t('PROFİL BAŞINA BÜKÜM BİÇİMİ')}</span>
          <InfoButton title={t('PROFİL BÜKÜM AYARLARI')} text={t(INFO)} />
        </div>
        {!rows0 && !err && <p className={css.status}>{t('Yükleniyor…')}</p>}
        {rows0 && (
          <>
            <div className={`${css.row} ${css.colHead}`}>
              <span>{t('PROFİL')}</span>
              <span>{t('SIKIŞTIRMA')}</span>
              <span>{t('EK')}</span>
              <span>{t('ROTASYON')}</span>
              <span>{t('YAN DAYAMA')}</span>
            </div>
            {visible.map((r) => {
              const o = rows0.find((x) => x.profileKey === r.profileKey)
              const dirty = !o || !same(o, r)
              const grp = materialOn ? materialGroupOf(r.profileKey) : null
              const pos = grp ? grp === 'HOLLOW' : r.clampMode === 'POSITION'
              return (
                <div key={r.profileKey} className={css.row} data-changed={dirty || undefined}>
                  <span className={css.name}>{t(r.label)}</span>
                  {grp ? (
                    // gruplu profil: sıkıştırma biçimi MALZEME (BOŞ / DOLU) AYARLARI'ndan
                    <span className={css.group}>{grp === 'HOLLOW' ? t('BOŞ → KONUM') : t('DOLU → BASINÇLI')}<small>{t('MALZEME AYARI')}</small></span>
                  ) : (
                    <Seg
                      value={r.clampMode}
                      options={[['PRESSURE', t('BASINÇLI')], ['POSITION', t('KONUM')]]}
                      onChange={(v) => patch(r.profileKey, { clampMode: v as Row['clampMode'] })}
                    />
                  )}
                  <button type="button" className={`${fs.valueBtn} ${css.extra}`} disabled={!pos} onClick={() => setEditExtra(r.profileKey)}>
                    {pos ? `${r.clampExtraMm > 0 ? '+' : ''}${fmt(r.clampExtraMm)} mm` : '—'}
                  </button>
                  <Seg
                    value={r.rotationMode}
                    options={[['SWAP', t('TOP DEĞİŞİMLİ')], ['SINGLE', t('TEK ROTASYON')]]}
                    onChange={(v) => patch(r.profileKey, { rotationMode: v as Row['rotationMode'] })}
                  />
                  <Seg
                    value={r.sideSupportMode}
                    options={[['AUTO', t('OTOMATİK')], ['FIXED', t('SABİT')]]}
                    onChange={(v) => patch(r.profileKey, { sideSupportMode: v as Row['sideSupportMode'] })}
                  />
                </div>
              )
            })}
          </>
        )}
      </div>


      {editing && (
        <NumpadModal
          fieldLabel={`${t(editing.label)} · ${t('SIKIŞTIRMA EK')} (mm)`}
          initialValue={String(editing.clampExtraMm)}
          allowNegative
          onConfirm={(raw) => {
            const n = Number(String(raw).replace(',', '.'))
            if (!Number.isFinite(n) || n < CLAMP_EXTRA_MIN_MM || n > CLAMP_EXTRA_MAX_MM) {
              setErr(t('Ek mesafe {a} … {b} mm olmalı', { a: CLAMP_EXTRA_MIN_MM, b: CLAMP_EXTRA_MAX_MM }))
              return
            }
            setErr(null)
            patch(editing.profileKey, { clampExtraMm: Math.round(n * 100) / 100 })
          }}
          onClose={() => setEditExtra(null)}
        />
      )}
    </SettingsPageShell>
  )
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, '')
}

function Seg({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className={`${fs.segmented} ${css.seg}`}>
      {options.map(([v, label]) => (
        <button key={v} type="button" className={`${fs.segBtn} ${css.segBtn}`} data-on={value === v || undefined} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  )
}
