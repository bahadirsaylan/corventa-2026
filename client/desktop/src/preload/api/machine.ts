// window.corventa.machine.* — renderer'dan main'e machine state + manuel kontrol.

import { ipcRenderer } from 'electron'

import {
  Ipc,
  type ConnectionStatus,
  type MachineState,
  type ShutdownCheck,
  type PistonJogRequest,
  type PistonPositionRequest,
  type PistonPressureRequest,
  type PneumaticRequest,
  type RotationDistanceRequest,
  type RotationJogRequest,
  type RotationPositionRequest,
  type SideSupportRequest,
  type SideSupportPositionRequest,
} from '@shared'

export const machineApi = {
  getState: (): Promise<MachineState> => ipcRenderer.invoke(Ipc.IpcInvoke.GetMachineState),
  getConnectionStatus: (): Promise<ConnectionStatus> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.GetConnectionStatus),

  // Manuel piston
  pistonJog: (req: PistonJogRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.PistonJog, req),
  pistonPosition: (req: PistonPositionRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.PistonPosition, req),
  pistonPressure: (req: PistonPressureRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.PistonPressure, req),
  pistonStop: (piston: string): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.PistonStop, piston),

  // Manuel rotation
  rotationJog: (req: RotationJogRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.RotationJog, req),
  rotationPosition: (req: RotationPositionRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.RotationPosition, req),
  rotationDistance: (req: RotationDistanceRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.RotationDistance, req),
  rotationStop: (): Promise<unknown> => ipcRenderer.invoke(Ipc.IpcInvoke.RotationStop),

  // Manuel pneumatic
  pneumaticControl: (req: PneumaticRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.PneumaticControl, req),
  pneumaticStop: (side: string): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.PneumaticStop, side),

  // Manuel yan dayama (basılı-tut pattern)
  sideSupportControl: (req: SideSupportRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.SideSupportControl, req),
  // (2026-11-20) konuma gönder — PLC hedefte durur ve tutar
  sideSupportPosition: (req: SideSupportPositionRequest): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.SideSupportPosition, req),

  // jobId: büküm iptalinden geliyorsa çalışan iş (backend iptali durdurmadan önce işaretler)
  emergencyStop: (jobId?: number | null): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.EmergencyStop, jobId ?? null),

  setMode: (mode: number): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.SetMachineMode, mode),

  // Hidrolik motor START/STOP (orta panel tuş takımı)
  setHydraulicMotor: (on: boolean): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.SetHydraulicMotor, on),

  // Fan / alarm aç-kapat (MAKİNE DEĞERLERİ sayfası, SÜPERADMİN)
  setFan: (on: boolean): Promise<unknown> => ipcRenderer.invoke(Ipc.IpcInvoke.SetFan, on),
  setAlarm: (on: boolean): Promise<unknown> => ipcRenderer.invoke(Ipc.IpcInvoke.SetAlarm, on),
  // 2026-11-20 — acil stop / encoder durması uyarısında sireni sustur (güvenlik düzelince kendiliğinden kalkar)
  muteAlarm: (): Promise<unknown> => ipcRenderer.invoke(Ipc.IpcInvoke.MuteAlarm),
  unmuteAlarm: (): Promise<unknown> => ipcRenderer.invoke(Ipc.IpcInvoke.UnmuteAlarm),
  // 2026-11-30 GÜVENLİ KAPATMA — kapatmaya engel var mı
  shutdownCheck: (): Promise<ShutdownCheck> => ipcRenderer.invoke(Ipc.IpcInvoke.ShutdownCheck),

  sendCommand: (command: unknown): Promise<unknown> =>
    ipcRenderer.invoke(Ipc.IpcInvoke.SendMachineCommand, command),
}

export type MachineApi = typeof machineApi
