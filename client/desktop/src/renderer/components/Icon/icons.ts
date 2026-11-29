// Semantik ikon eşleme tablosu — UI'da ikon ADI ile değil ANLAMI ile seçilir (Icon name="warning").
// Kaynak: lucide-react@1.56.0 (ISC lisans). Buradaki tüm adlar paket tip tanımından doğrulandı.
// Yeni ikon gerekiyorsa önce buraya semantik bir ad ekle; bileşenlerde lucide'yi doğrudan import etme.

import {
  ArrowBigDown,
  ArrowBigLeft,
  ArrowBigRight,
  ArrowBigUp,
  ArrowBigUpDash,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Award,
  BadgeDollarSign,
  Bot,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleDot,
  CircleQuestionMark,
  CircleX,
  ClipboardList,
  ClipboardPen,
  Cpu,
  Delete,
  Download,
  Gift,
  Globe,
  Hand,
  HardHat,
  Headset,
  House,
  Info,
  Keyboard,
  LayoutDashboard,
  ListOrdered,
  Lock,
  LogOut,
  Mail,
  Minus,
  OctagonX,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  RotateCw,
  Search,
  Settings,
  SkipForward,
  Sparkles,
  Square,
  Star,
  Trash2,
  TriangleAlert,
  User,
  Wifi,
  WifiOff,
  Wrench,
  X,
  Zap,
  type LucideIcon,
  Volume2,
  VolumeOff,
} from 'lucide-react'
import { AutoBend } from './customIcons'

export const ICONS = {
  // ── Durum ────────────────────────────────────────────
  warning: TriangleAlert, // ⚠  uyarı (sarı/amber)
  error: CircleAlert, //     hata mesajı başlığı
  blocked: OctagonX, //      ⛔ engellendi / kritik
  emergency: OctagonX, //    acil durdurma
  success: CircleCheck, //   ✓ tamamlandı (rozet / sonuç kartı)
  check: Check, //        ✓ satır içi onay işareti (checkbox, buton)
  failure: CircleX, //       ✕ başarısız sonuç kartı
  info: Info,
  soundOn: Volume2, // 🔊 alarm sesi açık (acil stop ekranı)
  soundOff: VolumeOff, // 🔇 alarm susturuldu (hoparlör üstü çizgi)
  help: CircleQuestionMark, // "?" bilgi butonu

  // ── Eylem ────────────────────────────────────────────
  close: X, //               ✕ kapat
  confirm: Check, //      ✓ ONAYLA
  cancel: X,
  play: Play, //             ▶ DEVAM / başlat
  stop: Square, //           ■ / ⏹ durdur / iptal
  trash: Trash2, //          SİL (kayıt / makro silme — 2026-11-17, QA)
  skip: SkipForward, //      ⏭ atla
  reset: RotateCcw, //       ↺ SIFIRLA
  reference: RefreshCw, //   ↻ GÖNYE AL
  reverse: RefreshCw, //     🔄 ters sıra
  repeat: Repeat, //         ↻ tekrar izle
  search: Search, //         🔍
  download: Download, //     ↓ dışa aktar
  send: Mail, //             ✉ kod gönder
  edit: ClipboardPen,
  plus: Plus,
  minus: Minus,

  // ── Yön / gezinme ────────────────────────────────────
  back: ArrowLeft, //        ← geri
  next: ArrowRight, //       → ileri / devam bağlantısı
  up: ArrowUp,
  down: ArrowDown,
  chevronLeft: ChevronLeft, //   ◀ küçük ok
  chevronRight: ChevronRight, // ▶ küçük ok
  chevronUp: ChevronUp, //       ▲ sıralama yukarı
  chevronDown: ChevronDown, //   ▼ / ▾ açılır liste
  jogLeft: ArrowBigLeft, //      ◀ büyük basılı-tut hareket
  jogRight: ArrowBigRight, //    ▶
  jogUp: ArrowBigUp, //          ▲
  jogDown: ArrowBigDown, //      ▼
  rotateCw: RotateCw, //         ↻ CW
  rotateCcw: RotateCcw, //       ↺ CCW
  swap: ArrowLeftRight, //       ↔ takas
  home: House,

  // ── Klavye ───────────────────────────────────────────
  backspace: Delete, //      ⌫
  shift: ArrowBigUp, //      ⇧
  capsLock: ArrowBigUpDash, // ⇪
  keyboard: Keyboard, //     ⌨
  language: Globe, //        🌐

  // ── Alan / nesne ─────────────────────────────────────
  settings: Settings,
  maintenance: Wrench, //    🔧
  technician: HardHat, //    🧑‍🔧 usta / yarı oto
  user: User,
  lock: Lock,
  mail: Mail,
  clipboard: ClipboardList, // 📋 log / ilk büküm
  ai: Cpu, //                🤖 AI kontrol
  bot: Bot,
  energy: Zap, //            ⚡ hızlandırma
  sale: BadgeDollarSign, //  💰
  gift: Gift, //             🎁
  service: Headset,
  logout: LogOut,
  hand: Hand,
  signal: Wifi,
  offline: WifiOff, //       internet erişimi yok (EXCEL 37)
  dashboard: LayoutDashboard,
  star: Star,
  sparkle: Sparkles, //      ✦
  award: Award,
  record: CircleDot, //       ⏺ makro kaydı (EXCEL 28)
  macro: ListOrdered, //      usta öğrenme programı / makro adımları
  autoBend: AutoBend, //      OTOMATİK BÜKÜM (vals topları + bükülmüş profil + çevrim oku — customIcons.ts, 2026-11-17)
} as const satisfies Record<string, LucideIcon>

export type IconName = keyof typeof ICONS

