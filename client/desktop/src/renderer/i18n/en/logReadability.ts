// İngilizce sözlük — sade iş logları + kayıtlı bükümde top çapları (2026-12-24). {0} {1} … = backend mesaj şablonu.

const en: Record<string, string> = {
  // Log kategorileri
  'GENEL': 'GENERAL',
  'TOP': 'ROLL',
  'ROTASYON': 'ROTATION',
  'SIKIŞTIRMA': 'CLAMPING',
  'VALF': 'VALVE',
  'ÖLÇÜM': 'MEASUREMENT',
  'GÜVENLİK': 'SAFETY',
  'BÖLÜM': 'SECTION',
  'HAM OKUMA': 'RAW READING',
  'TEKNİK': 'TECHNICAL',

  // Kayıtlı büküm — top çapları
  'TOP ÇAPLARI': 'ROLL DIAMETERS',
  'BİLİNMİYOR (ESKİ KAYIT)': 'UNKNOWN (OLD RECORD)',
  'HEPSİ {d} mm': 'ALL {d} mm',
  '{roll} TOP: KAYITTA {saved}, ŞİMDİ {now} mm': '{roll} ROLL: SAVED {saved}, NOW {now} mm',
  'BAŞLATILMADI — TOP ÇAPLARI KAYITTAKİNDEN FARKLI': 'NOT STARTED — ROLL DIAMETERS DIFFER FROM THE RECORD',

  // Bölüm başlıkları
  'PARÇA SIKIŞTIRMA': 'PART CLAMPING',
  'PARÇA SIFIRLAMA': 'PART ZEROING',
  'BÜKÜM': 'BENDING',
  'GERİ ESNEME ÖLÇÜMÜ VE DÜZELTME': 'SPRINGBACK MEASUREMENT AND CORRECTION',
  'KIVRIM {0} — GERİ ESNEME ÖLÇÜMÜ VE DÜZELTME': 'BEND {0} — SPRINGBACK MEASUREMENT AND CORRECTION',
  'BAŞLANGIÇ — {0}, parça sensörü {1}, A {2} mm, parça boyu {3} mm, hedef Ø {4} mm': 'START — {0}, part sensor {1}, A {2} mm, part length {3} mm, target Ø {4} mm',
  'PASO {0} — {1} top büküyor, {2} → {3} mm (hedef {4})': 'PASS {0} — {1} roll bending, {2} → {3} mm (target {4})',
  'PASO {0} BİTTİ — toplam {1} · SOL top {2} mm, SAĞ top {3} mm': 'PASS {0} DONE — total {1} · LEFT roll {2} mm, RIGHT roll {3} mm',
  'ÖLÇÜM {0} — {1} sensör': 'MEASUREMENT {0} — {1} sensor',

  // Satırlar
  'YARIÇAP SENSÖRÜ {0}: {1} pulse · ham {2} mm · {3} mm (sıfır ofseti yok)': 'RADIUS SENSOR {0}: {1} pulses · raw {2} mm · {3} mm (no zero offset)',
  'YARIÇAP SENSÖRÜ {0}: {1} pulse · ham {2} mm · {3} mm (sıfır ofseti {4} mm düşülmüş)': 'RADIUS SENSOR {0}: {1} pulses · raw {2} mm · {3} mm (zero offset {4} mm subtracted)',
  'Paso {0} · {1} top büküyor: {2} → {3} mm (hız %{4})': 'Pass {0} · {1} roll bending: {2} → {3} mm (speed {4}%)',
  'Paso {0} · {1} top boşluk alıyor: {2} → {3} mm (hız %{4})': 'Pass {0} · {1} roll taking up slack: {2} → {3} mm (speed {4}%)',
  'Parça sıkıştırıldı ({0} bar)': 'Part clamped ({0} bar)',
  'Parça sıfırlandı — rotasyon 0 noktasında': 'Part zeroed — rotation at 0',
  'BÜKÜM BİTTİ: {0} paso': 'BENDING DONE: {0} passes',
  'ÖLÇÜM {0} SONUCU ({1}): Ø {2} mm, hedef Ø {3} mm, fark {4} mm': 'MEASUREMENT {0} RESULT ({1}): Ø {2} mm, target Ø {3} mm, difference {4} mm',
  'ÖLÇÜM {0} SONUCU ({1}): Ø {2} mm, hedef Ø {3} mm, fark {4} mm (R {5} mm)': 'MEASUREMENT {0} RESULT ({1}): Ø {2} mm, target Ø {3} mm, difference {4} mm (R {5} mm)',
  'SONUÇ: ölçülen Ø {0} mm, hedef Ø {1} mm, fark {2} mm': 'RESULT: measured Ø {0} mm, target Ø {1} mm, difference {2} mm',
  'İŞ SONU: {0}': 'JOB END: {0}',
}

export default en
