// Sistem yardımcı IPC handler'ları — PDF açma vb.

import { app, ipcMain, shell } from 'electron'
import { spawn } from 'child_process'
import { existsSync } from 'fs'
import { readFile } from 'fs/promises'
import { join } from 'path'

import { IS_DEMO } from '@main/demo/DemoMachine'
import { changeDemoZoom, currentDemoZoomPercent, demoWindowFitActive } from '@main/demo/demoWindow'
import { childLogger } from '@main/lib/logger'
import { connectivityService } from '@main/services/connectivity/ConnectivityService'
import { engineApi } from '@main/services/engine-api/EngineApiClient'
import { dataApi } from '@main/services/data-api/DataApiClient'
import { getAuthUser } from '@main/services/auth/authSession'
import { connectionManager } from '@main/services/ConnectionManager'
import { Ipc } from '@shared'

const log = childLogger('ipc:system')

const USER_GUIDE_FILENAME = 'CORVENTA_MIDI_USER_GUIDE.pdf'

/**
 * Kullanım kitabı PDF dosyasının diskteki yolunu döndürür.
 * - Geliştirme: <repo>/client/desktop/resources/CORVENTA_MIDI_USER_GUIDE.pdf
 * - Paketlenmiş: process.resourcesPath/CORVENTA_MIDI_USER_GUIDE.pdf (extraResources)
 */
function resolveUserGuidePath(): string {
  if (app.isPackaged) {
    return join(process.resourcesPath, USER_GUIDE_FILENAME)
  }
  // electron-vite dev modunda __dirname = out/main; resources kardeş klasör
  return join(__dirname, '..', '..', 'resources', USER_GUIDE_FILENAME)
}

export function registerSystemHandlers(): void {
  // Demo modu mu? (CORVENTA_DEMO=1) — demoya özel ekranlar (tahliye) bununla açılır
  ipcMain.handle(Ipc.IpcInvoke.SystemIsDemo, async () => IS_DEMO)

  // 2026-11-05 — demo pencere boyutu (başka PC'de büyük/küçük görünürse). Demo pencere modu değilse null.
  ipcMain.handle(Ipc.IpcInvoke.DemoWindowZoom, async (_evt, action?: string) => {
    if (!demoWindowFitActive()) return null
    if (action === 'in' || action === 'out' || action === 'reset') return changeDemoZoom(action)
    return currentDemoZoomPercent()
  })

  // 2026-11-20 — PC KAPAT / YENİDEN BAŞLAT (hızlı menü). Demo / geliştirme (paketsiz) → çalıştırılmaz (simulated).
  ipcMain.handle(Ipc.IpcInvoke.SystemPcPower, async (_evt, power: unknown, force: unknown, forceReason: unknown) => {
    if (power !== 'restart' && power !== 'shutdown') return { ok: false, error: 'Geçersiz işlem' }
    // 2026-11-30 GÜVENLİ KAPATMA: büküm / tahliye / test / hareket sürerken bilgisayar kapatılmaz (UI dışından çağrılsa da).
    // Backend'e ulaşılamazsa (çalışmıyor → makine komut almıyor) izin verilir.
    if (force === true) {
      // 2026-11-30 (kullanıcı): ZORLA KAPATMA'yı kim yaptıysa DB'ye kaydedilir (Hata Kayıtları, tür ForcedShutdown) + ana süreç logu.
      // Kayıt yazılamazsa (DataApi yok) kapatma engellenmez — iz ana süreç logunda kalır.
      const u = getAuthUser()
      const who = u ? `${u.username} / ${u.displayName} (${u.role})` : 'OTURUM YOK'
      const why = typeof forceReason === 'string' && forceReason.trim() ? forceReason.trim().slice(0, 1200) : '-'
      const reason = `ZORLA ${power === 'shutdown' ? 'KAPATMA' : 'YENİDEN BAŞLATMA'} — kullanıcı: ${who} — gönye / makine kontrolü atlandı — ekrandaki durum: ${why}`
      log.warn('PC power ZORLA — makine kontrolü atlandı (operatör onayı)', { power, user: who, why })
      let stateJson = '{}'
      try { stateJson = JSON.stringify(connectionManager.getLatestState() ?? {}) } catch { /* yok */ }
      try {
        const r = await dataApi.createErrorSnapshot({ capturedAt: new Date().toISOString(), triggerType: 'ForcedShutdown', severity: 'warning', reason, machineStateJson: stateJson })
        log.warn('ZORLA KAPATMA kaydedildi', { id: r?.id })
      } catch (err) {
        log.error('ZORLA KAPATMA DB kaydı yazılamadı — sadece bu logda', { error: (err as Error).message, reason })
      }
    }
    else try {
      const chk = await engineApi.shutdownCheck()
      if (chk && chk.canShutdown === false) {
        log.warn('PC power reddedildi — makine meşgul', { power, busy: chk.busy })
        return { ok: false, error: `KAPATILAMAZ: ${chk.busy.join(' · ')}` }
      }
    } catch (err) {
      log.warn('PC power — kapatma kontrolü yapılamadı (backend yok), devam', { error: (err as Error).message })
    }
    // Demo / geliştirme (paketsiz): kontrol ve ZORLA kaydı yukarıda gerçekten yapılır, bilgisayar kapatılmaz
    if (IS_DEMO || !app.isPackaged || process.platform !== 'win32') {
      log.info('pc power simulated', { power, demo: IS_DEMO, packaged: app.isPackaged })
      return { ok: true, simulated: true }
    }
    try {
      log.warn('PC power', { power })
      const child = spawn('shutdown', [power === 'shutdown' ? '/s' : '/r', '/t', '0'], { detached: true, stdio: 'ignore', windowsHide: true })
      child.unref()
      return { ok: true }
    } catch (err) {
      return { ok: false, error: (err as Error).message }
    }
  })

  // İnternet erişimi (EXCEL 37) — son bilinen durum / şimdi kontrol et (Google generate_204)
  ipcMain.handle(Ipc.IpcInvoke.SystemGetInternetStatus, async () => connectivityService.getStatus())
  ipcMain.handle(Ipc.IpcInvoke.SystemCheckInternetNow, async () => connectivityService.checkNow())

  // Kılavuzu uygulama İÇİNDE göstermek için dosya içeriği (renderer blob URL ile PDF görüntüleyicide açar)
  ipcMain.handle(Ipc.IpcInvoke.ReadUserGuide, async () => {
    const pdfPath = resolveUserGuidePath()
    if (!existsSync(pdfPath)) {
      log.warn('user guide PDF not found', { pdfPath })
      return { ok: false, error: `PDF bulunamadı: ${pdfPath}` }
    }
    try {
      return { ok: true, data: new Uint8Array(await readFile(pdfPath)) }
    } catch (err) {
      return { ok: false, error: (err as Error).message }
    }
  })

  ipcMain.handle(Ipc.IpcInvoke.OpenUserGuide, async () => {
    const pdfPath = resolveUserGuidePath()

    if (!existsSync(pdfPath)) {
      log.warn('user guide PDF not found', { pdfPath })
      return { ok: false, error: `PDF bulunamadı: ${pdfPath}` }
    }

    try {
      const errorMessage = await shell.openPath(pdfPath)
      if (errorMessage) {
        log.error('shell.openPath failed', { pdfPath, errorMessage })
        return { ok: false, error: errorMessage }
      }
      log.info('user guide opened', { pdfPath })
      return { ok: true }
    } catch (err) {
      const msg = (err as Error).message
      log.error('open user guide threw', { error: msg })
      return { ok: false, error: msg }
    }
  })
}
