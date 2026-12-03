// 2026-12-01 (kullanıcı) PROFİL BÜKÜM AYARLARI — profil başına sıkıştırma / rotasyon / yan dayama biçimi.
// Anahtarlar backend Core/Models/ProfileBend.Keys ile birebir aynı (boru alt tipiyle ayrı, L sağ/sol tek satır).

import type { BendingProfileId } from '@/store/bendingJobStore'

export type ClampMode = 'PRESSURE' | 'POSITION'
export type RotationMode = 'SWAP' | 'SINGLE'
export type SideSupportMode = 'AUTO' | 'FIXED'

/** İşin profil büküm ayarı anahtarı — bilinmiyorsa null (backend bugünkü davranışı kullanır) */
export function profileBendKeyOf(profileId: BendingProfileId | null | undefined, subType?: string | null): string | null {
  if (!profileId) return null
  if (profileId === 'l-right' || profileId === 'l-left') return 'l'
  if (profileId === 'circle') {
    const s = (subType ?? '').toUpperCase()
    return s === 'DIKISLI' || s === 'ETLI' ? `circle:${s}` : null
  }
  return profileId
}

export const CLAMP_EXTRA_MIN_MM = -5
export const CLAMP_EXTRA_MAX_MM = 20

// 2026-12-02 (kullanıcı) MALZEME GRUBU — backend Core/Models/MaterialGroup.Of ile birebir. Gruplu profilde sıkıştırma biçimini grup belirler
// (BOŞ = KONUM, DOLU = BASINÇLI; Admin > MALZEME (BOŞ / DOLU) AYARLARI). Diğer profiller grupsuz → profil ayarı.
export type MaterialGroupKey = 'HOLLOW' | 'SOLID'
export function materialGroupOf(profileKey: string | null | undefined): MaterialGroupKey | null {
  switch (profileKey) {
    case 'square-out': case 'square-in': case 'circle:DIKISLI': case 'circle:ETLI': return 'HOLLOW'
    case 'circle-filled': case 'square-filled': case 'i-single': return 'SOLID'
    default: return null
  }
}
