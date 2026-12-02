// 2026-12-02 — DEMO: MALZEME (BOŞ / DOLU) BÜKÜM AYARLARI (DataApi /api/material-bend-settings) — bellekte
import type { MaterialBendSettingRow, MaterialGroupKey, MaterialMethod } from '@shared'

const METHODS: MaterialMethod[] = ['CIRCULAR', 'ARC', 'SERPANTIN', 'SIVAMA']
const GROUPS: MaterialGroupKey[] = ['HOLLOW', 'SOLID']
const saved = new Map<string, MaterialBendSettingRow>()
const key = (m: string, g: string) => `${m}/${g}`

function row(m: MaterialMethod, g: MaterialGroupKey): MaterialBendSettingRow {
  const slack = m === 'CIRCULAR' || m === 'ARC'
  const s = saved.get(key(m, g))
  return {
    method: m, materialGroup: g, hasSlack: slack,
    clampPressureBar: g === 'SOLID' ? s?.clampPressureBar ?? null : null,
    clampExtraMm: g === 'HOLLOW' ? s?.clampExtraMm ?? null : null,
    slackDistanceMm: slack ? s?.slackDistanceMm ?? null : null,
    slackPressureBar: slack ? s?.slackPressureBar ?? null : null,
    adaptiveInitialSlackDistanceMm: slack ? s?.adaptiveInitialSlackDistanceMm ?? null : null,
    defaults: { clampPressureBar: 150, clampExtraMm: null, slackDistanceMm: slack ? 0.1 : null, slackPressureBar: slack ? 157 : null, adaptiveInitialSlackDistanceMm: null },
    saved: !!s, updatedAt: s?.updatedAt ?? null, updatedBy: s ? 'demo' : null,
  }
}

export function demoMaterialBend(method: string, body: unknown): unknown {
  if (method === 'PUT' && Array.isArray(body)) {
    for (const r of body as Partial<MaterialBendSettingRow>[]) {
      if (!r.method || !METHODS.includes(r.method) || !r.materialGroup || !GROUPS.includes(r.materialGroup)) continue
      saved.set(key(r.method, r.materialGroup), { ...row(r.method, r.materialGroup), ...r, saved: true, updatedAt: new Date().toISOString() } as MaterialBendSettingRow)
    }
  }
  return METHODS.flatMap((m) => GROUPS.map((g) => row(m, g)))
}
