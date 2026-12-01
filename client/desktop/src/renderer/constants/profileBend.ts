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
