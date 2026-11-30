// window.corventa.system.* — sistem yardımcıları (PDF açma vb.).

import { ipcRenderer } from 'electron'

import { Ipc, type InternetStatus } from '@shared'

export interface OpenUserGuideResult {
  ok: boolean
  error?: string
}

export const systemApi = {
  openUserGuide: (): Promise<OpenUserGuideResult> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.OpenUserGuide),

  // Kılavuz PDF içeriği — uygulama içi görüntüleyici için
  readUserGuide: (): Promise<{ ok: boolean; data?: Uint8Array; error?: string }> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.ReadUserGuide),

  // Demo modu (CORVENTA_DEMO=1) açık mı
  isDemo: (): Promise<boolean> => ipcRenderer.invoke(Ipc.IpcInvoke.SystemIsDemo),

  // Demo pencere boyutu: 'in' / 'out' / 'reset' / (boş = sadece oku) → yüzde (ör. 45); demo pencere modu değilse null
  demoZoom: (action?: 'in' | 'out' | 'reset'): Promise<number | null> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.DemoWindowZoom, action),

  // İnternet erişimi (EXCEL 37) — son durum / hemen kontrol (değişimler events.onInternetStatusChanged ile gelir)
  // 2026-11-20 — PC KAPAT / YENİDEN BAŞLAT (sadece paketli + demo değil; aksi halde simulated: true)
  // 2026-11-30: force = ZORLA KAPAT (makine meşgul / arızalı olsa da — operatör iki kez onaylar)
  // forceReason: zorla kapatmada ekranda görünen engeller / arızalar (kayda yazılır)
  pcPower: (power: 'restart' | 'shutdown', force?: boolean, forceReason?: string): Promise<{ ok: boolean; simulated?: boolean; error?: string }> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.SystemPcPower, power, force === true, typeof forceReason === 'string' ? forceReason : ''),

  getInternetStatus: (): Promise<InternetStatus> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.SystemGetInternetStatus),
  checkInternetNow: (): Promise<InternetStatus> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.SystemCheckInternetNow),

  // 2026-09-04 — Kiosk mode gizli cikis. Renderer 5-tap / 5sn uzun basis tetikleyicisi cagirir.
  // Main ADMIN+ oturum yoksa reddeder (ok: false).
  exitKiosk: (): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('kiosk:exit'),
}

export type SystemApi = typeof systemApi
