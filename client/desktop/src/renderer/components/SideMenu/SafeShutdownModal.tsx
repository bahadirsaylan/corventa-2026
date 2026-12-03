// GÜVENLİ KAPATMA (2026-11-30, kullanıcı: "end pc kapatılmak istenirse önce hidrolik motor vs. kontrol edecek bir sorun var mı, yoksa
// gönyeye almaya çalışacak; gönye alındıktan sonra hidrolik motor, fan, alarm vs. kapatılıp güvenli bir shutdown yapılacak").
// Adımlar: 1 KONTROL (backend /api/machine/shutdown-check) → 2 HİDROLİK MOTOR (kapalıysa çalıştır, hazır olunca 3 sn) →
// 3 GÖNYE (mevcut güvenli gönye ucu; "engel yok" onayı gerekirse sorulur) → 4 MOTOR / FAN / ALARM KAPAT → 5 BİLGİSAYAR KAPANIR.
// Meşgulken (büküm, tahliye, test, hareket) kapatma yok; arıza varken (acil stop, faz, termik, PLC yok) gönyesiz güvenli kapatma.
// Ayar SafeShutdownGonyeEnabled kapalı → gönye atlanır. Yeniden başlatma da aynı akış. Eldivenle kullanılabilsin: büyük düğmeler.

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ShutdownCheck } from '@shared/types'
import { Icon } from '@/components/Icon'
import { tp, useT } from '@/i18n'
import { useMachineStateStore } from '@/stores/machineStateStore'
import { SideMenuIcon } from './SideMenuIcons'
import styles from './SafeShutdownModal.module.css'

type Power = 'restart' | 'shutdown'
type StepKey = 'check' | 'motorOn' | 'gonye' | 'off' | 'power'
type StepState = 'wait' | 'run' | 'ok' | 'skip' | 'err'
type Phase = 'checking' | 'ready' | 'running' | 'confirmObstacle' | 'confirmForce' | 'failed' | 'done'

const STEP_LABEL: Record<StepKey, string> = {
  check: 'SORUN KONTROLÜ',
  motorOn: 'HİDROLİK MOTOR',
  gonye: 'GÖNYE',
  off: 'MOTOR / FAN / ALARM KAPAT',
  power: 'BİLGİSAYAR',
}
const ORDER: StepKey[] = ['check', 'motorOn', 'gonye', 'off', 'power']
const MOTOR_READY_TIMEOUT_MS = 20_000
const MOTOR_SETTLE_MS = 3_000

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))

export default function SafeShutdownModal({ power, onClose }: { power: Power; onClose: () => void }) {
  const t = useT()
  const [phase, setPhase] = useState<Phase>('checking')
  const [check, setCheck] = useState<ShutdownCheck | null>(null)
  const [steps, setSteps] = useState<Record<StepKey, StepState>>({ check: 'run', motorOn: 'wait', gonye: 'wait', off: 'wait', power: 'wait' })
  const [msg, setMsg] = useState<string | null>(null)
  const [obstacleText, setObstacleText] = useState<string | null>(null)
  const alive = useRef(true)
  const msg0 = useRef<string | null>(null) // son hata (zorla kapatma kaydına)
  const motorState = useMachineStateStore((s) => s.state.hydraulicMotorState)
  const motorRef = useRef(motorState)
  motorRef.current = motorState

  const setStep = (k: StepKey, v: StepState) => alive.current && setSteps((p) => ({ ...p, [k]: v }))

  async function runCheck() {
    setPhase('checking')
    setMsg(null)
    setSteps({ check: 'run', motorOn: 'wait', gonye: 'wait', off: 'wait', power: 'wait' })
    try {
      const raw = (await window.corventa.machine.shutdownCheck()) as Partial<ShutdownCheck> | null
      if (!alive.current) return
      // Beklenmeyen / eski backend cevabı ekranı çökertmesin: eksik alanlar güvenli tarafta doldurulur
      if (!raw || typeof raw.canShutdown !== 'boolean') throw new Error(t('Kapatma kontrolü yanıtı anlaşılamadı'))
      const c: ShutdownCheck = {
        canShutdown: raw.canShutdown,
        canGonye: raw.canGonye === true,
        gonyeEnabled: raw.gonyeEnabled !== false,
        motorRunning: raw.motorRunning === true,
        plcConnected: raw.plcConnected !== false,
        busy: Array.isArray(raw.busy) ? raw.busy.map(String) : [],
        faults: Array.isArray(raw.faults) ? raw.faults.map(String) : [],
      }
      setCheck(c)
      setStep('check', c.canShutdown ? (c.faults.length > 0 ? 'err' : 'ok') : 'err')
      setPhase('ready')
    } catch (e) {
      if (!alive.current) return
      // Backend'e ulaşılamıyor → makine komut almıyor; gönyesiz kapatmaya izin (motor / fan / alarm komutu denenir)
      setCheck({ canShutdown: true, canGonye: false, gonyeEnabled: true, motorRunning: false, plcConnected: false, busy: [], faults: [t('Makine yazılımına ulaşılamıyor: {e}', { e: errText(e) })] })
      setStep('check', 'err')
      setPhase('ready')
    }
  }

  useEffect(() => {
    alive.current = true
    void runCheck()
    return () => {
      alive.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Gönyeli (withGonye) ya da gönyesiz güvenli kapatma */
  async function run(withGonye: boolean, confirmNoObstacle = false) {
    setPhase('running')
    setMsg(null)
    try {
      if (withGonye) {
        // 2. Motor: kapalıysa çalıştır, hazır olunca 3 sn bekle
        if (motorRef.current !== 2) {
          setStep('motorOn', 'run')
          await window.corventa.machine.setHydraulicMotor(true)
          const until = Date.now() + MOTOR_READY_TIMEOUT_MS
          while (motorRef.current !== 2 && Date.now() < until && alive.current) await sleep(200)
          if (motorRef.current !== 2) throw new Error(t('HİDROLİK MOTOR ÇALIŞMADI'))
          await sleep(MOTOR_SETTLE_MS)
        }
        setStep('motorOn', 'ok')

        // 3. Gönye (güvenli gönye ucu)
        setStep('gonye', 'run')
        const g = await window.corventa.bending.executeGonye(confirmNoObstacle ? { confirmNoObstacle: true } : undefined)
        if (!alive.current) return
        if (!g.success && g.safeGonye?.errorCode === 'CONFIRMATION_REQUIRED') {
          setObstacleText(g.safeGonye?.message ?? null)
          setPhase('confirmObstacle')
          return
        }
        if (!g.success) {
          setStep('gonye', 'err')
          throw new Error(t('GÖNYE BAŞARISIZ: {err}', { err: tp(g.errorMessage) || t('BİLİNMEYEN HATA') }))
        }
        setStep('gonye', 'ok')
      } else {
        setStep('motorOn', 'skip')
        setStep('gonye', 'skip')
      }

      // 4. Motor / fan / alarm kapat — hepsi denenir, hatalar toplanır
      setStep('off', 'run')
      const errs: string[] = []
      for (const [name, fn] of [
        [t('HİDROLİK MOTOR'), () => window.corventa.machine.setHydraulicMotor(false)],
        [t('FAN'), () => window.corventa.machine.setFan(false)],
        [t('ALARM'), () => window.corventa.machine.setAlarm(false)],
      ] as const) {
        try {
          await fn()
        } catch (e) {
          errs.push(`${name}: ${errText(e)}`)
        }
      }
      if (errs.length > 0) {
        setStep('off', 'err')
        throw new Error(t('KAPATILAMADI — {e}', { e: errs.join(' · ') }))
      }
      setStep('off', 'ok')
      await sleep(500)

      // 5. Bilgisayar
      setStep('power', 'run')
      const r = await window.corventa.system.pcPower(power)
      if (!r.ok) {
        setStep('power', 'err')
        throw new Error(r.error ?? t('İŞLEM YAPILAMADI'))
      }
      setStep('power', 'ok')
      setPhase('done')
      if (r.simulated) setMsg(t('DEMO / GELİŞTİRME — BİLGİSAYAR KAPATILMADI'))
    } catch (e) {
      if (!alive.current) return
      setSteps((p) => {
        const n = { ...p }
        for (const k of ORDER) if (n[k] === 'run') n[k] = 'err'
        return n
      })
      msg0.current = errText(e)
      setMsg(errText(e))
      setPhase('failed')
    }
  }

  /** ZORLA KAPAT (kullanıcı 2026-11-30: "termik atmış ama kapatması lazım") — kontrol yok; motor / fan / alarm kapatma denenir
   *  (hata / yanıtsızlık beklenmez, en fazla ~3 sn), sonra bilgisayar ana süreç korumasını aşarak kapatılır. */
  async function forceRun() {
    setPhase('running')
    setMsg(null)
    setStep('motorOn', 'skip')
    setStep('gonye', 'skip')
    setStep('off', 'run')
    const tryQuick = (p: Promise<unknown>) => Promise.race([p.catch(() => undefined), sleep(1000)])
    await tryQuick(window.corventa.machine.setHydraulicMotor(false))
    await tryQuick(window.corventa.machine.setFan(false))
    await tryQuick(window.corventa.machine.setAlarm(false))
    setStep('off', 'ok')
    setStep('power', 'run')
    try {
      const why = [...(check?.busy ?? []).map((b) => `meşgul: ${b}`), ...(check?.faults ?? []).map((f) => `arıza: ${f}`), ...(msg0.current ? [`hata: ${msg0.current}`] : [])].join(' · ')
      const r = await window.corventa.system.pcPower(power, true, why || 'sorun görünmüyordu')
      if (!alive.current) return
      if (!r.ok) throw new Error(r.error ?? t('İŞLEM YAPILAMADI'))
      setStep('power', 'ok')
      setPhase('done')
      if (r.simulated) setMsg(t('DEMO / GELİŞTİRME — BİLGİSAYAR KAPATILMADI'))
    } catch (e) {
      if (!alive.current) return
      setStep('power', 'err')
      setMsg(errText(e))
      setPhase('failed')
    }
  }

  const busy = check != null && !check.canShutdown
  const faults = check?.faults ?? []
  const working = phase === 'running' || phase === 'checking'
  const title = power === 'shutdown' ? t('GÜVENLİ KAPATMA') : t('GÜVENLİ YENİDEN BAŞLATMA')
  const gonyePlanned = check?.canGonye === true

  return createPortal(
    <div className={styles.overlay}>
      <div className={styles.modal} role="dialog" aria-modal="true">
        <div className={styles.head}>
          <span className={styles.icon}><SideMenuIcon name={power === 'shutdown' ? 'power' : 'restart'} /></span>
          <h2 className={styles.title}>{title}</h2>
        </div>

        <ol className={styles.steps}>
          {ORDER.filter((k) => k !== 'motorOn' || gonyePlanned || steps.motorOn !== 'wait').map((k) => (
            <li key={k} className={styles.step} data-state={steps[k]}>
              <span className={styles.stepIcon}>
                {steps[k] === 'ok' ? <Icon name="check" size={26} /> : steps[k] === 'err' ? <Icon name="warning" size={26} /> : steps[k] === 'run' ? <span className={styles.spinner} /> : null}
              </span>
              <span className={styles.stepLabel}>
                {t(STEP_LABEL[k])}
                {k === 'power' ? ` — ${power === 'shutdown' ? t('KAPAT') : t('YENİDEN BAŞLAT')}` : ''}
                {steps[k] === 'skip' ? ` — ${t('ATLANDI')}` : ''}
              </span>
            </li>
          ))}
        </ol>

        {phase === 'ready' && busy && (
          <div className={styles.box} data-kind="err">
            <b>{t('ŞU AN KAPATILAMAZ:')}</b>
            {check!.busy.map((b) => <span key={b}>• {tp(b)}</span>)}
            <span>{t('İşlem bitince tekrar deneyin.')}</span>
          </div>
        )}
        {phase === 'ready' && !busy && faults.length > 0 && (
          <div className={styles.box} data-kind="warn">
            <b>{t('GÖNYE ALINAMAZ:')}</b>
            {faults.map((f) => <span key={f}>• {tp(f)}</span>)}
            <span>{t('Gönyesiz güvenli kapatma yapılabilir: motor, fan ve alarm kapatılır.')}</span>
          </div>
        )}
        {phase === 'ready' && !busy && faults.length === 0 && (
          <p className={styles.text}>
            {gonyePlanned
              ? t('Makine gönyeye alınacak, sonra hidrolik motor, fan ve alarm kapatılıp bilgisayar kapanacak. Toplar arasında parça olmadığından emin olun.')
              : t('Hidrolik motor, fan ve alarm kapatılıp bilgisayar kapanacak (gönye ayarı kapalı).')}
          </p>
        )}
        {phase === 'confirmObstacle' && (
          <div className={styles.box} data-kind="warn">
            <b>{t('GÖNYE ÖNCESİ ONAY')}</b>
            {obstacleText && <span>{tp(obstacleText)}</span>}
            <span>{t('Topların arasında ve önünde parça / engel olmadığını kontrol edin.')}</span>
          </div>
        )}
        {phase === 'confirmForce' && (
          <div className={styles.box} data-kind="err">
            <b>{t('ZORLA KAPATILSIN MI?')}</b>
            <span>{t('Makine durumu kontrol edilmeden ve gönye alınmadan kapatılır. Hidrolik motor, fan ve alarm kapatılmaya çalışılır; olmazsa da bilgisayar kapanır.')}</span>
            <span>{t('Bu işlem kullanıcı adınızla kayda geçer (Hata Kayıtları).')}</span>
            {busy && <span>{t('DİKKAT: makine şu an meşgul — çalışan iş yarıda kalır.')}</span>}
          </div>
        )}
        {msg && <p className={styles.msg} data-kind={phase === 'done' ? 'ok' : 'err'}>{tp(msg)}</p>}

        <div className={styles.btns}>
          {phase === 'ready' && (
            <>
              <button type="button" className={styles.cancel} onClick={onClose}>{t('İPTAL')}</button>
              {busy ? (
                <button type="button" className={styles.ok} onClick={() => void runCheck()}>{t('TEKRAR KONTROL ET')}</button>
              ) : (
                <button type="button" className={styles.ok} onClick={() => void run(gonyePlanned)}>
                  {gonyePlanned ? t('GÖNYE AL VE KAPAT') : t('GÜVENLİ KAPAT')}
                </button>
              )}
            </>
          )}
          {phase === 'ready' && (busy || faults.length > 0) && (
            <button type="button" className={styles.force} onClick={() => setPhase('confirmForce')}>{t('ZORLA KAPAT')}</button>
          )}
          {phase === 'confirmForce' && (
            <>
              <button type="button" className={styles.cancel} onClick={() => void runCheck()}>{t('VAZGEÇ')}</button>
              <button type="button" className={styles.forceOk} onClick={() => void forceRun()}>{t('EVET, ZORLA KAPAT')}</button>
            </>
          )}
          {phase === 'confirmObstacle' && (
            <>
              <button type="button" className={styles.cancel} onClick={onClose}>{t('İPTAL')}</button>
              <button type="button" className={styles.ok} onClick={() => void run(true, true)}>{t('ENGEL YOK — DEVAM')}</button>
            </>
          )}
          {phase === 'failed' && (
            <>
              <button type="button" className={styles.cancel} onClick={onClose}>{t('İPTAL')}</button>
              <button type="button" className={styles.ok} onClick={() => void runCheck()}>{t('TEKRAR DENE')}</button>
              <button type="button" className={styles.wide} onClick={() => void run(false)}>{t('GÖNYESİZ GÜVENLİ KAPAT')}</button>
              <button type="button" className={styles.force} onClick={() => setPhase('confirmForce')}>{t('ZORLA KAPAT')}</button>
            </>
          )}
          {working && (
            <p className={styles.text}>{phase === 'checking' ? t('Kontrol ediliyor…') : t('Lütfen bekleyin — makineye dokunmayın.')}</p>
          )}
          {phase === 'done' && msg && <button type="button" className={styles.wide} onClick={onClose}>{t('KAPAT')}</button>}
        </div>
      </div>
    </div>,
    document.body,
  )
}
