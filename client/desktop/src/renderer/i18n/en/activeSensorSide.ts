// İngilizce sözlük — AKTİF PARÇA VARLIK SENSÖRÜ ayarı (2026-12-08): Admin > MAKİNE alanı + parça yükleme / elle konumlandırma metinleri.

const en: Record<string, string> = {
  'AKTİF PARÇA VARLIK SENSÖRÜ': 'ACTIVE PART PRESENCE SENSOR',
  'Bükümde kullanılan parça varlık sensörü (PLC adı; yeri aşağıdaki ayarda). Büküm yönü, rotasyonla sıfırlama, aktif top, ölçüm yapan sensör (karşı taraf) ve yan dayamalar buna göre. Sensörlü başlatma ve elle konumlandırma bu tarafı kullanır; diğer sensör parçayı görse de büküm başlamaz.':
    'Part presence sensor used for bending (PLC name; its location is in the setting below). Bending direction, rotation zeroing, active roll, measuring sensor (opposite side) and side supports follow it. Sensor start and manual positioning use this side; bending does not start if the other sensor sees the part.',
  'AKTİF SENSÖR AYARI OKUNAMADI — BÜKÜM BAŞLATILAMAZ': 'ACTIVE SENSOR SETTING COULD NOT BE READ — BENDING CANNOT START',
  'PARÇA DİĞER SENSÖRDE — AKTİF SENSÖR: {s}': 'PART IS AT THE OTHER SENSOR — ACTIVE SENSOR: {s}',
  'AKTİF SENSÖR: {s}': 'ACTIVE SENSOR: {s}',
  'AKTİF SENSÖR AYARI DEĞİŞTİ ({s}) — PARÇAYI KONTROL EDİP YENİDEN BAŞLATIN':
    'ACTIVE SENSOR SETTING CHANGED ({s}) — CHECK THE PART AND START AGAIN',
}

export default en
