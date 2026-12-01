// 2026-12-01 — DEMO: PROFİL BÜKÜM AYARLARI (DataApi /api/profile-bend-settings) — bellekte
import type { ProfileBendSettingRow } from '@shared'

const KEYS: [string, string][] = [
  ['square-out', 'KARE KUTU'], ['square-in', 'DİKDÖRTGEN KUTU'], ['circle:DIKISLI', 'DİKİŞLİ BORU'], ['circle:ETLI', 'ETLİ BORU'],
  ['circle-filled', 'DOLU MİL'], ['square-filled', 'DOLU KARE'], ['i-single', 'LAMA'], ['i-bar', 'IPN'], ['h-bar', 'HEB'],
  ['c-channel', 'UPN'], ['l', 'KÖŞEBENT (L)'], ['t-bar', 'T PROFİL'], ['custom', 'ÖZEL KESİT'],
]
const saved = new Map<string, ProfileBendSettingRow>()

function list(): ProfileBendSettingRow[] {
  return KEYS.map(([k, label]) => saved.get(k) ?? { profileKey: k, label, clampMode: 'PRESSURE', clampExtraMm: 0, rotationMode: 'SWAP', sideSupportMode: 'AUTO', saved: false })
}

export function demoProfileBend(method: string, body: unknown): unknown {
  if (method === 'PUT' && Array.isArray(body)) {
    for (const r of body as Partial<ProfileBendSettingRow>[]) {
      const label = KEYS.find(([k]) => k === r.profileKey)?.[1]
      if (!label || !r.profileKey) continue
      saved.set(r.profileKey, {
        profileKey: r.profileKey, label,
        clampMode: r.clampMode === 'POSITION' ? 'POSITION' : 'PRESSURE',
        clampExtraMm: Number(r.clampExtraMm ?? 0) || 0,
        rotationMode: r.rotationMode === 'SINGLE' ? 'SINGLE' : 'SWAP',
        sideSupportMode: r.sideSupportMode === 'FIXED' ? 'FIXED' : 'AUTO',
        saved: true, updatedAt: new Date().toISOString(), updatedBy: 'demo',
      })
    }
  }
  return list()
}
