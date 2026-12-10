// 2026-12-02 (kullanıcı: "ÖLÇÜM & SENSÖR'de sensör hareket edince sürekli donuyor") — CANLI DEĞER, CANVAS'A ÇİZİLİR.
// Sayfalı iki sütunlu ayar yerleşiminin (PagedColumns, CSS multi-column) içinde bir metin değişince tarayıcı TÜM sütun
// akışını yeniden yerleştiriyordu (ölçüm: işlemci 6× yavaşken değer başına ~190 ms; alt panelde aynı değer ~2 ms). Saniyede
// 10 durum güncellemesiyle ekran donuyordu. Canvas'ın içi değişince yerleşim hesaplanmaz (~0,05 ms) → canlı sayılar burada.
// Boyut sabit (genişlik = kutu, yükseklik = satır sayısı × satır yüksekliği); yazı tipi / renk CSS'ten (className) okunur.

import { useEffect, useRef, useState } from 'react'

export interface LiveSeg {
  text: string
  /** px (CSS) */
  size: number
  weight?: number
  /** verilmezse elemanın CSS rengi */
  color?: string
}

interface Props {
  segs: LiveSeg[]
  /** satır sayısı (sadece tek parçalı metinde kelime kaydırma) */
  lines?: number
  /** satır yüksekliği px — verilmezse en büyük yazı × 1,3 */
  lineHeight?: number
  className?: string
}

export default function LiveText({ segs, lines = 1, lineHeight, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [w, setW] = useState(0)
  const lh = lineHeight ?? Math.ceil(Math.max(...segs.map((s) => s.size)) * 1.3)
  const h = lh * lines
  // 2026-12-10 (donma denetimi): ebeveyn her çizimde yeni segs dizisi veriyor — metin / boyut aynıysa çizim yapılmaz
  // (eskiden her durum güncellemesinde getComputedStyle + yeniden çizim). Yazı tipi / renk sadece boyut ya da sınıf değişince okunur.
  const sig = segs.map((s) => `${s.text}\u0001${s.size}\u0001${s.weight ?? ''}\u0001${s.color ?? ''}`).join('\u0002')
  const styleRef = useRef<{ key: string; family: string; color: string } | null>(null)

  // Genişlik sadece kutu boyutu değişince ölçülür (metin değişimi yerleşim tetiklemez)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.max(0, Math.floor(el.clientWidth))))
    ro.observe(el)
    setW(Math.max(0, Math.floor(el.clientWidth)))
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el || w <= 0) return
    // en az 2× çözünürlük — geliştirmedeki 0,5 yakınlaştırmada / düşük DPI'da da keskin yazı
    const dpr = Math.max(2, (window.devicePixelRatio || 1) * 2)
    const pw = Math.round(w * dpr)
    const ph = Math.round(h * dpr)
    if (el.width !== pw) el.width = pw
    if (el.height !== ph) el.height = ph
    const ctx = el.getContext('2d')
    if (!ctx) return
    const styleKey = `${w}|${h}|${className ?? ''}`
    if (!styleRef.current || styleRef.current.key !== styleKey) {
      const cs = getComputedStyle(el)
      styleRef.current = { key: styleKey, family: cs.fontFamily || 'sans-serif', color: cs.color || '#000' }
    }
    const family = styleRef.current.family
    const baseColor = styleRef.current.color
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.textBaseline = 'alphabetic'
    const font = (s: LiveSeg) => `${s.weight ?? 400} ${s.size}px ${family}`
    if (segs.length === 1 && lines > 1) {
      // tek parça: kelime kaydırma (en fazla `lines` satır)
      const s = segs[0]
      ctx.font = font(s)
      ctx.fillStyle = s.color ?? baseColor
      const words = s.text.split(' ')
      let line = ''
      let row = 0
      for (let i = 0; i < words.length && row < lines; i++) {
        const next = line ? `${line} ${words[i]}` : words[i]
        if (ctx.measureText(next).width > w && line) {
          ctx.fillText(line, 0, row * lh + lh * 0.78)
          row++
          line = words[i]
        } else line = next
      }
      if (row < lines && line) ctx.fillText(line, 0, row * lh + lh * 0.78)
      return
    }
    let x = 0
    for (const s of segs) {
      ctx.font = font(s)
      ctx.fillStyle = s.color ?? baseColor
      ctx.fillText(s.text, x, lh * 0.78)
      x += ctx.measureText(s.text).width + s.size * 0.25
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- segs içeriği sig ile izleniyor (her çizimde yeni dizi)
  }, [sig, w, h, lh, lines, className])

  const label = segs.map((s) => s.text).join(' ')
  return <canvas ref={ref} className={className} role="img" aria-label={label} style={{ display: 'block', width: '100%', height: h }} />
}
