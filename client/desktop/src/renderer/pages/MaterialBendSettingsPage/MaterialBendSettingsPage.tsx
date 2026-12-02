// MALZEME (BOŞ / DOLU) BÜKÜM AYARLARI (2026-12-02, kullanıcı) — büküm tipi (DAİRESEL / ÇOK AÇILI / SERPANTİN / SIVAMA) × malzeme grubu
// (BOŞ: kutu / boru · DOLU: dolu mil / dolu kare / lama). BOŞ her zaman KONUM (basınçsız) sıkıştırılır → EK mm; DOLU her zaman BASINÇLI →
// basınç (bar). Dairesel + çok açılıda boşluk alma mesafe / basınç / ilk paso. Boş bırakılan değer = bugünkü makine ayarı (gri yazılır).
// Kaynak DataApi /api/material-bend-settings (kayıt SERVICEMAN+). Büküm başında karar verilir ve işe yazılır. Eldiven: büyük düğmeler + numpad.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { MaterialBendSettingRow, MaterialBendValues, MaterialGroupKey, MaterialMethod } from '@shared/types'
import NumpadModal from '@/components/NumpadModal/NumpadModal'
import { InfoButton, SettingsPageShell, settingsFormStyles as fs } from '@/components/SettingsForm/SettingsForm'
import { CLAMP_EXTRA_MAX_MM, CLAMP_EXTRA_MIN_MM } from '@/constants/profileBend'
import { tp, useT } from '@/i18n'
import css from './MaterialBendSettingsPage.module.css'

const METHODS: [MaterialMethod, string][] = [['CIRCULAR', 'DAİRESEL'], ['ARC', 'ÇOK AÇILI'], ['SERPANTIN', 'SERPANTİN'], ['SIVAMA', 'SIVAMA']]
const GROUPS: [MaterialGroupKey, string, string][] = [
  ['HOLLOW', 'BOŞ', 'Kare / dikdörtgen kutu, dikişli / etli boru — her zaman KONUM (basınçsız) sıkıştırma.'],
  ['SOLID', 'DOLU', 'Dolu mil, dolu kare, lama — her zaman BASINÇLI sıkıştırma.'],
]

type Key = keyof MaterialBendValues
interface FieldDef { key: Key; label: string; unit: string; min: number; max: number; integer?: boolean; negative?: boolean }
const CLAMP_EXTRA: FieldDef = { key: 'clampExtraMm', label: 'SIKIŞTIRMA EK MESAFE', unit: 'mm', min: CLAMP_EXTRA_MIN_MM, max: CLAMP_EXTRA_MAX_MM, negative: true }
const CLAMP_BAR: FieldDef = { key: 'clampPressureBar', label: 'SIKIŞTIRMA BASINCI', unit: 'bar', min: 1, max: 250, integer: true }
const SLACK: FieldDef[] = [
  { key: 'slackDistanceMm', label: 'BOŞLUK ALMA MESAFESİ', unit: 'mm', min: 0, max: 10 },
  { key: 'slackPressureBar', label: 'BOŞLUK ALMA BASINCI', unit: 'bar', min: 0, max: 300, integer: true },
  { key: 'adaptiveInitialSlackDistanceMm', label: 'İLK PASO BOŞLUK ALMA', unit: 'mm', min: 0, max: 10 },
]

const INFO =
  'Malzeme grubu profilden gelir. BOŞ (kare / dikdörtgen kutu, dikişli / etli boru) her zaman KONUM ile sıkıştırılır: üst top hesaplanan ' +
  'temas konumu + EK mm kadar gider, basınç aranmaz. DOLU (dolu mil, dolu kare, lama) her zaman BASINÇLI sıkıştırılır. Bu iki gruptaki ' +
  'profillerde profil ayarındaki sıkıştırma seçimi kullanılmaz. Dairesel ve çok açılıda boşluk alma değerleri de gruba göre ayrıdır ' +
  '(geri esneme düzeltmesi, elle düzeltme ve DEVAM ET aynı değerleri kullanır). Boşluk alma basıncı sadece mesafe 0 iken kullanılır. ' +
  'Serpantin ve sıvamada boşluk alma yoktur. Boş bırakılan değer = bugünkü makine ayarı (gri). Diğer profiller (IPN, HEB, UPN, köşebent, ' +
  'T, özel kesit) profil ayarına göre bükülür. Değişiklik bir sonraki bükümde geçerli olur.'

type Row = MaterialBendSettingRow
const rowKey = (r: { method: string; materialGroup: string }) => `${r.method}/${r.materialGroup}`
const KEYS: Key[] = ['clampPressureBar', 'clampExtraMm', 'slackDistanceMm', 'slackPressureBar', 'adaptiveInitialSlackDistanceMm']
const sameRow = (a: Row, b: Row) => KEYS.every((k) => (a[k] ?? null) === (b[k] ?? null))

export default function MaterialBendSettingsPage() {
  const t = useT()
  const navigate = useNavigate()
  const [rows0, setRows0] = useState<Row[] | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [method, setMethod] = useState<MaterialMethod>('CIRCULAR')
  const [err, setErr] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [edit, setEdit] = useState<{ row: Row; f: FieldDef } | null>(null)

  const load = useCallback(async () => {
    setErr(null)
    try {
      const r = await window.corventa.settings.getMaterialBend()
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
    () => (rows0 ? rows.filter((r) => { const o = rows0.find((x) => rowKey(x) === rowKey(r)); return !o || !sameRow(o, r) }) : []),
    [rows, rows0],
  )

  function patch(r: Row, p: Partial<MaterialBendValues>) {
    setMsg(null)
    setRows((list) => list.map((x) => (rowKey(x) === rowKey(r) ? { ...x, ...p } : x)))
  }

  async function save() {
    if (!changed.length) return
    setSaving(true)
    setErr(null)
    setMsg(null)
    try {
      const r = await window.corventa.settings.saveMaterialBend(changed)
      setRows0(r)
      setRows(r)
      setMsg(t('Kaydedildi — bir sonraki bükümde geçerli.'))
    } catch (e) {
      setErr(tp(e instanceof Error ? e.message : String(e)))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingsPageShell
      title={t('MALZEME (BOŞ / DOLU) AYARLARI')}
      onBack={() => navigate(-1)}
      footer={
        <div className={css.footer}>
          <span className={css.status} data-kind={err ? 'err' : msg ? 'ok' : undefined}>
            {err ?? msg ?? (changed.length ? t('{n} satırda değişiklik', { n: changed.length }) : t('Değişiklik yok'))}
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
          <span className={fs.sectionTitle}>{t('BÜKÜM TİPİ VE MALZEMEYE GÖRE')}</span>
          <InfoButton title={t('MALZEME (BOŞ / DOLU) AYARLARI')} text={t(INFO)} />
        </div>
        <div className={css.tabs}>
          {METHODS.map(([m, label]) => {
            const dirty = changed.some((c) => c.method === m)
            return (
              <button key={m} type="button" className={css.tab} data-on={method === m || undefined} onClick={() => setMethod(m)}>
                {t(label)}{dirty ? ' •' : ''}
              </button>
            )
          })}
        </div>
        {!rows0 && !err && <p className={css.status}>{t('Yükleniyor…')}</p>}
        {rows0 && (
          <div className={css.groups}>
            {GROUPS.map(([g, label, note]) => {
              const r = rows.find((x) => x.method === method && x.materialGroup === g)
              if (!r) return <div key={g} />
              const o = rows0.find((x) => rowKey(x) === rowKey(r))
              const fields = [g === 'HOLLOW' ? CLAMP_EXTRA : CLAMP_BAR, ...(r.hasSlack ? SLACK : [])]
              return (
                <div key={g} className={css.group}>
                  <span className={css.groupTitle}>{t(label)}</span>
                  <span className={css.groupNote}>{t(note)}</span>
                  {fields.map((f) => {
                    const v = r[f.key]
                    const d = r.defaults?.[f.key] ?? (f.key === 'clampExtraMm' ? null : undefined)
                    const dirty = (o?.[f.key] ?? null) !== (v ?? null)
                    const shown = v != null
                      ? `${f.key === 'clampExtraMm' && v > 0 ? '+' : ''}${fmt(v)} ${f.unit}`
                      : f.key === 'clampExtraMm'
                        ? t('AYAR: PROFİL EK MM')
                        : d != null ? t('AYAR: {v}', { v: `${fmt(d)} ${f.unit}` }) : t('AYAR')
                    return (
                      <div key={f.key} className={css.field} data-changed={dirty || undefined}>
                        <span className={css.label}>{t(f.label)}</span>
                        <div className={css.ctrl}>
                          <button type="button" className={`${fs.valueBtn} ${css.value}`} data-default={v == null || undefined} onClick={() => setEdit({ row: r, f })}>
                            {shown}
                          </button>
                          <button type="button" className={`${fs.resetBtn} ${css.clear}`} disabled={v == null} onClick={() => patch(r, { [f.key]: null })}>
                            {t('AYAR')}
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {edit && (
        <NumpadModal
          fieldLabel={`${t(METHODS.find(([m]) => m === edit.row.method)?.[1] ?? '')} · ${t(edit.row.materialGroup === 'HOLLOW' ? 'BOŞ' : 'DOLU')} · ${t(edit.f.label)} (${edit.f.unit})`}
          initialValue={edit.row[edit.f.key] != null ? String(edit.row[edit.f.key]) : ''}
          allowNegative={!!edit.f.negative}
          onConfirm={(raw) => {
            const n = Number(String(raw).replace(',', '.'))
            if (!Number.isFinite(n) || n < edit.f.min || n > edit.f.max) {
              setErr(t('{label}: {a} … {b} {u} olmalı', { label: t(edit.f.label), a: edit.f.min, b: edit.f.max, u: edit.f.unit }))
              return
            }
            setErr(null)
            patch(edit.row, { [edit.f.key]: edit.f.integer ? Math.round(n) : Math.round(n * 1000) / 1000 })
          }}
          onClose={() => setEdit(null)}
        />
      )}
    </SettingsPageShell>
  )
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000).replace('.', ',')
}
