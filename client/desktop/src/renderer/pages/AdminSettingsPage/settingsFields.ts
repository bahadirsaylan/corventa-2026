// Ayar ekranlarının alan tanımları. Anahtarlar Bending API MachineSettings / GonyeSettings / Stage
// JSON alanlarıyla (camelCase) birebir aynı. Aralıklar backend doğrulamasıyla uyumlu tutuldu
// (SettingsController.Validate*) — ekran daha dar sınır koyabilir, daha geniş koyamaz.
// Sadece makinede GERÇEKTEN kullanılan ayarlar listelenir (kayıt amaçlı / eski alanlar gösterilmez).

import type { FieldDef, SectionDef } from '@/components/SettingsForm/SettingsForm'
import { SIDE_RULERS, sideRulerSettingKeys, type SideRulerKey } from '@shared/sideRulers'

// Proses parametreleri DB'ye kaydedilir; makine yazılımı şimdilik aynı değerleri sabit kullanıyor.
// 2026-11-29: 'sonraki güncellemede bağlanacak' (PENDING) notu kaldırıldı — adaptif temas, boşluk alma hızı ve geri esneme
// düzeltmesi ayarları artık makineye uygulanıyor (backend Core/Models/BendingTuning).

/** 2026-11-30 (kullanıcı) — ölçümde şok beklemesi (SENSÖR DENEMESİ kartı da kullanır) */
export const MEASURE_SETTLE_DESC =
  'Sensör parçaya ilk değdikten sonra bu süre boyunca okumalar sayılmaz (vuruş / titreşim sönsün); sonra art arda OKUMA SAYISI kadar okuma ± TOLERANS içinde kalınca ölçüm biter. 0 = bekleme yok. Sensör denemesi ve büküm aynı ayarı kullanır (vars. 1000 ms).'

export const MACHINE_SECTIONS: { tab: string; sections: SectionDef[] }[] = [
  {
    tab: 'MAKİNE',
    sections: [
      {
        // 2026-11-01 — tahliye sınırları ve hızları (UnloadPartHandler'a bağlı). Boş = eski sabit.
        // Varsayılan hareket + tutma süreleri Operatör Ayarları > TAHLİYE'de (aynı tablo).
        title: 'TAHLİYE',
        note: 'Büküm sonrası parça tahliyesi. Boş bırakılırsa eski sabit değer kullanılır.',
        fields: [
          { key: 'unloadMaxUpperRetractMm', label: 'ÜST TOP EN FAZLA GERİ ÇEKME', unit: 'mm', min: 1, max: 300, nullable: true, desc: 'Tahliyede seçilebilecek en büyük değer. Boş = 150 mm.' },
          { key: 'unloadMaxRotationSeconds', label: 'ROTASYON EN FAZLA SÜRE', unit: 'sn', min: 1, max: 300, nullable: true, desc: 'Tahliyede seçilebilecek en uzun rotasyon. Boş = 60 sn.' },
          { key: 'unloadUpperSpeedPercent', label: 'ÜST TOP GERİ ÇEKME HIZI', unit: '%', min: 1, max: 100, integer: true, nullable: true, desc: 'Boş = %50.' },
          { key: 'unloadRotationSpeedPercent', label: 'ROTASYON HIZI', unit: '%', min: 1, max: 100, integer: true, nullable: true, desc: 'Boş = %60.' },
        ],
      },
      {
        title: 'PİSTON STROKLARI',
        note: 'Fiziksel kurs boyları. Güvenli geri limit ve fiziksel konum takibi bu değerlerle yapılır.',
        fields: [
          { key: 'leftPistonStrokeMm', label: 'SOL PİSTON STROK', unit: 'mm', min: 1, max: 1000 },
          { key: 'rightPistonStrokeMm', label: 'SAĞ PİSTON STROK', unit: 'mm', min: 1, max: 1000 },
          { key: 'upperPistonStrokeMm', label: 'ÜST PİSTON STROK', unit: 'mm', min: 1, max: 1000 },
          { key: 'lowerPistonStrokeMm', label: 'ALT PİSTON STROK', unit: 'mm', min: 1, max: 1000 },
        ],
      },
      {
        title: 'GÜVENLİK VE HAZIRLIK',
        fields: [
          { key: 'safetyMarginMm', label: 'PİSTON GÜVENLİK PAYI', unit: 'mm', min: 0, max: 50, desc: 'Pasif piston geri çekilme limiti için.' },
          { key: 'zeroResetDistanceMm', label: 'PARÇA SIFIRLAMA MESAFESİ', unit: 'mm', min: 0, max: 5000, desc: 'Sensörden "0" noktasına olan mesafe.' },
          // 2026-12-08 (kullanıcı) — kurulum yerine göre seçilir, sonra da değiştirilebilir. Her iş bu tarafla kaydedilir
          // (sensörlü başlatma + elle konumlandırma); backend yönü / sıfırlamayı / aktif topu / ölçüm sensörünü / yan dayamaları buna göre yapar.
          {
            type: 'select',
            key: 'defaultActiveSensorSide',
            label: 'AKTİF PARÇA VARLIK SENSÖRÜ',
            desc: 'Bükümde kullanılan parça varlık sensörü (PLC adı; yeri aşağıdaki ayarda). Büküm yönü, rotasyonla sıfırlama, aktif top, ölçüm yapan sensör (karşı taraf) ve yan dayamalar buna göre. Sensörlü başlatma ve elle konumlandırma bu tarafı kullanır; diğer sensör parçayı görse de büküm başlamaz.',
            options: [
              { value: 'Left', label: 'SOL' },
              { value: 'Right', label: 'SAĞ' },
            ],
          },
          // 2026-11-23 — "SOL" parça sensörü bu makinede önden bakınca SAĞDA (kablo/isim değişmedi); sadece elle konumlandırma çizimi
          {
            type: 'select',
            key: 'leftPartSensorOnMachineRight',
            label: 'SOL PARÇA SENSÖRÜNÜN YERİ',
            desc: 'Makineye önden bakınca "SOL" parça varlık sensörünün durduğu taraf. Sadece elle konumlandırma çizimini etkiler.',
            options: [
              { value: true, label: 'SAĞDA' },
              { value: false, label: 'SOLDA' },
            ],
          },
          { key: 'defaultSafetyMarginMm', label: 'PARÇA UÇ GÜVENLİK PAYI', unit: 'mm', min: 0, max: 1000, desc: 'İş kaydında güvenlik payı girilmezse kullanılır.' },
          // 2026-11-27 (kullanıcı) — bakım modunda motor kapalı + tuş takımı kapalı
          {
            type: 'select',
            key: 'maintenanceMachineLockEnabled',
            label: 'BAKIM MODUNDA MOTOR VE TUŞ TAKIMI KİLİDİ',
            desc: 'AÇIK: bakım modu açılınca hidrolik motor kapanır, bakım modundan çıkmadan çalıştırılamaz ve tuş takımı kapalı olur. Büküm / tahliye sürüyorsa motor iş bitince kapanır.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
        ],
      },
      {
        title: 'SİSTEM',
        fields: [
          { key: 'stateSnapshotIntervalSec', label: 'DURUM KAYIT ARALIĞI', unit: 'sn', min: 0, max: 3600, integer: true, desc: '0 = kayıt kapalı.' },
        ],
      },
      {
        // EXCEL 27 — backend SafetyMonitorService / SafetyCheckService. Varsayılan SADECE UYARI.
        title: 'GÜVENLİK',
        note: 'Encoder durması ile yağ sıcaklığı / sensör kontrolü (sürekli, her 5 sn; kaydedince hemen). Sorun görülünce alt şeritte uyarı çıkar; hareket durdurulmaz.',
        fields: [
          {
            type: 'select',
            key: 'safetyMonitorEnabled',
            label: 'GÜVENLİK KONTROLLERİ',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'encoderStallWindowMs', label: 'ENCODER DURMA SÜRESİ', unit: 'ms', min: 500, max: 30000, integer: true, desc: 'Hareket komutu varken bu süre boyunca ilerleme yoksa uyarı.' },
          { key: 'encoderStallMinMm', label: 'ENCODER EN AZ İLERLEME', unit: 'mm', min: 0.01, max: 10, desc: 'Süre içinde bundan az ilerleme durma sayılır.' },
          // 2026-11-19 — rotasyon encoder durması büküm sırasında bükümü durdurabilir (kesinti, kod 112)
          {
            type: 'select',
            key: 'encoderStallStopEnabled',
            label: 'ENCODER DURMASINDA',
            desc: "BÜKÜMÜ DURDUR: büküm sürerken rotasyon encoder'ı ilerlemezse acil stop, büküm İPTAL (kaldığı yerden devam yok — manuel tahliye). Tahliye / manuel harekette sadece uyarı.",
            options: [
              { value: false, label: 'SADECE UYARI' },
              { value: true, label: 'BÜKÜMÜ DURDUR' },
            ],
          },
          // 2026-11-20 — alarm davranışı
          { key: 'bendingEndAlarmSeconds', label: 'BÜKÜM SONU ALARM SÜRESİ', unit: 'sn', min: 0, max: 10, integer: true, desc: 'Büküm bitince (başarılı / başarısız) alarm bu kadar çalar. 0 = kapalı. Operatör iptalinde çalmaz.' },
          {
            type: 'select',
            key: 'alarmAutoOffOnUnload',
            label: 'TAHLİYEDE ALARMI KAPAT',
            desc: 'Sıkıştırma / encoder durması / basınç düşüşü alarmı tahliye veya yeni büküm başlayınca kapanır. Fiziksel acil stop alarmı etkilenmez.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          {
            // 2026-11-28 (kullanıcı) — acil stop basılıyken tüm ekranı kaplayan kilit (components/EmergencyStopOverlay)
            type: 'select',
            key: 'emergencyStopLockScreenEnabled',
            label: 'ACİL STOP EKRANI',
            desc: 'TAM EKRAN: acil stop basılıyken tüm ekranı kaplayan pencere açılır, acil stop bırakılana kadar başka işlem yapılamaz (sadece ALARMI SESSİZE AL). ŞERİT: eski davranış, sadece alt şeritte uyarı.',
            options: [
              { value: true, label: 'TAM EKRAN' },
              { value: false, label: 'ŞERİT' },
            ],
          },
          // 2026-11-19: eşiğe ULAŞINCA (≥) uyarı; alt sınır 0 — soğuk yağda da denenebilsin
          { key: 'oilTempWarnC', label: 'YAĞ SICAKLIĞI UYARI EŞİĞİ', unit: '°C', min: 0, max: 100, integer: true, desc: 'Yağ sıcaklığı bu değere ulaşınca alt şeritte uyarı çıkar.' },
          { key: 'oilTempBlockC', label: 'YAĞ SICAKLIĞI ENGEL EŞİĞİ', unit: '°C', min: 20, max: 110, integer: true, desc: 'Uyarı eşiğinden küçük olamaz. Büküm engeli sadece aşağıda ENGELLE seçiliyse uygulanır.' },
          {
            type: 'select',
            key: 'safetyBlockingEnabled',
            label: 'BÜKÜM ENGELİ',
            desc: 'ENGELLE: yağ sıcaklığı engel eşiğine ulaşınca büküm başlatılmaz.',
            options: [
              { value: false, label: 'SADECE UYARI' },
              { value: true, label: 'ENGELLE' },
            ],
          },
          // 2026-11-27 (kullanıcı) — yağ kirlilik sensörleri (K1–K3)
          { key: 'contaminationMinDurationSec', label: 'KİRLİLİK EN KISA SÜRESİ', unit: 'sn', min: 1, max: 60, integer: true, desc: 'Kirlilik sensörü bu süreden UZUN kesintisiz kirli demezse yok sayılır (anlık basınçlarda kısa kirli sinyali gelir).' },
          { key: 'contaminationModalMinOilTempC', label: 'KİRLİLİK PENCERESİ YAĞ SICAKLIĞI', unit: '°C', min: 0, max: 120, desc: 'Yağ bu sıcaklığın altındayken kirlilik sadece alt şeritte uyarı olarak görünür, uyarı penceresi açılmaz. 0 = her sıcaklıkta pencere.' },
        ],
      },
      {
        // 2026-11-19 — backend FanAutoController (Bending API). Varsayılan KAPALI. Aralıklar SettingsController ile aynı.
        title: 'OTOMATİK FAN',
        note: 'Yağ sıcaklığı açma sıcaklığına ulaşınca fan kendiliğinden açılır, kapatma sıcaklığına düşünce kapanır. Elle açılan fan otomatik kapatılmaz; elle kapatılınca otomatik 10 dk bekler.',
        fields: [
          {
            type: 'select',
            key: 'fanAutoEnabled',
            label: 'OTOMATİK FAN',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          { key: 'fanOnTempC', label: 'FAN AÇMA SICAKLIĞI', unit: '°C', min: 20, max: 90, integer: true },
          { key: 'fanOffTempC', label: 'FAN KAPATMA SICAKLIĞI', unit: '°C', min: 15, max: 88, integer: true, desc: 'Açma sıcaklığından en az 2 °C düşük olmalı.' },
          { key: 'fanMinOnSeconds', label: 'EN AZ AÇIK KALMA SÜRESİ', unit: 'sn', min: 0, max: 3600, integer: true, desc: 'Otomatik açılan fan sık aç-kapa yapmasın diye.' },
        ],
      },
      {
        // 2026-11-01 — Şekil 15-17. Backend BendingInterruptMonitor + /bending-job/{id}/resume.
        title: 'ACİL STOP / DEVAM',
        note: 'Büküm sırasında acil stop, faz veya motor termik hatasında büküm hemen kesilir ve alarm sayfası açılır: MANUEL TAHLİYE veya DEVAM ET (dairesel bükümde kaldığı adımdan, sıkıştırma yapılmadan). Basınç düşüşü: parça bozulursa (basınç aniden düşerse) yazılım acil stop yapar.',
        fields: [
          {
            type: 'select',
            key: 'emergencyResumeEnabled',
            label: 'KESİNTİ ALGILAMA / DEVAM',
            desc: 'KAPALI: eski davranış — büküm zaman aşımıyla hata verir, devam yok.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          {
            type: 'select',
            key: 'pressureDropStopEnabled',
            label: 'BASINÇ DÜŞÜŞÜNDE DURDUR',
            desc: 'Eşikleri makinede loglara bakarak ayarlayın, sonra açın.',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          { key: 'pressureDropBar', label: 'BASINÇ DÜŞÜŞÜ EŞİĞİ', unit: 'bar', min: 1, max: 250, integer: true, desc: 'Pencere içindeki en yüksek basınçtan bu kadar düşüş.' },
          { key: 'pressureDropWindowMs', label: 'BASINÇ DÜŞÜŞÜ PENCERESİ', unit: 'ms', min: 50, max: 5000, integer: true },
          { key: 'pressureDropMinBaseBar', label: 'BASINÇ DÜŞÜŞÜ EN DÜŞÜK TABAN', unit: 'bar', min: 0, max: 250, integer: true, desc: 'Pencere tepe basıncı bunun altındaysa izlenmez (parçaya baskı yok).' },
        ],
      },
      {
        // EXCEL 34 — backend MaintenanceLockRules / MaintenanceLockGuard. Varsayılan KAPALI.
        title: 'BAKIM KİLİDİ',
        note: 'Bir bakımın vadesinin üzerinden 21 gün geçince (4. haftanın 1. günü) otomatik / yarı otomatik büküm başlatılamaz. Manuel mod, tahliye ve bakım modu açık kalır; geciken bakım tamamlanınca kilit kalkar.',
        fields: [
          {
            type: 'select',
            key: 'maintenanceLockEnabled',
            label: 'BAKIM KİLİDİ',
            desc: 'KAPALI: geciken bakım sadece uyarı verir.',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          // 2026-11-20 — aynı hata tekrarlarsa GÜVENLİ MOD (bakım kilidi)
          {
            type: 'select',
            key: 'errorRepeatLockEnabled',
            label: 'HATA TEKRARINDA GÜVENLİ MOD',
            desc: 'AÇIK: aynı hata / uyarı belirtilen sürede belirtilen sayıda tekrarlarsa bakım kilidi açılır; servis yetkilisi kapatana kadar büküm başlatılamaz.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'errorRepeatLockCount', label: 'TEKRAR SAYISI', min: 2, max: 20, integer: true },
          { key: 'errorRepeatLockWindowHours', label: 'TEKRAR SÜRESİ', unit: 'saat', min: 1, max: 168, integer: true },
          {
            type: 'select',
            key: 'errorRepeatLockCountEmergencyStop',
            label: 'ACİL STOP DA SAYILSIN',
            desc: 'KAPALI: operatörün bastığı acil stop sayılmaz (arıza değil).',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
        ],
      },
      {
        // 2026-11-26 — hidrolikçi: "konuma götürüp voltajı sıfırlamak yetmez, konumda tutmalısınız" (PLC FB_PistonControl 8b)
        title: 'PİSTON KONUMDA TUTMA',
        note: 'Paylaşılan valf başka eksen (rotasyon, diğer piston, yan dayama) için açılınca duran piston kayar. Açıkken SADECE büküm işi, elle düzeltme ve tahliye sırasında piston bırakıldığı yerde tutulur: kayma ölü bandı aşınca düşük gerilimle geri itilir. Üst top parça sıkılıyken asla tutulmaz. PLC programı güncel değilse etkisizdir (PLC/PISTON_TUTMA_YUKLEME.md).',
        fields: [
          {
            type: 'select',
            key: 'pistonHoldEnabled',
            label: 'KONUMDA TUTMA',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          // 2026-11-27 (kullanıcı) — elle kontrolde de: bir eksen hareket ederken kaçan diğer toplar düzeltilir
          {
            type: 'select',
            key: 'pistonHoldManualControl',
            label: 'ELLE KONTROLDE DE TUT',
            desc: 'AÇIK: iş yokken de (tuş takımı, yan dayamalar, rotasyon) bir eksen hareket ederken kaçan diğer toplar düzeltilir. Gönye, stage geçişi, yağ ısıtma ve basınç düşüş testi sırasında tutma yapılmaz.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { type: 'select', key: 'pistonHoldLeft', label: 'SOL TOP', options: [{ value: true, label: 'TUT' }, { value: false, label: 'TUTMA' }] },
          { type: 'select', key: 'pistonHoldRight', label: 'SAĞ TOP', options: [{ value: true, label: 'TUT' }, { value: false, label: 'TUTMA' }] },
          { type: 'select', key: 'pistonHoldLower', label: 'ALT TOP', options: [{ value: true, label: 'TUT' }, { value: false, label: 'TUTMA' }] },
          {
            type: 'select',
            key: 'pistonHoldLowerWhileClamped',
            label: 'ALT TOP — PARÇA SIKILIYKEN',
            desc: 'AÇIK: parça sıkılıyken de alt top tutulur (geri iterken sıkıştırma basıncı değişebilir). Önce KAPALI deneyin.',
            options: [
              { value: false, label: 'TUTMA' },
              { value: true, label: 'TUT' },
            ],
          },
          {
            type: 'select',
            key: 'pistonHoldUpper',
            label: 'ÜST TOP (SIKILI DEĞİLKEN)',
            desc: 'Üst top sadece parça sıkılı değilken tutulur; sıkıştırma sürerken ve sonrasında (geri çekilene kadar) hiç tutulmaz.',
            options: [
              { value: false, label: 'TUTMA' },
              { value: true, label: 'TUT' },
            ],
          },
          { key: 'pistonHoldDeadbandMm', label: 'ÖLÜ BANT', unit: 'mm', min: 0.02, max: 2, desc: 'Bu kadar kayınca düzeltmeye başlar. Salınım varsa büyütün.' },
          { key: 'pistonHoldExitBandMm', label: 'BİTİŞ BANDI', unit: 'mm', min: 0, max: 2, desc: 'Bu kadar yaklaşınca düzeltmeyi bırakır (ölü banttan küçük).' },
          { key: 'pistonHoldKpPctPerMm', label: 'KAZANÇ', unit: '%/mm', min: 0, max: 200, desc: 'Hata başına gerilim. Salınım varsa düşürün.' },
          { key: 'pistonHoldMinPct', label: 'EN DÜŞÜK GERİLİM', unit: '%', min: 0, max: 20, desc: 'Valf ölü bölgesi — piston kıpırdamıyorsa ("TUTMA ARIZASI") artırın.' },
          { key: 'pistonHoldMaxPct', label: 'EN YÜKSEK GERİLİM', unit: '%', min: 0, max: 20, desc: 'Düzeltme en fazla bu kadar gerilimle yapılır (PLC sınırı %20).' },
          { key: 'pistonHoldNullLeftMv', label: 'SOL VALF SIFIR OFSETİ', unit: 'mV', min: -1500, max: 1500, integer: true, negative: true, desc: 'Valf açıkken hep eklenir (+ = geri yönde). Sızıntı yönünün tersine küçük değer. Bilinmiyorsa 0.' },
          { key: 'pistonHoldNullRightMv', label: 'SAĞ VALF SIFIR OFSETİ', unit: 'mV', min: -1500, max: 1500, integer: true, negative: true },
          { key: 'pistonHoldNullUpperMv', label: 'ÜST VALF SIFIR OFSETİ', unit: 'mV', min: -1500, max: 1500, integer: true, negative: true },
          { key: 'pistonHoldNullLowerMv', label: 'ALT VALF SIFIR OFSETİ', unit: 'mV', min: -1500, max: 1500, integer: true, negative: true },
        ],
      },
    ],
  },
  {
    tab: 'BÜKÜM',
    sections: [
      {
        title: 'BÜKÜM GEOMETRİSİ',
        note: 'Bu değerler piston hedef hesabını doğrudan değiştirir. Sahada ölçülmeden değiştirmeyin.',
        fields: [
          // 2026-11-16 — her vals topu ayrı (eski tek TOP ÇAPI dördüne kopyalandı)
          { key: 'upperBallDiameterMm', label: 'ÜST TOP ÇAPI', unit: 'mm', min: 1, max: 1000, desc: 'Sıkıştırma hedefinde kullanılır.' },
          // 2026-11-26 (kullanıcı: "top çapları değişebilir, SoftPLC'de de değişmeli") — PLC holding 34
          {
            type: 'select',
            key: 'rotationDiameterToPlcEnabled',
            label: 'ROTASYON TOP ÇAPINI PLC\'YE GÖNDER',
            desc: 'AÇIK: rotasyon mm hesabı ALT TOP ÇAPI ile yapılır (değişiklik rotasyon dururken ve iş yokken uygulanır). KAPALI: PLC sabit 220 mm kullanır (eski davranış).',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          { key: 'lowerBallDiameterMm', label: 'ALT TOP ÇAPI', unit: 'mm', min: 1, max: 1000, desc: 'Büküm hesabı, sıvama ve sıkıştırma hedefinde kullanılır. Rotasyon encoder\'ı (RV3100) alt topta — ROTASYON TOP ÇAPINI PLC\'YE GÖNDER açıkken rotasyon mesafeleri de bu çapla hesaplanır.' },
          { key: 'leftBallDiameterMm', label: 'SOL TOP ÇAPI', unit: 'mm', min: 1, max: 1000, desc: 'DEĞİŞKEN TOP ÇAPI FORMÜLÜ açıkken büküm hesabında yan top çapı (sağ ile aynı olmalı). Kapalıyken sadece kayıt.' },
          { key: 'rightBallDiameterMm', label: 'SAĞ TOP ÇAPI', unit: 'mm', min: 1, max: 1000, desc: 'Sol ile aynı olmalı (formül sol top çapını kullanır).' },
          // 2026-11-20 — yukarıdakiler İÇ çap (parça oluk dibine oturur). DIŞ çap = kenar → üst-alt top bindirme kontrolü
          { key: 'upperBallOuterDiameterMm', label: 'ÜST TOP DIŞ ÇAPI', unit: 'mm', min: 1, max: 1000, desc: 'Kenar çapı — sadece bindirme kontrolü. Büküm hesabı iç çapla yapılır.' },
          { key: 'lowerBallOuterDiameterMm', label: 'ALT TOP DIŞ ÇAPI', unit: 'mm', min: 1, max: 1000, desc: 'Kenar çapı — sadece bindirme kontrolü. Büküm hesabı iç çapla yapılır.' },
          { key: 'leftBallOuterDiameterMm', label: 'SOL TOP DIŞ ÇAPI', unit: 'mm', min: 1, max: 1000, desc: 'Şimdilik sadece kayıt.' },
          { key: 'rightBallOuterDiameterMm', label: 'SAĞ TOP DIŞ ÇAPI', unit: 'mm', min: 1, max: 1000, desc: 'Şimdilik sadece kayıt.' },
          { key: 'defaultCenterDistanceMm', label: 'EKSEN MESAFESİ (NORMAL)', unit: 'mm', min: 1, max: 2000, desc: 'Çok açılıda NORMAL / TERS NORMAL kıvrımlar. Malzeme sertliği veya değişken top çapı formülü açıksa hesaplanan değer kullanılır.' },
          { key: 'centerDistanceMiddleRadiusMm', label: 'MERKEZ MESAFESİ (ÖNDEN BÜKÜM + SERPANTİN)', unit: 'mm', min: 1, max: 2000, nullable: true, desc: 'BOŞ BIRAKIN = otomatik: üst top yarıçapı + alt top yarıçapı + A (eksen kayması eklenmez). Değer girilirse çok açılı ÖNDEN BÜKÜM ve SERPANTİN her profilde o değeri kullanır.' },
          { key: 'defaultThetaDeg', label: 'THETA AÇISI', unit: '°', min: 0, max: 180 },
          {
            // 2026-11-28 (kullanıcı) — Downloads/261118_BendingRadius_Hesaplama_DeğişkenTopCapi.xlsx (backend Core/Models/RollGeometry)
            type: 'select',
            key: 'variableRollFormulaEnabled',
            label: 'DEĞİŞKEN TOP ÇAPI FORMÜLÜ',
            desc: 'AÇIK: büküm hesabı üst, alt ve yan topu ayrı çapla kullanır; merkez mesafesi = üst çap/2 + alt çap/2 + profil A + eksen kayması (220/220 + A 80 → 300,82). KAPALI: eski formül (tek top çapı, merkez 300,82 sabit). Tüm toplar 220 ve A 80 iken sonuç aynı.',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-12-22 (kullanıcı) — Downloads/261218_BendingRadius_Hesaplama_DeğişkenTopCapi.xlsx "18.12.2026 Gönye Denge Formülü"
            type: 'select',
            key: 'gonyeBalanceFormulaEnabled',
            label: 'GÖNYE DENGE (ALT TOP YAN TOPLARA HİZALI)',
            desc: 'Değişken top çapı formülü açıkken. AÇIK: yan toplar yerinde kalır, alt top yan toplara hizalanır (yan Ø − alt Ø)/2 kadar — alt büyükse aşağı, küçükse yukarı (280/220 → 30 mm aşağı); büküm hesabı da buna göre. Farkın nerede verileceği aşağıdaki ayardadır. GÖNYE OTOMATİK yerine geçer. KAPALI: eski. Çaplar eşitken fark yok.',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-12-24 (kullanıcı) — alt = yan × sin θ − (alt Ø − yan Ø) / 2
            type: 'select',
            key: 'gonyeBalanceAtStageEnabled',
            label: 'ÇAP FARKI NEREDE VERİLSİN',
            desc: "GÖNYE DENGE açıkken. STAGE'DE: gönye düz ofsetlerle alınır, alt top stage geçişinde hizalanır: yan ofset × sin θ − (alt Ø − yan Ø)/2 (280/220, Stage 2: 60 → 30). Alt top o kadar inemiyorsa stage reddedilir; çaplar farklıyken stage seçmeden büküm başlamaz. GÖNYEDE: eski; inemiyorsa gönye yapılmaz.",
            options: [
              { value: false, label: 'GÖNYEDE' },
              { value: true, label: "STAGE'DE" },
            ],
          },
          { key: 'centerDistanceAxisOffsetMm', label: 'MERKEZ MESAFESİ EKSEN KAYMASI', unit: 'mm', min: -20, max: 20, negative: true, desc: 'Değişken top çapı formülünde merkez mesafesine eklenir (SolidWorks: 300 + 0,82). MALZEME SERTLİĞİNE GÖRE EKSEN KAYMASI açıkken kullanılmaz.' },
          {
            // 2026-12-10 (kullanıcı)
            type: 'select',
            key: 'materialHardnessAxisOffsetEnabled',
            label: 'MALZEME SERTLİĞİNE GÖRE EKSEN KAYMASI',
            desc: 'AÇIK: ölçü ekranında seçilen malzeme (YUMUŞAK / NORMAL / SERT) eksen kaymasını belirler (Operatör Ayarları > BÜKÜM: 1,8 / 2,2 / 3 mm); merkez mesafesi = top çapı + profil A + kayma (değişken top çapı formülü kapalıyken de). KAPALI: eski davranış (sabit merkez mesafesi).',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-12-22 (kullanıcı) — stage'de sadece yan ofset + XA1 girilir
            type: 'select',
            key: 'stageLowerFromSideEnabled',
            label: 'STAGE ALT TOP YAN TOPTAN',
            desc: 'AÇIK: stage\'de sadece sol / sağ ofset ve XA1 girilir; alt ofset = sol ofset × sin θ (67,34 → 60), YA1 = 0 — üç topun üstü gönyedeki gibi aynı çizgide kalır. STAGE YAN OFSETİ OTOMATİK\'in önüne geçer. KAPALI: alt ve YA1 elle.',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-12-22 (kullanıcı)
            type: 'select',
            key: 'stageMoveFromDbEnabled',
            label: 'STAGE 1-3 AYARDAN',
            desc: 'AÇIK: Stage 2-3 de buradaki stage değerlerine gider, Stage 1 = gönye konumu (0; gönye ofseti 0 olan top güvenlik payında, 1 mm). KAPALI: eski kod sabitleri (Stage 1 3,75 / 10,5 / 3,75 — gönyeden bir o kadar ileri).',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            type: 'select',
            key: 'stageSideOffsetFromLowerEnabled',
            label: 'STAGE YAN OFSETİ OTOMATİK (KAYITTA)',
            desc: 'AÇIK: stage kaydedilirken sağ ve sol ofset alt ofsetten hesaplanır (alt ÷ sin θ: 60 → 67,34, 120 → 134,68). KAPALI: elle girilen değerler.',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-11-28 (kullanıcı) — stage'ler top çapına göre otomatik (backend RollGeometry.ApplyStageGeometry)
            type: 'select',
            key: 'stageAutoGeometryEnabled',
            label: 'STAGE OTOMATİK (TOP ÇAPINA GÖRE)',
            desc: "Sadece STAGE ALT TOP YAN TOPTAN KAPALIYKEN etkilidir. AÇIK: stage 1 (gönye) değişmez; diğer stage'lerde sağ/sol top alt ofsetten hesaplanan yere gider (alt ÷ sin θ: 60 → 67,34, 120 → 134,68). XA1/YA1 kayıtlı stage değerlerinden alınır (top çapı değişince stage ayarından girilmeli). KAPALI: kayıtlı stage değerleri.",
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-11-28 (kullanıcı) — gönye ofseti top çapına göre (backend RollGeometry.GonyeCorrection)
            type: 'select',
            key: 'gonyeAutoFromDiametersEnabled',
            label: 'GÖNYE OTOMATİK (TOP ÇAPINA GÖRE)',
            desc: "AÇIK: gönyede üç alt topun üstü aynı çizgide kalsın diye çap farkı düzeltilir (GÖNYE OFSETLERİ 220'lik toplar için). Alt top büyükse sağ ve sol top (alt çap − yan çap) ÷ 2 ÷ sin θ kadar fazla çıkar (280/220 → +33,67 mm); yan toplar büyükse alt top farkın yarısı kadar fazla çıkar. Stage'ler gönyeye göre aynı kalır. XA1/YA1 hesaplanmaz, stage ayarından girilmeli. KAPALI: düzeltme yok.",
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-12-10 (kullanıcı) — kod sabiti yok
            type: 'select',
            key: 'gonyeOffsetsFromSettingsEnabled',
            label: 'GÖNYE OFSETLERİ AYARDAN',
            desc: "AÇIK: gönye konumları GÖNYE sekmesindeki GÖNYE OFSETLERİ'nden alınır (sol / sağ / üst / alt; 0 = o top gönyede hareket etmez). KAPALI: eski sabitler (alt 10,5, sol 3,75; sağ ve üst hareket etmez).",
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
        ],
      },
      {
        // 2026-11-27 (kullanıcı) — çok açılıda uzatma uyarısı: operatör parça boyunu kendisi değiştirir
        title: 'ÇOK AÇILI — PARÇA UZATMA',
        fields: [
          {
            type: 'select',
            key: 'arcExtensionRequireLengthEdit',
            label: 'UZATMA GEREKİRSE',
            desc: 'ÖLÇÜLERİ DÜZELT: parça uzatılmalıysa devam edilemez, operatör ölçü ekranına dönüp parça boyunu (baştan uzatmada 1. düzlüğü de) kendisi artırır. ONAYLA & DEVAM: eski davranış.',
            options: [
              { value: true, label: 'ÖLÇÜLERİ DÜZELT' },
              { value: false, label: 'ONAYLA & DEVAM' },
            ],
          },
          {
            // 2026-11-27 (kullanıcı) — dairesel bükümde sensör ölçemezse bir şans daha
            type: 'select',
            key: 'circularMeasureRetryEnabled',
            label: 'DAİRESEL — ÖLÇÜM HATASINDA',
            desc: 'TEKRAR ÖLÇ SOR: geri esneme sensörü ölçemezse büküm bitmez, operatöre TEKRAR ÖLÇ / BÜKÜMÜ BİTİR sorulur (en fazla 5 kez). BÜKÜMÜ BİTİR: eski davranış.',
            options: [
              { value: true, label: 'TEKRAR ÖLÇ SOR' },
              { value: false, label: 'BÜKÜMÜ BİTİR' },
            ],
          },
          {
            // 2026-11-30 (kullanıcı: "aşırı bükülen işi başarılı diye kapatma") — backend MarkOverbent
            type: 'select',
            key: 'overbentJobFailedEnabled',
            label: 'AŞIRI BÜKÜLEN İŞ',
            desc: 'BAŞARISIZ SAY: geri esneme ölçümü hedef çaptan tolerans kadar küçükse (parça fazla bükülmüş, açılamaz) iş BAŞARISIZ kapanır, "AŞIRI BÜKÜM — TOLERANS DIŞI" yazar. Hata kaydı alınmaz, bakım kilidine sayılmaz. TAMAMLANDI SAY: eski davranış.',
            options: [
              { value: true, label: 'BAŞARISIZ SAY' },
              { value: false, label: 'TAMAMLANDI SAY' },
            ],
          },
          {
            // 2026-12-18 (kullanıcı: "tolerans dahilinde bitmemiş bile olsa tolerans dahilinde bitmiş desin") — backend ReportOutOfToleranceAsSuccess
            type: 'select',
            key: 'outOfToleranceShowSuccessEnabled',
            label: 'TOLERANS DIŞI BİTEN İŞ',
            desc: 'BAŞARILI GÖSTER: dairesel geri esneme son ölçümü tolerans dışında bitse de (fazla bükülmüş ya da en fazla iterasyon) iş TAMAMLANDI kapanır, ekranda İŞLEM TAMAM; gerçek ölçüm iş loguna "BÜKÜM BAŞARILI — TOLERANS DAHİLİNDE BİTİRİLDİ" satırıyla yazılır. Açıkken AŞIRI BÜKÜLEN İŞ ayarı kullanılmaz. Ölçüm hatası / iptal / acil stop etkilenmez. GERÇEK SONUÇ: eski davranış.',
            options: [
              { value: true, label: 'BAŞARILI GÖSTER' },
              { value: false, label: 'GERÇEK SONUÇ' },
            ],
          },
          {
            // 2026-12-18 (kullanıcı) — backend ExecuteSerpantineBendingHandler ön büküm
            type: 'select',
            key: 'serpantinePreBendEnabled',
            label: 'SERPANTİN — ÖN BÜKÜM',
            desc: 'AÇIK: sıfırlama dairesel gibi; sensör tarafındaki top hedefe kalkar, rotasyon karşı topa doğru stage XA1 + ek mesafe, sensör tarafı top stage konumuna iner, karşı top hedefe kalkar; 3/4 çevre, yan dayama onayı ve kalan rotasyon karşı topla (toplam rotasyon aynı). KAPALI: eski (sadece karşı top, sıfırlamada XA1 + 10 ek kaydırma).',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'serpantinePreBendExtraMm', label: 'SERPANTİN ÖN BÜKÜM EK ROTASYON', unit: 'mm', min: 0, max: 500, desc: 'Ön büküm rotasyonu = stage XA1 + bu değer.' },
          {
            // 2026-11-30 (kullanıcı) — renderer constants/capacityCatalog.ts (KAPASITE_KATALOGU_KADIR.xlsx)
            type: 'select',
            key: 'capacityCatalogAllProfilesEnabled',
            label: 'KAPASİTE KONTROLÜ',
            desc: 'TÜM PROFİLLER: çember ölçü ekranında kapasite kataloğu (min. çap, deformasyon, pekleşme) lama, dolu kare, dolu mil, boru, kare / dikdörtgen kutu, UPN, IPN ve HEB için çalışır; katalogda yazan stage dışındaki stage engellenir. SADECE LAMA: eski davranış (stage kontrolü yok).',
            options: [
              { value: true, label: 'TÜM PROFİLLER' },
              { value: false, label: 'SADECE LAMA' },
            ],
          },
          {
            // 2026-11-28 (kullanıcı) — top değişiminde rotasyonun önce gidip durduğu mesafe (backend Core/Models/SwapShortRotation)
            type: 'select',
            // 2026-12-09 (kullanıcı) 3. seçenek PARÇA BOYU / 2 — backend SwapShortRotationMode (eski bool SwapShortRotationDoubleXa1Enabled eşlenir)
            key: 'swapShortRotationMode',
            label: 'DAİRESEL — TOP DEĞİŞİMİ',
            desc: 'Top değişiminde rotasyon önce bu kadar gidip durur, bükmeyi yapan top geri çekilir, diğer top gelir, sonra rotasyon devam eder (büküm, düzeltme ve elle düzeltmede). |XA1| × 2: stage XA1 değerinin iki katı. |XA1| + A: eski davranış. PARÇA BOYU / 2: stage yerine parça boyunun yarısı kadar gider. Her seçenekte kısa rotasyon parçanın ucunu geçmez.',
            options: [
              { value: 'DOUBLE_XA1', label: '|XA1| × 2' },
              { value: 'XA1_PLUS_A', label: '|XA1| + A' },
              { value: 'HALF_PART', label: 'PARÇA BOYU / 2' },
            ],
          },
          {
            // 2026-11-29 (kullanıcı / mekanikçi) — top değişiminde boşluk alma (backend Application/Services/SwapSlackTakeUp)
            type: 'select',
            key: 'swapSlackTakeUpEnabled',
            label: 'TOP DEĞİŞİMİNDE BOŞLUK ALMA',
            desc: 'YAP: dairesel bükümde her top değişiminde bükmeyi yapan top geri çekildikten sonra, diğer top gelmeden önce üst top boşluk alır (pasolardaki boşluk almanın aynısı: boşluk alma mesafesi / basıncı ve BOŞLUK ALMA HIZI). Büküm, DEVAM ET, geri esneme düzeltmesi ve elle düzeltmede. YAPMA: eski davranış.',
            options: [
              { value: true, label: 'YAP' },
              { value: false, label: 'YAPMA' },
            ],
          },
          {
            // 2026-12-03 (kullanıcı: "almayı deneyecek, alamazsa devam edecek") — backend SlackFailure (Application/Services/SwapSlackTakeUp.cs)
            type: 'select',
            key: 'slackFailContinueEnabled',
            label: 'BOŞLUK ALINAMAZSA',
            desc: 'DEVAM ET: boşluk alma (pasoda, DEVAM ET sırasında ve top değişiminde) denenir; üst top hedefe / basınca gelemezse durdurulur, iş loguna uyarı yazılır, büküm devam eder (acil stop / faz / termik / iptal yine durdurur). İŞİ DURDUR: eski davranış, iş hata ile biter.',
            options: [
              { value: true, label: 'DEVAM ET' },
              { value: false, label: 'İŞİ DURDUR' },
            ],
          },
          {
            // 2026-12-09 (kullanıcı) — backend LowerSlackTakeUpEnabled / LowerSlackThresholdMm (Application/Services/LowerSlackTakeUp)
            type: 'select',
            key: 'lowerSlackTakeUpEnabled',
            label: 'BOŞLUĞU ALT TOP ALSIN',
            desc: 'AÇIK: her boşluk almadan önce alt topa bakılır; iş başındaki (sıkıştırmadan önceki) yerinden ALT TOP EŞİĞİ kadardan fazla aşağı inmişse alt top o yere sürülür ve boşluğu o alır, üst top o sefer boşluk almaz. Alt top gidemezse uyarı yazılır, boşluğu üst top alır. Dairesel, DEVAM ET, geri esneme düzeltmesi, elle düzeltme ve çok açılıda. KAPALI: hep üst top.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'lowerSlackThresholdMm', label: 'ALT TOP EŞİĞİ', unit: 'mm', min: 0.05, max: 10, desc: 'Alt top iş başındaki yerinden bu kadardan fazla aşağı inmişse boşluğu alt top alır. Vars. 0,2.' },
          {
            // 2026-12-07 (kullanıcı) — dairesel büküm ÇİFT ADIM (backend Core/Models/EvenStepPlan, CircularEvenStepEnabled)
            type: 'select',
            key: 'circularEvenStepEnabled',
            label: 'DAİRESEL ADIM SAYISI',
            desc: 'ÇİFT ADIM: encoder temasından hedefe kadarki mesafe her zaman çift sayıda eşit adımla gidilir — kalan adımın yarısı veya daha küçükse adımlara dağıtılır (adım büyür), yarısından büyükse 2 adım eklenir (adım küçülür); ilk pasoda 130/140 mm küçültmesi yok. ESKİ: sabit adım, son paso ne kalırsa.',
            options: [
              { value: true, label: 'ÇİFT ADIM' },
              { value: false, label: 'ESKİ' },
            ],
          },
          {
            // 2026-12-09 (kullanıcı) — backend CircularOddPasoRepeatEnabled
            type: 'select',
            key: 'circularOddPasoRepeatEnabled',
            label: 'ESKİ ADIMDA SON ADIM TEKRARI',
            desc: 'Sadece DAİRESEL ADIM SAYISI = ESKİ iken. Büküm hedefe ulaşınca (paso sayısı tek ya da çift) KARŞI TOP son adımı TEKRAR GERİ PAYI kadar geriden tekrarlar ve parçayı diğer tarafa gönderir. TEKRARLAMA: eski (hedefe ulaşınca biter).',
            options: [
              { value: true, label: 'KARŞI TOPTA TEKRARLA' },
              { value: false, label: 'TEKRARLAMA' },
            ],
          },
          {
            // 2026-12-11 (kullanıcı) — backend CircularOldStepDistributeEnabled (Core/Models/EvenStepPlan.DistributeOldStep)
            type: 'select',
            key: 'circularOldStepDistributeEnabled',
            label: 'ESKİ ADIMDA KALANI DAĞIT',
            desc: 'Sadece DAİRESEL ADIM SAYISI = ESKİ iken. Temastan hedefe kalan son adım, adımın yarısından KÜÇÜKSE ek paso yapılmaz, kalan diğer pasolara eşit dağıtılır (adım 30, mesafe 104 → 3 × 34,67; 1. pasoda 130/140 küçültmesi o işte yok). Yarısı veya büyükse ek paso (eski). EK PASO: eski.',
            options: [
              { value: true, label: 'PASOLARA DAĞIT' },
              { value: false, label: 'EK PASO' },
            ],
          },
          // 2026-12-09 (kullanıcı) — backend CircularOddPasoRepeatBackoffMm
          { key: 'circularOddPasoRepeatBackoffMm', label: 'TEKRAR GERİ PAYI', unit: 'mm', min: 0, max: 20, desc: 'Karşı topun tekrar pasosu hedefin bu kadar gerisinde büker (hedef 200, pay 1 → 199). 0 = hedefin aynısı. Vars. 1.' },
          {
            // 2026-11-29 (kullanıcı) — piston konum hedefi PLC'ye 0,1 mm'ye yukarı yuvarlanarak gider (backend Core/Models/PlcPositionTarget)
            type: 'select',
            key: 'positionTargetRoundUpEnabled',
            label: 'PİSTON HEDEFİ YUVARLAMA',
            desc: 'PLC piston hedefini 0,1 mm adımlarla alır. YUKARI: küsurat yukarı yuvarlanır (30,64 → 30,7) — küçük ileri hareketler (boşluk alma) kaybolmaz. AŞAĞI: eski davranış, küsurat atılır (30,64 → 30,6).',
            options: [
              { value: true, label: 'YUKARI' },
              { value: false, label: 'AŞAĞI' },
            ],
          },
          {
            // 2026-11-30 (kullanıcı) — bilgisayar kapatma / yeniden başlatma öncesi gönye (backend ShutdownReadinessService, UI SafeShutdownModal)
            type: 'select',
            key: 'safeShutdownGonyeEnabled',
            label: 'KAPATMADA GÖNYE',
            desc: 'AL: bilgisayar kapatılırken önce sorun kontrol edilir, makine gönyeye alınır (motor kapalıysa çalıştırılır), sonra hidrolik motor, fan ve alarm kapatılıp bilgisayar kapanır. ALMA: gönye atlanır, sadece motor, fan ve alarm kapatılır. Arızada (acil stop, termik, faz) gönyesiz ya da ZORLA KAPAT seçilebilir.',
            options: [
              { value: true, label: 'AL' },
              { value: false, label: 'ALMA' },
            ],
          },
          {
            // 2026-11-27 (kullanıcı) — parça boyu sıfırlama mesafesinden kısa girilemez
            type: 'select',
            key: 'partMinLengthCheckEnabled',
            label: 'EN KISA PARÇA BOYU',
            desc: 'KONTROL ET: parça boyu en az SIFIRLAMA MESAFESİ + EMNİYET PAYI olmalı; kısa parça ile büküm başlatılamaz. KONTROL ETME: eski davranış.',
            options: [
              { value: true, label: 'KONTROL ET' },
              { value: false, label: 'KONTROL ETME' },
            ],
          },
        ],
      },
      {
        // 2026-11-20 — üst-alt top kenarları (dış çap) birbirine değer (Core/Models/RollOverlap)
        title: 'ÜST-ALT TOP BİNDİRME KONTROLÜ',
        note: 'Açıkken profil A, top dış ve iç çap farkından küçükse büküm başlamaz (220 / 280 toplarda A en az 60 mm); üst / alt top kenarları çarpışacak konum hareketi yapılmaz, ileri jog ve basınç hareketi kenarlar yaklaşınca durdurulur.',
        fields: [
          {
            type: 'select',
            key: 'rollOverlapCheckEnabled',
            label: 'BİNDİRME KONTROLÜ',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          { key: 'rollOverlapMinClearanceMm', label: 'KENARLAR ARASI EN AZ BOŞLUK', unit: 'mm', min: 0, max: 50, desc: 'Üst ve alt top kenarları arasında bırakılacak pay.' },
          { key: 'rollOverlapJogMarginMm', label: 'JOG DURDURMA PAYI', unit: 'mm', min: 0, max: 50, desc: 'İleri jog sırasında kenarlar bu kadar yaklaşınca top durur.' },
        ],
      },
      {
        // 2026-12-02 (kullanıcı) — backend MaterialGroupSettingsEnabled
        title: 'MALZEME (BOŞ / DOLU)',
        fields: [
          {
            type: 'select',
            key: 'materialGroupSettingsEnabled',
            label: 'MALZEME (BOŞ / DOLU) AYARLARI',
            desc: 'AÇIK: kutu / boru (BOŞ) her zaman konumla, dolu mil / dolu kare / lama (DOLU) her zaman basınçla sıkıştırılır; sıkıştırma ve boşluk alma değerleri MALZEME (BOŞ / DOLU) AYARLARI sayfasından (büküm tipine göre). KAPALI: eski (profil ayarı + makine ayarları).',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
        ],
      },
      {
        // 2026-12-02 (kullanıcı) — ilk (adaptif) paso top değişiminde pasife geçen top (backend FirstPasoSwapPassiveRaiseMm)
        title: 'İLK PASO TOP DEĞİŞİMİ',
        fields: [
          { key: 'firstPasoSwapPassiveRaiseMm', label: 'İLK PASO PASİF TOP YÜKSEKLİĞİ', unit: 'mm', min: 0, max: 200, desc: 'Dairesel, top değişimli bükümde sadece İLK (adaptif) pasoda: aktiften pasife geçen top en geriye değil, en gerinin bu kadar önüne çekilir (bükme konumunu geçmez). Sonraki pasolarda pasif top yine en geriye gider. 0 = eski (en geri). Vars. 30.' },
        ],
      },
      {
        // 2026-12-01 (kullanıcı) — kısa parçada tek rotasyon (backend ShortPartSingleRotationFactor)
        title: 'KISA PARÇA',
        note: 'Profil başına sıkıştırma / rotasyon / yan dayama: Admin Ayarları > BÜKÜM > PROFİL BÜKÜM AYARLARI.',
        fields: [
          { key: 'shortPartSingleRotationFactor', label: 'KISA PARÇA KATSAYISI', unit: '× XA1', min: 0, max: 20, desc: 'Parça boyu bu katsayı × aktif stage XA1 değerinden kısaysa dairesel büküm profil ayarı ne olursa olsun TEK ROTASYON yapılır (Stage 2: 3 × 465 = 1395 mm). 0 = kural kapalı (vars. 3).' },
        ],
      },
      {
        // 2026-11-02 — makine yazılımına BAĞLI (StartJob okur)
        title: 'ÖN BÜKÜM (DAİRESEL)',
        note: 'Varsayılan KAPALI. Açtıktan sonra ilk bükümü makinenin başında izleyin.',
        fields: [
          {
            type: 'select',
            key: 'circularSinglePassPreBend',
            label: 'ÖN BÜKÜM TEK ROTASYON (DAİRESEL)',
            desc: 'AÇIK: 1. pasoda temas + adımdan sonra aktif top basılıyken parça tek seferde diğer uca sürülür (kısa rotasyon / vals değişimi yok); 2. paso diğer topu bükme konumu + adıma götürür, sonrası aynı. KAPALI: eski akış.',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
        ],
      },
      {
        title: 'ADAPTİF TEMAS (PASO 1)',
        fields: [
          { key: 'adaptiveJogSpeedPercent', label: 'TEMAS ARAMA HIZI', unit: '%', min: 5, max: 100, integer: true },
          { key: 'adaptiveSampleIntervalMm', label: 'ÖRNEK ARALIĞI', unit: 'mm', min: 0.1, max: 10, desc: 'Piston her bu kadar ilerlediğinde bir encoder örneği alınır.' },
          { key: 'adaptiveWindowSampleCount', label: 'PENCERE ÖRNEK SAYISI', min: 2, max: 50, integer: true, desc: 'Karşılaştırılan son örnek sayısı.' },
          { key: 'adaptiveEncoderStopToleranceMm', label: 'DURMA EŞİĞİ', unit: 'mm', min: 0.01, max: 5, desc: 'Pencere boyunca encoder bu kadardan az değişirse temas kabul edilir.' },
        ],
      },
    ],
  },
  {
    // 2026-12-03 (kullanıcı: 'admin ayarları çok karmaşık') — yan dayama ayarları BÜKÜM sekmesinden ayrıldı; cetvel kartları da burada
    tab: 'YAN DAYAMA',
    sections: [
      {
        // 2026-11-20 — yan dayama konum kontrolü (PLC FB_SideSupportPosition) + gönyede en geri
        title: 'YAN DAYAMA KONUM KONTROLÜ',
        note: 'Tuş takımında yan dayama cetvel değerine dokunarak konuma gönderilir; PLC hedefte durur ve konumu tutar. PLC programı eskiyse sadece elle (jog) çalışır.',
        fields: [
          { key: 'sideSupportPosTolMm', label: 'HEDEF PENCERESİ', unit: 'mm', min: 0.1, max: 10, desc: 'Kalan bu kadarsa hedefte sayılır.' },
          { key: 'sideSupportPosLeadMm', label: 'ERKEN DURMA PAYI', unit: 'mm', min: 0, max: 30, desc: 'Valf kapanırken yan dayamanın kayma mesafesi — makinede hedefi aşma miktarına göre ayarlayın.' },
          { key: 'sideSupportPosTimeoutS', label: 'HAREKET SÜRE SINIRI', unit: 'sn', min: 2, max: 120, integer: true },
          {
            type: 'select',
            key: 'sideSupportGonyeRetractEnabled',
            label: 'GÖNYEDE YAN DAYAMALARI EN GERİYE ÇEK',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          // 2026-11-23 — stage geçişinde de sıfıra
          {
            type: 'select',
            key: 'sideSupportStageRetractEnabled',
            label: 'STAGE GEÇİŞİNDE YAN DAYAMALARI SIFIRA ÇEK',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          { key: 'sideSupportGonyeRetractTimeoutS', label: 'GÖNYE GERİ ÇEKME SÜRE SINIRI', unit: 'sn', min: 3, max: 120, integer: true },
          { key: 'sideSupportGonyeRetractNoRulerSec', label: 'CETVELSİZ GERİ ÇEKME SÜRESİ', unit: 'sn', min: 1, max: 60, integer: true, desc: 'Sadece geri sınır KAPALI ve ofset 0 iken: cetvel okunamıyorsa yan dayamalar bu kadar süre geri sürülür.' },
          // 2026-11-20 — yan dayamalar mekanik en geriye inmez
          {
            type: 'select',
            key: 'sideSupportBackLimitEnabled',
            label: 'YAN DAYAMA GERİ SINIRI',
            desc: 'AÇIK: yan dayamalar sınırın gerisine gitmez (jog durur, konum reddedilir, gönyede sınıra çekilir). Sınır = bu değer veya o yan dayamanın ofseti (büyük olan).',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'sideSupportBackLimitMm', label: 'GERİ SINIR (EN GERİDEN)', unit: 'mm', min: 0, max: 50, desc: 'Kalibre cetvelde mekanik en geriden mesafe. Varsayılan 5 mm.' },
          { key: 'sideSupportBackLimitMarginMm', label: 'GERİ SINIR DURMA PAYI', unit: 'mm', min: 0, max: 30, desc: 'Elle geri sürerken sınırın bu kadar önünde durdurulur (okuma gecikmesi + kayma). Sınırın gerisine geçiyorsa büyütün.' },
        ],
      },
      {
        // 2026-11-20 — bükümde yan dayama konumları (büküm başlarken, sıkıştırmadan önce; iş boyunca orada kalır)
        title: 'BÜKÜMDE YAN DAYAMA KONUMLARI',
        note: 'Açıkken büküm başlarken (parça sıkılmadan önce) yan dayamalar bu konumlara gider, varınca durur ve iş boyunca orada kalır. Değerler tuş takımında görünen mm (ofsetli sıfırdan). Geri sınırın gerisindeki değer sınıra çekilir. Gidemezse büküm başlamaz.',
        fields: [
          {
            type: 'select',
            key: 'sideSupportBendEnabled',
            label: 'BÜKÜMDE YAN DAYAMALARI KONUMA GÖNDER',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-12-02 (kullanıcı) — backend SideSupportAfterSwapRetractEnabled
            type: 'select',
            key: 'sideSupportAfterSwapRetractEnabled',
            label: 'TOP DEĞİŞİMİNDE YAN DAYAMA',
            desc: 'Dairesel bükümde top değişiminde yeni tarafın yan dayamaları ne zaman gelsin. TOP İNDİKTEN SONRA: kısa rotasyon durur, aktif top pasife (geriye) iner, sonra yan dayamalar konuma gider (SABİT ve OTOMATİK). ESKİ: kısa rotasyon sırasında / durunca, top inmeden.',
            options: [
              { value: true, label: 'TOP İNDİKTEN SONRA' },
              { value: false, label: 'ESKİ' },
            ],
          },
          {
            // 2026-12-02 (kullanıcı) — dairesel SABİT: sensör tarafı top değişiminde (backend SideSupportFixedSecondSideAtSwapEnabled)
            type: 'select',
            key: 'sideSupportFixedSecondSideAtSwapEnabled',
            label: 'DAİRESEL — SABİT YAN DAYAMA ZAMANI',
            desc: 'Profilde yan dayama SABİT iken (dairesel). KARŞI TARAF ÖNCE: sıkıştırmadan önce sadece sensörün karşı tarafı gelir (sol sensör → sağ); sensör tarafı, parça o tarafa giderken top değişiminde kısa rotasyon durunca gelir, sonra ikisi de büküm boyunca yerinde kalır. İKİ TARAF ÖNCE: ikisi de sıkıştırmadan önce.',
            options: [
              { value: true, label: 'KARŞI TARAF ÖNCE' },
              { value: false, label: 'İKİ TARAF ÖNCE' },
            ],
          },
          {
            // 2026-12-01 (kullanıcı) — sağ ve sol aynı anda (backend SideSupportBothSidesParallelEnabled)
            type: 'select',
            key: 'sideSupportBothSidesParallelEnabled',
            label: 'YAN DAYAMA İKİ TARAF AYNI ANDA',
            desc: 'AÇIK: sağ ve sol yan dayamalar aynı anda gider (her taraf kendi sırasıyla — aynı anda en fazla 2 yan dayama): bükümde konumlama (SABİT), gönye ve stage geçişinde geri çekme. KAPALI: eski, tek tek (önce sağ, sonra sol).',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'topJawThicknessMm', label: 'TOP ÇENE KALINLIĞI', unit: 'mm', min: -50, max: 400, desc: 'Gövde ve mafsal bu kadar + kendi ek değeri kadar ileri çıkar.' },
          { key: 'rightBodyBendMm', label: 'SAĞ GÖVDE (EK)', unit: 'mm', min: -50, max: 400, desc: 'Hedef = çene kalınlığı + bu değer.' },
          { key: 'leftBodyBendMm', label: 'SOL GÖVDE (EK)', unit: 'mm', min: -50, max: 400, desc: 'Hedef = çene kalınlığı + bu değer.' },
          { key: 'rightJointBendMm', label: 'SAĞ MAFSAL (EK)', unit: 'mm', min: -50, max: 400, desc: 'Hedef = çene kalınlığı + bu değer.' },
          { key: 'leftJointBendMm', label: 'SOL MAFSAL (EK)', unit: 'mm', min: -50, max: 400, desc: 'Hedef = çene kalınlığı + bu değer.' },
          // 2026-11-23 — ölçüm aparatı mafsala çarpmasın
          {
            type: 'select',
            key: 'measureRetractJointEnabled',
            label: 'ÖLÇÜMDE GÖVDEYİ GERİ ÇEK',
            desc: 'Geri esneme ölçümünden önce ölçüm tarafındaki gövde geri sınıra çekilir, ölçümden sonra eski yerine döner. Geri çekilemezse ölçüm yapılmaz.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          {
            // 2026-11-28 (kullanıcı) — hatalı ölçümde gövde geride bekler (backend MeasureRetractRestoreOnlyOnSuccess)
            type: 'select',
            key: 'measureRetractRestoreOnlyOnSuccess',
            label: 'ÖLÇÜMDEN SONRA GÖVDE',
            desc: 'SORUNSUZ ÖLÇÜMDE DÖNSÜN: ölçüm hatalıysa gövde geride bekler (tekrar ölçümde ileri-geri gitmez), ölçüm sorunsuzsa konumuna döner, sonra düzeltme yapılır. HER ÖLÇÜMDE DÖNSÜN: eski davranış.',
            options: [
              { value: true, label: 'SORUNSUZ ÖLÇÜMDE DÖNSÜN' },
              { value: false, label: 'HER ÖLÇÜMDE DÖNSÜN' },
            ],
          },
          {
            // 2026-12-11 (kullanıcı) — backend MeasureShowBeforeBodyRestoreEnabled
            type: 'select',
            key: 'measureShowBeforeBodyRestoreEnabled',
            label: 'ÖLÇÜM ÖNCE EKRANA',
            desc: 'Dairesel geri esneme: ölçüm sonucu ekrana HEMEN gelir, gövde o sırada eski yerine döner (rotasyon / düzeltme gövde dönünce başlar). KAPALI: eski (ölçüm gövde dönünce gösterilir).',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          {
            // 2026-11-28 (kullanıcı) — dairesel: yan dayamalar top değişiminde (backend SideSupportPositionAtSwapEnabled)
            type: 'select',
            key: 'sideSupportPositionAtSwapEnabled',
            label: 'DAİRESEL — YAN DAYAMA ZAMANI',
            desc: 'TOP DEĞİŞİMİNDE: sıkıştırma ve sıfırlamada yan dayama gelmez; ön bükümden sonra rotasyon top değişiminde durunca parçanın gittiği taraf konuma gelir, sonraki top değişiminde öbür taraf. SIFIRLAMADA: eski davranış (sıfırlamayla sensör tarafı, ilk rotasyonda karşı taraf).',
            options: [
              { value: true, label: 'TOP DEĞİŞİMİNDE' },
              { value: false, label: 'SIFIRLAMADA' },
            ],
          },
          {
            // 2026-11-28 (kullanıcı) — rotasyonu durdurmadan (backend SideSupportAtSwapParallelEnabled)
            type: 'select',
            key: 'sideSupportAtSwapParallelEnabled',
            label: 'DAİRESEL — YAN DAYAMA SIRASINDA ROTASYON',
            desc: 'DURMADAN: yan dayamalar konuma giderken top değişimi ve rotasyon devam eder; sonraki paso bükmeden önce yan dayamaların bitmesi beklenir. Tek rotasyon ön bükümde rotasyon hiç durmaz; yan dayamaların başlama noktası aşağıdaki YAN DAYAMA BAŞLAMA ayarındadır. DURARAK: rotasyon durur, yan dayamalar gelir, sonra devam eder (eski).',
            options: [
              { value: true, label: 'DURMADAN' },
              { value: false, label: 'DURARAK' },
            ],
          },
          {
            // 2026-11-30 (kullanıcı) — yan dayamaya "git" komutunun verildiği rotasyon mesafesi (backend SideSupportTriggerAtXa1Enabled)
            type: 'select',
            key: 'sideSupportTriggerAtXa1Enabled',
            label: 'DAİRESEL — YAN DAYAMA BAŞLAMA',
            desc: '|XA1|: parça stage XA1 kadar ilerleyince yan dayamalar konuma gönderilir (rotasyon durmadan). |XA1| × 2: eski, kısa rotasyon mesafesinde. Büküm akışı (kısa rotasyon, top değişimi) değişmez. Sadece YAN DAYAMA SIRASINDA ROTASYON = DURMADAN iken geçerli.',
            options: [
              { value: true, label: '|XA1|' },
              { value: false, label: '|XA1| × 2' },
            ],
          },
          {
            // 2026-11-30 (kullanıcı) — makara her pasoda yukarı (backend Core/Models/ReelProgress)
            type: 'select',
            key: 'sideSupportReelProgressiveEnabled',
            label: 'DAİRESEL — MAKARA HER PASODA YUKARI',
            desc: 'AÇIK: büküm N pasoda bitecekse parçanın geldiği taraftaki makara her pasoda paso / N kadar yükselir, son pasoda üst sınırda olur (paso sayısı adaptif temastan sonra değişirse yeni sayıya göre). Yan dayama SABİT profillerde de çalışır. Büküm bitince iki makara üst sınırda kalır (geri esneme). Başlangıç = makara büküm konumu, üst sınır = izin verilen aralığın üstü − MAKARA ÜST PAYI. KAPALI: makara büküm konumunda sabit.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          {
            // 2026-12-01 (kullanıcı) — makara kademesi rotasyon bitince (backend SideSupportReelAfterRotationEnabled)
            type: 'select',
            key: 'sideSupportReelAfterRotationEnabled',
            label: 'MAKARA NE ZAMAN YÜKSELSİN',
            desc: 'ROTASYON BİTİNCE: rotasyon sırasında makara hiç hareket etmez; rotasyon bitince parçanın geldiği tarafın makarası sonraki adımına çıkar, varınca büküm sürer. ROTASYONLA BİRLİKTE: eski davranış (rotasyon başlarken).',
            options: [
              { value: true, label: 'ROTASYON BİTİNCE' },
              { value: false, label: 'ROTASYONLA BİRLİKTE' },
            ],
          },
          { key: 'sideSupportReelTopMarginMm', label: 'MAKARA ÜST PAYI', unit: 'mm', min: 0, max: 500, desc: 'Makara üst sınırı, izin verilen aralığın üstünden bu kadar aşağıda — kurs sonuna dayanmasın (vars. 100).' },
          { key: 'sideSupportSecondSideExtraMm', label: 'KARŞI TARAF EK MESAFE', unit: 'mm', min: 0, max: 500, desc: 'Dairesel bükümde karşı taraf yan dayamaları, ilk rotasyonda parça emniyet payı + stage XA1 + bu kadar ilerleyince gelir.' },
          {
            // 2026-11-28 (kullanıcı) — her tarafta üç yan dayamanın gönderilme sırası (backend Core/Models/SideSupportBendOrder)
            type: 'select',
            key: 'sideSupportBendOrder',
            label: 'YAN DAYAMA SIRASI',
            desc: 'Bükümde her taraftaki yan dayamalar bu sırayla konuma gider (sıkıştırmadan önce sıfıra çekmede de). M = MAFSAL, G = GÖVDE, K = MAKARA.',
            options: [
              { value: 'JOINT,BODY,REEL', label: 'M→G→K' },
              { value: 'JOINT,REEL,BODY', label: 'M→K→G' },
              { value: 'BODY,JOINT,REEL', label: 'G→M→K' },
              { value: 'BODY,REEL,JOINT', label: 'G→K→M' },
              { value: 'REEL,JOINT,BODY', label: 'K→M→G' },
              { value: 'REEL,BODY,JOINT', label: 'K→G→M' },
            ],
          },
          // 2026-11-27 (kullanıcı) — çok açılıda da aynı sıra
          {
            type: 'select',
            key: 'sideSupportArcEnabled',
            label: 'ÇOK AÇILIDA DA YAN DAYAMA',
            desc: 'AÇIK: çok açılı bükümde de dairesel ile aynı sıra — sıkıştırmadan sonra sensör tarafı, parça karşı topa varınca karşı taraf (sıfırlamadaki ek ileri sürüş düşülür). Segment aralarında ve sonda yerinde kalır.',
            options: [
              { value: false, label: 'KAPALI' },
              { value: true, label: 'AÇIK' },
            ],
          },
          {
            // 2026-11-28 (kullanıcı) — çok açılıda sadece kıvrım tarafı (backend SideSupportArcBendSideOnly)
            type: 'select',
            key: 'sideSupportArcBendSideOnly',
            label: 'ÇOK AÇILI — HANGİ TARAF',
            desc: 'SADECE KIVRIM TARAFI: sıkıştırmada yan dayama gelmez; sıfırlamadan sonra kıvrım başlamadan sadece kıvrımın yapılacağı taraf (sol sensör → sağ) konuma gelir, sensör tarafına dokunulmaz. İKİ TARAF: eski davranış.',
            options: [
              { value: true, label: 'SADECE KIVRIM TARAFI' },
              { value: false, label: 'İKİ TARAF' },
            ],
          },
          { key: 'rightReelBendMm', label: 'SAĞ MAKARA', unit: 'mm', min: -50, max: 400 },
          { key: 'leftReelBendMm', label: 'SOL MAKARA', unit: 'mm', min: -50, max: 400 },
        ],
      },
    ],
  },
  {
    tab: 'SIKIŞTIRMA',
    sections: [
      {
        title: 'PARÇA SIKIŞTIRMA',
        note: 'Üst top yürüme basıncını izleyerek iner, temas basınç artışında durur. Hedef konum bu değerlerle hesaplanır.',
        fields: [
          { key: 'upperLowerCenterDistanceMm', label: 'ÜST-ALT TOP MERKEZ MESAFESİ', unit: 'mm', min: 1, max: 2000, desc: 'Sıkıştırma konum hesabı (üst piston en üstte, alt mekanik limitte).' },
          { key: 'clampOverpressMm', label: 'SIKIŞTIRMA EKSTRA BASKI', unit: 'mm', min: 0, max: 10 },
        ],
      },
      {
        title: 'SIKIŞTIRMA ALGORİTMASI',
        note: 'Üst top yavaşlama noktasına (hedef − YAVAŞLAMA MESAFESİ) kadar hızlı iner, sonra YAVAŞ HIZ ile TEMAS BASINÇ ARTIŞI kadar basınç yükselince durur. HEDEFTE TEMAS seçiliyse yavaşlama noktasına varmadan basınç belirlenen kadar artarsa ACİL STOP yapılır. YAVAŞLAMA MESAFESİ 0 = eski davranış (hedefte / %95 noktasında yavaşlama).',
        fields: [
          {
            type: 'select',
            key: 'clampContactAtTargetEnabled',
            label: 'SIKIŞTIRMA YÖNTEMİ',
            desc: 'ESKİ: hedefin %95 noktasında yavaşlar, acil stop koruması yok.',
            options: [
              { value: true, label: 'HEDEFTE TEMAS' },
              { value: false, label: 'ESKİ (%95)' },
            ],
          },
          { key: 'clampTravelOverpressureBar', label: 'YOLDA ACİL STOP BASINÇ ARTIŞI', unit: 'bar', min: 1, max: 50, integer: true, desc: 'Hedefe giderken serbest yürüme basıncına göre bu kadar artış görülürse acil stop.' },
          // 2026-11-02 — %95 yerine mesafe: hedefe bu kadar mm kala yavaşla
          { key: 'clampSlowdownBeforeTargetMm', label: 'YAVAŞLAMA MESAFESİ', unit: 'mm', min: 0, max: 20, desc: 'Hedefe bu kadar mm kala yavaşlar ve temas arar (ör. 1 veya 2). 0 = eski davranış.' },
          { key: 'clampContactDeltaBar', label: 'TEMAS BASINÇ ARTIŞI', unit: 'bar', min: 1, max: 20, integer: true, desc: 'Yavaşlama noktasında okunan basınç + bu değer görülünce üst top durur (temas).' },
          { key: 'clampSlowSpeedPercent', label: 'YAVAŞ HIZ', unit: '%', min: 5, max: 100, integer: true, desc: 'Yavaşlama noktasından sonraki temas arama hızı. Sadece YAVAŞLAMA MESAFESİ 0 değilken kullanılır.' },
          { key: 'clampJogSpeedPercent', label: 'HIZLI İNİŞ HIZI', unit: '%', min: 5, max: 100, integer: true, desc: 'Yavaşlama noktasına kadar üst topun iniş hızı.' },
          { key: 'clampSlowdownPercentOfTarget', label: 'ESKİ YÖNTEM YAVAŞLAMA NOKTASI', unit: '%', min: 50, max: 100, integer: true, desc: 'Sadece ESKİ yöntem + YAVAŞLAMA MESAFESİ 0 iken: hedefin bu yüzdesinde yavaşlar.' },
          { key: 'clampStabilizeMs', label: 'BASINÇ OTURMA BEKLEMESİ', unit: 'ms', min: 0, max: 2000, integer: true, nullable: true, desc: 'Yavaşladıktan sonra taban basıncı okumadan önce bekleme. Boş = 50 ms.' },
          { key: 'clampStartupIgnoreMs', label: 'KALKIŞ BASINCINI YOK SAY', unit: 'ms', min: 0, max: 3000, integer: true, nullable: true, desc: 'Hareket başında basınç sıçraması bu süre yok sayılır. Boş = 500 ms.' },
          { key: 'clampOverpressureConfirmSamples', label: 'ACİL STOP ONAY ÖRNEĞİ', min: 1, max: 20, integer: true, nullable: true, desc: 'Yolda eşik üstü basınç bu kadar ardışık okumada (100 ms arayla) görülürse acil stop. Boş = 2.' },
          { key: 'clampTimeoutSec', label: 'SIKIŞTIRMA ZAMAN AŞIMI', unit: 'sn', min: 3, max: 120, integer: true, nullable: true, desc: 'Bu sürede temas olmazsa sıkıştırma hata ile durur. Boş = 15 sn.' },
          // 2026-12-01 (kullanıcı) — KONUM (basınçsız) sıkıştırma güvenlik sınırı (backend ClampPositionMaxPressureBar)
          { key: 'clampPositionMaxPressureBar', label: 'KONUM SIKIŞTIRMA BASINÇ SINIRI', unit: 'bar', min: 0, max: 250, integer: true, desc: 'Profil büküm ayarında sıkıştırma KONUM (basınçsız) seçili profillerde: üst top hedefe giderken S1 bu değere ulaşırsa durur ve sıkıştırma hatalı olur. 0 = kapalı (basınç hiç okunmaz).' },
        ],
      },
      {
        title: 'BOŞLUK ALMA HIZI',
        fields: [{ key: 'slackSpeedPercent', label: 'BOŞLUK ALMA HIZI', unit: '%', min: 5, max: 100, integer: true }],
      },
      {
        title: 'ÇEMBER — BOŞLUK ALMA',
        fields: [
          { key: 'circularSlackDistanceMm', label: 'BOŞLUK ALMA MESAFESİ', unit: 'mm', min: 0, max: 10, desc: '0 = basınç modu.' },
          { key: 'circularSlackPressureBar', label: 'BOŞLUK ALMA BASINCI', unit: 'bar', min: 0, max: 300, integer: true },
          { key: 'circularAdaptiveInitialSlackDistanceMm', label: 'PASO 1 ÖNCESİ BOŞLUK', unit: 'mm', min: 0, max: 10, nullable: true, desc: 'Boş = boşluk alma mesafesi kullanılır.' },
        ],
      },
      {
        title: 'ÇOK AÇILI — BOŞLUK ALMA',
        fields: [
          { key: 'arcSlackDistanceMm', label: 'BOŞLUK ALMA MESAFESİ', unit: 'mm', min: 0, max: 10, desc: '0 = basınç modu.' },
          { key: 'arcSlackPressureBar', label: 'BOŞLUK ALMA BASINCI', unit: 'bar', min: 0, max: 300, integer: true },
          { key: 'arcAdaptiveInitialSlackDistanceMm', label: 'İLK SEGMENT PASO 1 ÖNCESİ BOŞLUK', unit: 'mm', min: 0, max: 10, nullable: true, desc: 'Boş = boşluk alma mesafesi kullanılır.' },
        ],
      },
      {
        title: 'DİĞER METOTLAR — BOŞLUK ALMA',
        fields: [
          { key: 'defaultSlackDistanceMm', label: 'BOŞLUK ALMA MESAFESİ', unit: 'mm', min: 0, max: 10 },
          { key: 'defaultSlackPressureBar', label: 'BOŞLUK ALMA BASINCI', unit: 'bar', min: 0, max: 300, integer: true },
          { key: 'adaptiveInitialSlackDistanceMm', label: 'PASO 1 ÖNCESİ BOŞLUK', unit: 'mm', min: 0, max: 10, nullable: true },
        ],
      },
    ],
  },
  {
    tab: 'ÖLÇÜM & SENSÖR',
    sections: [
      {
        title: 'GERİ ESNEME ÖLÇÜMÜ',
        fields: [
          { key: 'defaultToleranceMm', label: 'GERİ ESNEME TOLERANSI', unit: 'mm', min: 0.01, max: 500 },
          { key: 'minMeasurableArcLengthMm', label: 'ÖLÇÜLEBİLİR EN KISA YAY', unit: 'mm', min: 0, max: 10000, nullable: true, desc: 'Boş = eşik yok.' },
        ],
      },
      {
        // 2026-12-02 (kullanıcı) — backend MeasureValidation* (Application/Services/MeasurementValidation)
        title: 'ÖLÇÜM DOĞRULAMA',
        note: 'Dairesel ve çok açılı geri esneme ölçümü. Her ölçümde pnömatik birkaç kez gidip okur; birbirine yakın ölçümlerin ortalaması kullanılır.',
        fields: [
          {
            type: 'select',
            key: 'measureValidationEnabled',
            label: 'ÖLÇÜM DOĞRULAMA',
            desc: 'AÇIK: her ölçümde (dairesel + çok açılı) sensör parça yerindeyken tekrar tekrar ölçer — pnömatik uzar, okur, ÖLÇÜM PNÖMATİĞİ GERİ ÇEKME BEKLEMESİ kadar geri çekilir, tekrar uzar — alınan ölçümler içinde (sırası önemsiz, arada sapık ölçüm olabilir) YAKIN ÖLÇÜM SAYISI kadarı birbirine YAKINLIK içinde olunca ortalaması alınır. EN FAZLA DENEME içinde bulunamazsa: dairesel → o sensör hata yapmış sayılır, parça düzeltmesiz diğer sensöre gider (iki sensör de tutarsızsa iş durur); çok açılı → iş durur. Parça her geçişte daha çok bükülür, ölçüm bir öncekinden (hangi sensör ölçtüyse) küçük olmalı — ne kadar küçük olduğu önemli değil. Dairesel: öncekinden BÜYÜME İZNİ kadardan fazla BÜYÜKSE parça düzeltme yapılmadan diğer sensöre gönderilip orada ölçülür; o daha küçük ölçerse ilk sensör hata yapmıştır, düzeltme doğru ölçüme göre yapılır. Bir sensör SENSÖR HATA UYARISI kadar hata yaparsa büküm sonunda kalibrasyon uyarısı verilir. KAPALI: tek ölçüm.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'measureValidationConvergeMm', label: 'YAKINLIK', unit: 'mm', min: 0.1, max: 50, desc: 'Seçilen ölçümlerin en büyüğü ile en küçüğü arasındaki fark (çap) bu kadar veya azsa tutarlı sayılır. Vars. 3.' },
          {
            // 2026-12-17 (kullanıcı) — backend MeasureExpectedDropEnabled
            type: 'select',
            key: 'measureExpectedDropEnabled',
            label: 'BEKLENEN KÜÇÜLME',
            desc: 'AÇIK (dairesel): her ölçüm, önceki ölçümden (önceki − hedef) farkının ORAN kadarı küçük olmalı. Örnek: hedef 1800, önceki 2000, %20 → en fazla 1960. Daha büyük ölçerse sensör parça yerindeyken birbirine YAKINLIK kadar yakın 2 okuma bulana kadar tekrar ölçer, ortalamasıyla düzeltme ve büküme devam eder; bulamazsa diğer sensörle ölçülür. KAPALI = eski.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'measureExpectedDropPercent', label: 'BEKLENEN KÜÇÜLME ORANI', unit: '%', min: 1, max: 90, desc: '(Önceki − hedef) farkının bu yüzdesi kadar küçülme beklenir. Vars. 20.' },
          { key: 'measureExpectedDropConvergeMm', label: 'BEKLENEN KÜÇÜLME — 2 OKUMA YAKINLIĞI', unit: 'mm', min: 0.5, max: 50, desc: 'Küçülme yoksa aranan 2 okumanın çap farkı en fazla bu kadar. Vars. 5.' },
          { key: 'measureValidationRiseMm', label: 'BÜYÜME İZNİ', unit: 'mm', min: 0, max: 50, desc: 'Parça her geçişte ütülenir, ölçüm küçülmeli. Öncekinden bu kadardan fazla büyükse şüpheli. Vars. 3.' },
          // 2026-12-03 (kullanıcı) — backend MeasureConfirmReadings
          { key: 'measureConfirmReadings', label: 'YAKIN ÖLÇÜM SAYISI', min: 2, max: 10, integer: true, desc: 'Pnömatik her seferinde gidip okur ve geri çekilir. Alınan ölçümler içinde (sırası önemsiz) bu kadarı birbirine YAKINLIK içinde olunca ortalaması kabul edilir. (Sensör denemesindeki OKUMA SAYISI farklıdır: tek temas içindeki sabitlenme okumaları.) ÖLÇÜM SAYISI TOLERANS SEÇİMİNE GÖRE açıksa sadece HASSAS ÜRETİMDE; STANDART ÜRETİMDE tek ölçüm. Vars. 3.' },
          { key: 'measureValidationMaxAttempts', label: 'EN FAZLA DENEME', min: 2, max: 30, integer: true, desc: 'Bir ölçümde pnömatik en fazla bu kadar gidip okur. Dairesel: bulunamazsa o sensör hata yapmış sayılır, diğer sensörle devam; çok açılı: iş durur. Vars. 10.' },
          {
            // 2026-12-09 (kullanıcı) — backend MeasureReadingsByProductionLevelEnabled (Core/Models/ProductionLevel)
            type: 'select',
            key: 'measureReadingsByProductionLevelEnabled',
            label: 'ÖLÇÜM SAYISI TOLERANS SEÇİMİNE GÖRE',
            desc: 'AÇIK: ana ekrandaki TOLERANS seçimi HASSAS ÜRETİM ise YAKIN ÖLÇÜM SAYISI kadar ölçüm, STANDART ÜRETİM ise TEK ölçüm ile karar verilir (kol bekleme, temas, öncekinden büyükse diğer sensörle doğrulama ve sensör hata uyarısı aynen). KAPALI: her zaman YAKIN ÖLÇÜM SAYISI.',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          // 2026-12-02 (kullanıcı) — backend MeasureSensorErrorWarnCount
          { key: 'measureSensorErrorWarnCount', label: 'SENSÖR HATA UYARISI', min: 1, max: 50, integer: true, desc: 'Dairesel: bir sensör bu işte bu kadar (veya daha fazla) hatalı ölçüm yaparsa büküm sonunda kalibrasyonunu kontrol edin uyarısı verilir. Vars. 2.' },
          {
            // 2026-12-02 (kullanıcı) — backend MeasureArmRestEnabled / MeasureArmRestMaxMs
            type: 'select',
            key: 'measureArmRestEnabled',
            label: 'ÖLÇÜMDEN ÖNCE KOL GERİ GELSİN',
            desc: 'AÇIK: her ölçümden önce ölçüm kolu geri çekilir ve sensör okuması durana kadar beklenir (kol tam inmeden yeni ölçüme başlanmaz). Kol en uzun bekleme süresinde gelmezse ölçüm hatalı sayılır. KAPALI: eski (beklemeden).',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'measureArmRestMaxMs', label: 'KOL EN UZUN BEKLEME', unit: 'ms', min: 1000, max: 60000, integer: true, desc: 'Ölçüm kolunun geri gelmesi için en uzun bekleme. Vars. 10000.' },
        ],
      },
      {
        title: 'GERİ ESNEME DÜZELTMESİ',
        fields: [
          { key: 'springbackMaxIterations', label: 'ÇEMBER EN FAZLA İTERASYON', min: 1, max: 20, integer: true },
          { key: 'arcMeasureMaxIterations', label: 'ÇOK AÇILI EN FAZLA İTERASYON', min: 1, max: 20, integer: true },
          { key: 'springbackRotationOnlyMaxMm', label: 'SADECE ROTASYON SINIRI', unit: 'mm', min: 0, max: 500, desc: 'Çap farkı bu kadar veya altındaysa düzeltme bükümü yapılmaz, sadece rotasyon.' },
          // 2026-12-02 (kullanıcı) — backend SpringbackFinalRotationMaxMm
          { key: 'springbackFinalRotationMaxMm', label: 'SON ROTASYON EŞİĞİ', unit: 'mm', min: 0, max: 500, desc: 'Dairesel: ölçülen çap hedefin üstünde ve fark toleranstan büyük ama bu değerden küçük/eşitse piston itilmez. SADECE ROTASYON + TEKRAR ÖLÇÜM açıkken: sadece rotasyon yapılır ve karşı tarafta tekrar ölçülür (üstü = düzeltme). Kapalıyken: bir son rotasyon, tekrar ölçülmez, büküm BAŞARILI biter. 0 = kapalı. Çok açılıda geçerli değil. Vars. 15.' },
          {
            // 2026-12-11 (kullanıcı) — backend SpringbackRotationOnlyRemeasureEnabled
            type: 'select',
            key: 'springbackRotationOnlyRemeasureEnabled',
            label: 'SADECE ROTASYON + TEKRAR ÖLÇÜM',
            desc: 'Dairesel: fark SON ROTASYON EŞİĞİ (15) veya altındaysa piston itilmez, aktif top GERİ PAY kadar geri çekilip sadece rotasyon yapılır (son tekrar pasosu gibi), parçanın gittiği tarafta TEKRAR ölçülür; bir sensör toleransa girene kadar sürer. Üstü = düzeltme (SADECE ROTASYON SINIRI kullanılmaz). ESKİ: yürüt ve bitir + 50 mm sınırı.',
            options: [
              { value: true, label: 'TEKRAR ÖLÇ' },
              { value: false, label: 'ESKİ' },
            ],
          },
          // 2026-12-11 (kullanıcı) — backend SpringbackRotationOnlyBackoffMm
          { key: 'springbackRotationOnlyBackoffMm', label: 'SADECE ROTASYON GERİ PAYI', unit: 'mm', min: 0, max: 20, desc: 'Sadece rotasyonda aktif top son bükme konumundan bu kadar geri çekilip rotasyon yapar (art arda sadece rotasyonda birikmez). 0 = yerinde. Vars. 1.' },
          // 2026-11-29 (kullanıcı): eski PLC geri esneme ölçümünün alanları kaldırıldı (springbackStableTimeMs, springbackIncreaseThresholdMm,
          // springbackMinThresholdMm — kodda okunmuyordu; bugünkü ölçüm Measure* ayarlarını kullanır). DB kolonları duruyor, gerekirse geri eklenir.
        ],
      },
      {
        // EXCEL 25 — envanter: backend docs/SURELER.md. Boş = koddaki eski sabit (davranış aynı).
        title: 'SÜRELER',
        note: 'Ölçüm ve duraklama süreleri. Boş bırakılırsa makinenin bugüne kadarki sabit değeri kullanılır. Değiştirdikten sonra ölçüm sonuçlarını eski değerle karşılaştırın.',
        fields: [
          { key: 'measurePneumaticExtendWaitMs', label: 'ÖLÇÜM PNÖMATİĞİ UZATMA BEKLEMESİ', unit: 'ms', min: 500, max: 15000, integer: true, nullable: true, desc: 'Ölçüm çubuğunun parçaya oturması için. Boş = 5000 ms.' },
          { key: 'measurePneumaticRetractWaitMs', label: 'ÖLÇÜM PNÖMATİĞİ GERİ ÇEKME BEKLEMESİ', unit: 'ms', min: 500, max: 15000, integer: true, nullable: true, desc: 'Ölçüm çubuğunun tam geri çekilmesi için. Boş = 5000 ms.' },
          { key: 'measureSampleDurationMs', label: 'ÖLÇÜM ÖRNEKLEME SÜRESİ', unit: 'ms', min: 1000, max: 15000, integer: true, nullable: true, desc: 'Sensörün okunduğu süre. Boş = 5000 ms.' },
          {
            // 2026-11-28 (kullanıcı) — temas + sabitlenme ile ölçüm (backend SpringbackExperimentalMeasureHandler.MeasureStableAsync)
            type: 'select',
            key: 'measureStableWindowEnabled',
            label: 'ÖLÇÜM YÖNTEMİ',
            desc: "SABİTLENİNCE: pnömatik uzamadan önce sensörün boştaki değeri alınır; sadece bundan TEMAS EŞİĞİ kadar ayrılan okumalar kullanılır (temas öncesi değerler sayılmaz). Temastan sonra art arda OKUMA SAYISI kadar okuma ± TOLERANS içinde kalınca sabit sayılır, ölçüm bu okumaların ortalamasıdır (ilk vuruş piki sayılmaz). Sabitlenince hemen biter; uzatma bekleme + örnekleme süresi içinde olmazsa ölçüm hatalı. KAYAN PENCERE: eski (sabit bekleme + 5'lik ortalamaların en büyüğü).",
            options: [
              { value: true, label: 'SABİTLENİNCE' },
              { value: false, label: 'KAYAN PENCERE' },
            ],
          },
          { key: 'measureSettleMs', label: 'ŞOK BEKLEMESİ', unit: 'ms', min: 0, max: 10000, integer: true, desc: MEASURE_SETTLE_DESC },
          { key: 'measureStableSampleCount', label: 'SABİTLENME OKUMA SAYISI', unit: 'adet', min: 2, max: 50, integer: true, desc: 'Art arda bu kadar okuma tolerans içinde olunca sabit sayılır (vars. 10).' },
          { key: 'measureStableTolerancePulses', label: 'SABİTLENME TOLERANSI', unit: '± pulse', min: 0, max: 10000, integer: true, desc: '1 pulse = 0,0005 mm → ±4 pulse = ±0,002 mm (vars. 4).' },
          { key: 'measureContactMinPulses', label: 'TEMAS EŞİĞİ', unit: 'pulse', min: 1, max: 100000, integer: true, desc: 'Sensör boştaki değerden en az bu kadar ayrılınca temas sayılır (vars. 100 = 0,05 mm).' },
          {
            // 2026-11-28 (kullanıcı) — tüm sensör okumaları iş loguna (backend MeasureLogSamplesEnabled)
            type: 'select',
            key: 'measureLogSamplesEnabled',
            label: 'ÖLÇÜM OKUMALARINI KAYDET',
            desc: "AÇIK: SABİTLENİNCE ölçümünde sensörün tüm okumaları (ms : ham pulse; temas başı ! , sabit sayılan * işaretli) büküm loguna yazılır, Büküm Geçmişi'nde görülür. KAPALI: sadece özet.",
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'circularSlackPressureSettleMs', label: 'ÇEMBER — BOŞLUK ALMA BASINÇ BEKLEMESİ', unit: 'ms', min: 0, max: 5000, integer: true, nullable: true, desc: 'Geri esneme düzeltmesinde basınçla boşluk aldıktan sonra. Boş = 1000 ms.' },
          { key: 'circularIterationPauseMs', label: 'ÇEMBER — İTERASYON ARASI DURAKLAMA', unit: 'ms', min: 0, max: 5000, integer: true, nullable: true, desc: 'Geri esneme düzeltmesinde her iterasyon sonunda. Boş = 500 ms.' },
        ],
      },
      {
        title: 'YARIÇAP SENSÖRLERİ (GT2)',
        fields: [
          { key: 'radiusSensorMmPerPulse', label: 'PULSE BAŞINA MM', unit: 'mm', min: 0.000001, max: 1 },
          // 2026-12-01 (kullanıcı) — ölçüm formülü: R = (L² + H²) / 2H − rulman çapı / 2 (backend SlpisLMm / SlpisRulmanCapMm / MeasureSubtractRollerRadiusEnabled)
          // 2026-12-10 (kullanıcı) — L sensör başına: SOL = slpisLMm (eski tek alan), SAĞ = slpisLRightMm (migration eski L'yi kopyaladı)
          { key: 'slpisLMm', label: 'SOL SENSÖR YARIM AÇIKLIĞI (L)', unit: 'mm', min: 1, max: 1000, desc: 'SOL yarıçap sensörünün ölçüm aparatında iki dayanma noktası arasındaki mesafenin yarısı. Formül: R = (L² + H²) / 2H. Bükümdeki ölçüm ve sensör denemesi SOL sensörde bu değeri kullanır (vars. 70).' },
          { key: 'slpisLRightMm', label: 'SAĞ SENSÖR YARIM AÇIKLIĞI (L)', unit: 'mm', min: 1, max: 1000, desc: 'SAĞ yarıçap sensörünün ölçüm aparatında iki dayanma noktası arasındaki mesafenin yarısı. Formül: R = (L² + H²) / 2H. Bükümdeki ölçüm ve sensör denemesi SAĞ sensörde bu değeri kullanır (güncellemede SOL değeri kopyalandı).' },
          { key: 'slpisRulmanCapMm', label: 'ÖLÇÜM RULMANI ÇAPI', unit: 'mm', min: 1, max: 200, desc: 'Ölçüm aparatının parçaya değen rulmanlarının çapı. RULMAN DÜZELTMESİ açıkken hesaplanan yarıçaptan bu çapın yarısı düşülür (vars. 35).' },
          {
            type: 'select',
            key: 'measureSubtractRollerRadiusEnabled',
            label: 'RULMAN DÜZELTMESİ',
            desc: 'AÇIK: rulmanlar parçanın dış yüzüne değdiği için hesaplanan yarıçaptan rulman çapının yarısı düşülür, çap = 2 × düzeltilmiş yarıçap. AI eski kayıtları otomatik çevirerek eşleştirir. KAPALI: eski formül (düzeltme yok).',
            options: [
              { value: true, label: 'AÇIK' },
              { value: false, label: 'KAPALI' },
            ],
          },
          { key: 'leftRadiusSensorZeroOffsetMm', label: 'SOL SENSÖR SIFIR OFSETİ', unit: 'mm', min: -1000, max: 1000, negative: true },
          { key: 'rightRadiusSensorZeroOffsetMm', label: 'SAĞ SENSÖR SIFIR OFSETİ', unit: 'mm', min: -1000, max: 1000, negative: true },
        ],
      },
    ],
  },
  {
    // 2026-11-02 — test sekmesi (sonradan kaldırılacak). Tuşlar AdminSettingsPage TestToolsCard'da.
    tab: 'TEST',
    sections: [
      {
        title: 'YAĞ ISITMA AYARLARI',
        note: 'Önce gönye alınır; sonra 4 top aynı anda ileri-geri (sağ/sol: max kurs − 20 mm, üst/alt: 50 mm) ve rotasyon her turda yön değiştirerek döner — yağ hedef sıcaklığa ulaşana kadar.',
        fields: [
          { key: 'oilHeatingTargetTempC', label: 'HEDEF YAĞ SICAKLIĞI', unit: '°C', min: 10, max: 70, integer: true },
          { key: 'oilHeatingSpeedPercent', label: 'HAREKET HIZI', unit: '%', min: 5, max: 100, integer: true },
          { key: 'oilHeatingMaxMinutes', label: 'EN UZUN SÜRE', unit: 'dk', min: 1, max: 240, integer: true, desc: 'Hedefe ulaşılmasa da bu sürede program durur.' },
        ],
      },
    ],
  },
]

// ── Yan dayama cetvelleri (2026-11-19) — YAN DAYAMA sekmesinde (2026-12-03'e kadar ÖLÇÜM & SENSÖR) SideRulerCards ile çizilir (canlı değer +
// EN GERİ / EN İLERİ / SIFIR düğmeleri). Alan adları backend MachineSettings <key>RulerRawMin/RawMax/StrokeMm/OffsetMm/
// Calibrated (Api PUT kopyası SettingsController). Aralıklar SideSupportRulerCalibration.Validate ile aynı.
export const SIDE_RULER_FIELD_DEFS = (key: SideRulerKey): { rawMin: FieldDef; rawMax: FieldDef; strokeMm: FieldDef; offsetMm: FieldDef; calibrated: FieldDef } => {
  const k = sideRulerSettingKeys(key)
  return {
    rawMin: { key: k.rawMin, label: 'EN GERİ HAM DEĞER', min: 0, max: 4095, integer: true },
    rawMax: { key: k.rawMax, label: 'EN İLERİ HAM DEĞER', min: 0, max: 4095, integer: true },
    strokeMm: { key: k.strokeMm, label: 'STROK', unit: 'mm', min: 1, max: 2000 },
    offsetMm: { key: k.offsetMm, label: 'SIFIR OFSETİ', unit: 'mm', min: -2000, max: 2000, negative: true },
    calibrated: {
      type: 'select',
      key: k.calibrated,
      label: 'KALİBRASYON',
      options: [
        { value: true, label: 'KALİBRE EDİLDİ' },
        { value: false, label: 'KALİBRE EDİLMEDİ' },
      ],
    },
  }
}

export const SIDE_RULER_FIELDS: FieldDef[] = SIDE_RULERS.flatMap((r) => Object.values(SIDE_RULER_FIELD_DEFS(r.key)))

// ── GÜVENLİ GÖNYE (2026-11-19) — GÖNYE & STAGE sekmesinde. Alanlar MachineSettings (Api + DataApi PUT kopyası).
// HER gönye güvenlidir (aç/kapa yok); aralıklar SettingsController ile birebir.
export const SAFE_GONYE_SECTION: SectionDef = {
  title: 'GÜVENLİ GÖNYE',
  note: 'Her gönyede toplar son bilinen konumdan beklenen mesafeyle karşılaştırılır. Beklenenden erken duran top ENGEL sayılır: top hemen ileri alınır, cetvel sıfırlanmaz, gönye durur.',
  fields: [
    { key: 'safeGonyeToleranceMm', label: 'ENGEL TOLERANSI', unit: 'mm', min: 1, max: 100, desc: 'Gidilen mesafe beklenenden bu kadar kısaysa ENGEL.' },
    { key: 'safeGonyeSpeedPercent', label: 'GÜVENLİ GÖNYE HIZI', unit: '%', min: 10, max: 100, integer: true, desc: 'Geri çekme hızı. Düşük hız basıncı erken yükseltebilir — gönye %100 ile denendi.' },
    { key: 'safeGonyeReliefMm', label: 'RAHATLATMA MESAFESİ', unit: 'mm', min: 0, max: 50, desc: 'Engelde top bu kadar İLERİ alınır (sıkışan el / alet kurtulsun). 0 = ileri alma yok.' },
    { key: 'safeGonyeReliefSpeedPercent', label: 'RAHATLATMA HIZI', unit: '%', min: 10, max: 100, integer: true },
    { key: 'safeGonyeMaxAgeDays', label: 'SON KONUM GEÇERLİLİK SÜRESİ', unit: 'gün', min: 1, max: 365, integer: true, desc: 'Daha eski kayıtla beklenen bilinmiyor sayılır — operatör onayı istenir.' },
    { key: 'rulerConnectionLossSec', label: 'BAĞLANTI KESİNTİSİ EŞİĞİ', unit: 'sn', min: 1, max: 600, integer: true, desc: 'PLC bağlantısı bu süreden uzun koparsa cetveller geçersiz sayılır.' },
    {
      type: 'select',
      key: 'safeGonyeOvertravelAction',
      label: 'FAZLA GİTME DAVRANIŞI',
      desc: 'Top beklenen + toleranstan fazla giderse. UYAR: durduğu yer mekanik son kabul edilir, uyarı yazılır.',
      options: [
        { value: 'WARN', label: 'UYAR' },
        { value: 'STOP', label: 'DURDUR' },
      ],
    },
  ],
}

export const MACHINE_FIELDS: FieldDef[] = [
  ...MACHINE_SECTIONS.flatMap((g) => g.sections.flatMap((s) => s.fields)),
  ...SIDE_RULER_FIELDS,
  ...SAFE_GONYE_SECTION.fields,
]

export const GONYE_SECTION: SectionDef = {
  title: 'GÖNYE OFSETLERİ',
  note: 'Mekanik limitten gönye konumuna mesafeler. 0 = o top gönyede hareket etmez. Bir sonraki Gönye Al işleminde geçerli olur (GÖNYE OFSETLERİ AYARDAN açıkken).',
  fields: [
    { key: 'leftOffsetMm', label: 'SOL', unit: 'mm', min: 0, max: 500 },
    { key: 'rightOffsetMm', label: 'SAĞ', unit: 'mm', min: 0, max: 500, desc: '0 = sağ top gönyede hareket etmez.' },
    { key: 'upperOffsetMm', label: 'ÜST', unit: 'mm', min: 0, max: 500, desc: '0 = üst top gönyede hareket etmez.' },
    { key: 'lowerOffsetMm', label: 'ALT', unit: 'mm', min: 0, max: 500 },
    { key: 'referencePressureBar', label: 'REFERANS BASINCI', unit: 'bar', min: 10, max: 250, integer: true, desc: 'Mekanik limit tespiti için.' },
  ],
}

/** Makinede tanımlanabilecek stage sayısı (aktif / pasif yapılarak yönetilir). */
export const STAGE_SLOTS = 5

export const STAGE_ACTIVE_FIELD: FieldDef = {
  type: 'select',
  key: 'active',
  label: 'DURUM',
  desc: 'Pasif stage gönye ekranında ve otomatik stage önerisinde kullanılmaz.',
  options: [
    { value: 'on', label: 'AKTİF' },
    { value: 'off', label: 'PASİF' },
  ],
}

export const STAGE_FIELDS: FieldDef[] = [
  // Üst sınırlar piston stroklarından (sol/sağ 422, alt 195) gönye payı düşülerek
  { key: 'leftOffsetMm', label: 'SOL OFSET', unit: 'mm', min: 0, max: 415, desc: 'STAGE ALT TOP YAN TOPTAN açıksa alt ofset bundan hesaplanır (× sin θ). STAGE YAN OFSETİ OTOMATİK açıksa (ve öteki kapalıysa) kayıtta alt ofsetten hesaplanır.' },
  { key: 'rightOffsetMm', label: 'SAĞ OFSET', unit: 'mm', min: 0, max: 415, desc: 'STAGE YAN OFSETİ OTOMATİK açıksa kayıtta alt ofsetten hesaplanır.' },
  { key: 'lowerOffsetMm', label: 'ALT OFSET', unit: 'mm', min: 0, max: 180 },
  { key: 'xA1Mm', label: 'XA1', unit: 'mm', min: -5000, max: 5000, negative: true, nullable: true, desc: 'Stage merkezi (üst top referansı). Ölçüm sürüşü de bu değeri kullanır.' },
  { key: 'yA1Mm', label: 'YA1', unit: 'mm', min: -5000, max: 5000, negative: true, nullable: true },
  { key: 'maxProfileAMm', label: 'MAKSİMUM PROFİL A', unit: 'mm', min: 0, max: 1000, nullable: true, desc: 'Otomatik stage önerisi. Boş = öneride kullanılmaz.' },
]

// ── Bakım kuralları (DataApi /api/maintenance/rules — kayıt ADMIN+) ──
// Anahtarlar: periyot min süreleri `rule.<periodKey>` (MAINTENANCE_PERIODS anahtarları), zamanlama alanları
// backend JSON adıyla aynı. Aralıklar MaintenanceController ile birebir (MAINTENANCE_RULE_LIMITS).
export const MAINTENANCE_RULE_KEY_PREFIX = 'rule.'

export const MAINTENANCE_RULES_SECTIONS: SectionDef[] = [
  {
    title: 'MİNİMUM BAKIM SÜRELERİ',
    note: 'Bakım modu en az bu kadar açık kalmadan ilgili bakım TAMAMLANDI olarak işaretlenemez (modu açıp hemen kapatmayı önler).',
    fields: [
      { key: 'rule.daily', label: 'GÜNLÜK BAKIM', unit: 'dk', min: 1, max: 1440, integer: true },
      { key: 'rule.weekly', label: 'HAFTALIK BAKIM', unit: 'dk', min: 1, max: 1440, integer: true },
      { key: 'rule.monthly', label: 'AYLIK BAKIM', unit: 'dk', min: 1, max: 1440, integer: true },
      { key: 'rule.six-monthly', label: '6 AYLIK BAKIM', unit: 'dk', min: 1, max: 1440, integer: true },
      { key: 'rule.twelve-monthly', label: '12 AYLIK BAKIM', unit: 'dk', min: 1, max: 1440, integer: true },
    ],
  },
  {
    title: 'BAKIM MODU HATIRLATMASI',
    note: 'Bakım modu bu süre kadar açık kalınca "DEVAM EDİYOR MUSUNUZ?" penceresi açılır. Cevap verilmezse otomatik kapanma süresi sonunda bakım modu kendiliğinden kapanır.',
    fields: [
      { key: 'reminderAfterMinutes', label: 'HATIRLATMA SÜRESİ', unit: 'dk', min: 15, max: 1440, integer: true, desc: 'Bakım modu açıldıktan veya DEVAM ET ile uzatıldıktan sonra.' },
      { key: 'autoCloseAfterMinutes', label: 'OTOMATİK KAPANMA SÜRESİ', unit: 'dk', min: 1, max: 120, integer: true, desc: 'Hatırlatma açıldıktan sonra cevap beklenen süre.' },
    ],
  },
]

export const MAINTENANCE_RULES_FIELDS: FieldDef[] = MAINTENANCE_RULES_SECTIONS.flatMap((s) => s.fields)
