// 2026-12-01 — PROFİL BÜKÜM AYARLARI (ProfileBendSettingsPage + Admin alanları)
const en: Record<string, string> = {
  'PROFİL BÜKÜM AYARLARI': 'PROFILE BENDING SETTINGS',
  'PROFİL BAŞINA BÜKÜM BİÇİMİ': 'BENDING MODE PER PROFILE',
  'Her profil için büküm biçimi. SIKIŞTIRMA: BASINÇLI = bugünkü (üst top temas + basınç). KONUM = basınçsız: üst top hesaplanan temas konumu + EK mm kadar gidip durur, basınç aranmaz (güvenlik sınırı: Admin > SIKIŞTIRMA > KONUM SIKIŞTIRMA BASINÇ SINIRI). ROTASYON (dairesel): TOP DEĞİŞİMLİ = bugünkü (kısa + uzun rotasyon, aradaki vals değişimi). TEK ROTASYON = her pasoda aktif top basılıyken parça tek seferde diğer uca; geri esneme düzeltmesi ve elle düzeltme de aynı. Parça boyu kısa parça sınırından kısaysa her durumda TEK ROTASYON. YAN DAYAMA (dairesel + çok açılı): OTOMATİK = bugünkü. SABİT = sıkıştırmadan önce tüm yan dayamalar konuma gelir, büküm boyunca hareket etmez; ölçümde sadece gövde gidip gelir. Değişiklik bir sonraki bükümde geçerli olur.':
    'Bending mode for each profile. CLAMPING: PRESSURE = current (upper roll contact + pressure). POSITION = pressureless: the upper roll goes to the calculated contact position + EXTRA mm and stops, no pressure is sought (safety limit: Admin > CLAMPING > POSITION CLAMP PRESSURE LIMIT). ROTATION (circular): ROLL SWAP = current (short + long rotation with the roll swap between). SINGLE ROTATION = in every pass the part is driven to the other end in one go while the active roll is pressed; springback correction and manual correction too. If the part is shorter than the short part limit, always SINGLE ROTATION. SIDE SUPPORT (circular + multi-angle): AUTOMATIC = current. FIXED = all side supports go to position before clamping and do not move during bending; only the body moves for measurement. Changes apply from the next bending.',
  'PROFİL': 'PROFILE',
  'SIKIŞTIRMA': 'CLAMPING',
  'EK': 'EXTRA',
  'ROTASYON': 'ROTATION',
  'YAN DAYAMA': 'SIDE SUPPORT',
  'BASINÇLI': 'PRESSURE',
  'KONUM': 'POSITION',
  'TOP DEĞİŞİMLİ': 'ROLL SWAP',
  'TEK ROTASYON': 'SINGLE ROTATION',
  'OTOMATİK': 'AUTOMATIC',
  'SABİT': 'FIXED',
  'SIKIŞTIRMA EK': 'CLAMP EXTRA',
  'Kaydedildi — bir sonraki bükümde geçerli.': 'Saved — applies from the next bending.',
  '{n} profilde değişiklik': '{n} profiles changed',
  'Ek mesafe {a} … {b} mm olmalı': 'Extra distance must be {a} … {b} mm',
  'SAYFA {a} / {b}': 'PAGE {a} / {b}',
  'KARE KUTU': 'SQUARE TUBE',
  'DİKDÖRTGEN KUTU': 'RECTANGULAR TUBE',
  'DİKİŞLİ BORU': 'WELDED PIPE',
  'ETLİ BORU': 'SEAMLESS PIPE',
  'LAMA': 'FLAT BAR',
  'KÖŞEBENT (L)': 'ANGLE (L)',
  'T PROFİL': 'T PROFILE',
  'ÖZEL KESİT': 'CUSTOM SECTION',
  'Her profil için sıkıştırma (basınçlı / konum), rotasyon (top değişimli / tek) ve yan dayama (otomatik / sabit).':
    'Clamping (pressure / position), rotation (roll swap / single) and side support (automatic / fixed) for each profile.',
  'AYARLARI AÇ': 'OPEN SETTINGS',
  'KONUM SIKIŞTIRMA BASINÇ SINIRI': 'POSITION CLAMP PRESSURE LIMIT',
  'Profil büküm ayarında sıkıştırma KONUM (basınçsız) seçili profillerde: üst top hedefe giderken S1 bu değere ulaşırsa durur ve sıkıştırma hatalı olur. 0 = kapalı (basınç hiç okunmaz).':
    'For profiles with POSITION (pressureless) clamping: if S1 reaches this value while the upper roll moves to its target, it stops and clamping fails. 0 = off (pressure is not read).',
  'KISA PARÇA': 'SHORT PART',
  'Profil başına sıkıştırma / rotasyon / yan dayama: Admin Ayarları > BÜKÜM > PROFİL BÜKÜM AYARLARI.': 'Clamping / rotation / side support per profile: Admin Settings > BENDING > PROFILE BENDING SETTINGS.',
  'KISA PARÇA KATSAYISI': 'SHORT PART FACTOR',
  'Parça boyu bu katsayı × aktif stage XA1 değerinden kısaysa dairesel büküm profil ayarı ne olursa olsun TEK ROTASYON yapılır (Stage 2: 3 × 465 = 1395 mm). 0 = kural kapalı (vars. 3).':
    'If the part length is shorter than this factor × the active stage XA1, circular bending uses SINGLE ROTATION regardless of the profile setting (Stage 2: 3 × 465 = 1395 mm). 0 = rule off (default 3).',
  // 2026-12-01 — büküm üst ekranı son ölçüm
  'SON ÖLÇÜM': 'LAST MEASUREMENT',
  'SEG {n}': 'SEG {n}',
  '{n}. ÖLÇÜM': 'MEASUREMENT {n}',
  'ÖLÇÜM HATALI': 'MEASUREMENT FAILED',
  'HEDEF': 'TARGET',
  'FARK': 'DIFF',
  'TOLERANS İÇİNDE': 'WITHIN TOLERANCE',
  'FAZLA BÜKÜLMÜŞ': 'OVERBENT',
  'DÜZELTME YAPILACAK': 'CORRECTION FOLLOWS',
  'TEKRAR ÖLÇÜLECEK': 'WILL REMEASURE',
  // 2026-12-01 — makara rotasyondan sonra
  "AÇIK: büküm N pasoda bitecekse parçanın geldiği taraftaki makara her pasoda paso / N kadar yükselir, son pasoda üst sınırda olur (paso sayısı adaptif temastan sonra değişirse yeni sayıya göre). Yan dayama SABİT profillerde de çalışır. Büküm bitince iki makara üst sınırda kalır (geri esneme). Başlangıç = makara büküm konumu, üst sınır = izin verilen aralığın üstü − MAKARA ÜST PAYI. KAPALI: makara büküm konumunda sabit.":
    'ON: if the bending takes N passes, the reel on the side the part arrives at rises by pass / N in every pass and is at the top limit in the last pass (if the pass count changes after adaptive contact, the new count is used). Also works for profiles with FIXED side supports. When bending ends both reels stay at the top limit (springback). Start = reel bending position, top limit = top of the allowed range − REEL TOP MARGIN. OFF: reel stays at its bending position.',
  'MAKARA NE ZAMAN YÜKSELSİN': 'WHEN SHOULD THE REEL RISE',
  'ROTASYON BİTİNCE: rotasyon sırasında makara hiç hareket etmez; rotasyon bitince parçanın geldiği tarafın makarası sonraki adımına çıkar, varınca büküm sürer. ROTASYONLA BİRLİKTE: eski davranış (rotasyon başlarken).':
    'AFTER ROTATION: the reel never moves during rotation; when rotation ends the reel on the side the part arrived at goes to its next step, then bending continues. WITH ROTATION: previous behaviour (when rotation starts).',
  'ROTASYON BİTİNCE': 'AFTER ROTATION',
  'ROTASYONLA BİRLİKTE': 'WITH ROTATION',
  'Makara üst sınırı, izin verilen aralığın üstünden bu kadar aşağıda — kurs sonuna dayanmasın (vars. 100).': 'Reel top limit is this much below the top of the allowed range — so it does not hit the end of stroke (default 100).',
  // 2026-12-01 — gönye sayfası 4. kart
  'STAGE / GÖNYE SEÇİMİ': 'STAGE / SQUARING',
  'CETVEL SIFIRLAMA · TÜM PİSTONLAR': 'RULER RESET · ALL PISTONS',
  'ALINDI': 'DONE',
  // 2026-12-01 — yan dayama iki taraf aynı anda
  'YAN DAYAMA İKİ TARAF AYNI ANDA': 'SIDE SUPPORTS BOTH SIDES AT ONCE',
  'AÇIK: sağ ve sol yan dayamalar aynı anda gider (her taraf kendi sırasıyla — aynı anda en fazla 2 yan dayama): bükümde konumlama (SABİT), gönye ve stage geçişinde geri çekme. KAPALI: eski, tek tek (önce sağ, sonra sol).':
    'ON: right and left side supports move at the same time (each side in its own order — at most 2 at once): positioning for bending (FIXED), retracting at squaring and stage change. OFF: previous, one by one (right first, then left).',
  // 2026-12-02 — SABİT ikinci taraf + ilk paso pasif top
  'DAİRESEL — SABİT YAN DAYAMA ZAMANI': 'CIRCULAR — FIXED SIDE SUPPORT TIMING',
  'Profilde yan dayama SABİT iken (dairesel). KARŞI TARAF ÖNCE: sıkıştırmadan önce sadece sensörün karşı tarafı gelir (sol sensör → sağ); sensör tarafı, parça o tarafa giderken top değişiminde kısa rotasyon durunca gelir, sonra ikisi de büküm boyunca yerinde kalır. İKİ TARAF ÖNCE: ikisi de sıkıştırmadan önce.':
    'When the profile side support is FIXED (circular). OPPOSITE SIDE FIRST: before clamping only the side opposite the sensor comes (left sensor → right); the sensor side comes at the roll swap when the short rotation stops while the part travels to that side, then both stay in place during bending. BOTH SIDES FIRST: both before clamping.',
  'KARŞI TARAF ÖNCE': 'OPPOSITE SIDE FIRST',
  'İKİ TARAF ÖNCE': 'BOTH SIDES FIRST',
  'İLK PASO TOP DEĞİŞİMİ': 'FIRST PASS ROLL SWAP',
  'İLK PASO PASİF TOP YÜKSEKLİĞİ': 'FIRST PASS PASSIVE ROLL HEIGHT',
  'Dairesel, top değişimli bükümde sadece İLK (adaptif) pasoda: aktiften pasife geçen top en geriye değil, en gerinin bu kadar önüne çekilir (bükme konumunu geçmez). Sonraki pasolarda pasif top yine en geriye gider. 0 = eski (en geri). Vars. 30.':
    'Circular roll-swap bending, FIRST (adaptive) pass only: the roll going from active to passive is retracted not fully but this much in front of the rearmost position (never past the bending position). In later passes the passive roll still goes fully back. 0 = previous (fully back). Default 30.',
  // 2026-12-02 — parametre ekranı uyarısı
  'BÜKMEK İSTEDİĞİNİZ PARÇANIN FİZİKSEL ÖLÇÜMÜNDEN EMİN OLUN': 'MAKE SURE OF THE PHYSICAL DIMENSIONS OF THE PART YOU WANT TO BEND',
  // 2026-12-02 — malzeme (boş / dolu), ölçüm doğrulama, son rotasyon
  'MALZEME (BOŞ / DOLU) AYARLARI': 'MATERIAL (HOLLOW / SOLID) SETTINGS',
  'Boş (kutu / boru) her zaman konumla, dolu (dolu mil / kare / lama) her zaman basınçla sıkıştırılır. Büküm tipine göre sıkıştırma ve boşluk alma değerleri.': 'Hollow (box / tube) is always clamped by position, solid (solid bar / square / flat) always by pressure. Clamping and slack take-up values per bending type.',
  'BÜKÜM TİPİ VE MALZEMEYE GÖRE': 'BY BENDING TYPE AND MATERIAL',
  'Kare / dikdörtgen kutu, dikişli / etli boru — her zaman KONUM (basınçsız) sıkıştırma.': 'Square / rectangular box, seamed / thick-wall tube — always POSITION (pressureless) clamping.',
  'Dolu mil, dolu kare, lama — her zaman BASINÇLI sıkıştırma.': 'Solid bar, solid square, flat bar — always PRESSURE clamping.',
  'SIKIŞTIRMA EK MESAFE': 'CLAMP EXTRA DISTANCE',
  'İLK PASO BOŞLUK ALMA': 'FIRST PASS SLACK TAKE-UP',
  'AYAR': 'SETTING',
  'AYAR: {v}': 'SETTING: {v}',
  'AYAR: PROFİL EK MM': 'SETTING: PROFILE EXTRA MM',
  '{n} satırda değişiklik': '{n} rows changed',
  '{label}: {a} … {b} {u} olmalı': '{label}: must be {a} … {b} {u}',
  'BOŞ → KONUM': 'HOLLOW → POSITION',
  'DOLU → BASINÇLI': 'SOLID → PRESSURE',
  'MALZEME AYARI': 'MATERIAL SETTING',
  'SON ROTASYON EŞİĞİ': 'FINAL ROTATION THRESHOLD',
  'ÖLÇÜM DOĞRULAMA': 'MEASUREMENT VALIDATION',
  'YAKINLIK': 'AGREEMENT',
  'BÜYÜME İZNİ': 'INCREASE ALLOWANCE',
  'KÜÇÜLME SINIRI': 'DECREASE LIMIT',
  'EN FAZLA DENEME': 'MAX ATTEMPTS',
  'TOP DEĞİŞİMİNDE YAN DAYAMA': 'SIDE SUPPORT AT ROLL SWAP',
  'TOP İNDİKTEN SONRA': 'AFTER ROLL RETRACTS',
  'ESKİ': 'PREVIOUS',
  'MALZEME (BOŞ / DOLU)': 'MATERIAL (HOLLOW / SOLID)',
  'SENSÖR HATALI': 'SENSOR FAULTY',
  '3 ÖLÇÜM ORTALAMASI': 'AVERAGE OF 3 MEASUREMENTS',
  'SOL SENSÖR HATALI — 3 ÖLÇÜM ORTALAMASI': 'LEFT SENSOR FAULTY — AVERAGE OF 3 MEASUREMENTS',
  'SAĞ SENSÖR HATALI — 3 ÖLÇÜM ORTALAMASI': 'RIGHT SENSOR FAULTY — AVERAGE OF 3 MEASUREMENTS',
  'SOL SENSÖR HATALI — 2 ÖLÇÜM ORTALAMASI': 'LEFT SENSOR FAULTY — AVERAGE OF 2 MEASUREMENTS',
  'SAĞ SENSÖR HATALI — 2 ÖLÇÜM ORTALAMASI': 'RIGHT SENSOR FAULTY — AVERAGE OF 2 MEASUREMENTS',
  'Dairesel ve çok açılı geri esneme ölçümü. Şüpheli ölçümde aynı sensör parça yerindeyken tekrar ölçer.': 'Circular and multi-angle springback measurement. On a suspicious reading the same sensor re-measures with the part in place.',
  'Dairesel: ölçülen çap hedefin üstünde ve fark toleranstan büyük ama bu değerden küçük/eşitse piston itilmez, bir son rotasyon yapılır, tekrar ölçülmez ve büküm BAŞARILI biter. 0 = kapalı. Çok açılıda geçerli değil. Vars. 25.': 'Circular: if the measured diameter is above target and the difference exceeds the tolerance but is at most this value, the roll is not pushed; one final rotation is made, no re-measure, and the bend ends SUCCESSFULLY. 0 = off. Not for multi-angle. Default 25.',
  'AÇIK: yeni ölçüm bir öncekinden BÜYÜME İZNİ kadardan fazla büyük ya da yapılan düzeltmenin beklediğinden KÜÇÜLME SINIRI kadardan fazla küçükse şüphelidir: aynı sensör rotasyon yapmadan tekrar ölçer; birbirine YAKINLIK içinde 2 okuma + 1 kontrol okuması bulunca üçünün ortalaması alınır. Bulunamazsa iş durur. Dairesel bükümde önceki ölçümü yapan diğer sensör bu iş için HATALI işaretlenir ve sonraki her ölçümünde iki kez ölçüp kendini teyit eder.': 'ON: a new reading larger than the previous by more than INCREASE ALLOWANCE, or smaller than the correction would explain by more than DECREASE LIMIT, is suspicious: the same sensor re-measures without rotation; when 2 readings within AGREEMENT plus 1 check reading are found, their average is used. Otherwise the job stops. In circular bending the other sensor (previous reading) is marked FAULTY for this job and measures twice every time afterwards.',
  'İki okuma arasındaki fark bu kadar veya azsa tutarlı sayılır (çap). Vars. 3.': 'Two readings within this difference (diameter) agree. Default 3.',
  'Parça her geçişte ütülenir, ölçüm küçülmeli. Öncekinden bu kadardan fazla büyükse şüpheli. Vars. 3.': 'The part is ironed on each pass, so readings should decrease. Suspicious if larger than the previous by more than this. Default 3.',
  'Yapılan düzeltmenin beklediği küçülmenin ötesinde bu kadardan fazla küçükse şüpheli (düzeltme yoksa doğrudan önceki ölçümden). Vars. 50.': 'Suspicious if smaller than the correction would explain by more than this (with no correction: than the previous reading). Default 50.',
  'Tekrar ölçüm sayısı; tutarlı değer bulunamazsa iş durur. Vars. 10.': 'Number of re-measurements; the job stops if no consistent value is found. Default 10.',
  'Dairesel bükümde top değişiminde yeni tarafın yan dayamaları ne zaman gelsin. TOP İNDİKTEN SONRA: kısa rotasyon durur, aktif top pasife (geriye) iner, sonra yan dayamalar konuma gider (SABİT ve OTOMATİK). ESKİ: kısa rotasyon sırasında / durunca, top inmeden.': 'When the new side supports come at a roll swap in circular bending. AFTER ROLL RETRACTS: the short rotation stops, the active roll retracts to passive, then the side supports move (FIXED and AUTO). PREVIOUS: during / when the short rotation stops, before the roll retracts.',
  'AÇIK: kutu / boru (BOŞ) her zaman konumla, dolu mil / dolu kare / lama (DOLU) her zaman basınçla sıkıştırılır; sıkıştırma ve boşluk alma değerleri MALZEME (BOŞ / DOLU) AYARLARI sayfasından (büküm tipine göre). KAPALI: eski (profil ayarı + makine ayarları).': 'ON: box / tube (HOLLOW) is always clamped by position, solid bar / solid square / flat (SOLID) always by pressure; clamping and slack take-up values from the MATERIAL (HOLLOW / SOLID) SETTINGS page (per bending type). OFF: previous (profile setting + machine settings).',
  // 2026-12-02 — sensör uyuşmazlığı / kol bekleme
  'UYUŞMAZLIK SINIRI': 'DISAGREEMENT LIMIT',
  'ÖLÇÜMDEN ÖNCE KOL GERİ GELSİN': 'ARM RETURNS BEFORE MEASURING',
  'KOL EN UZUN BEKLEME': 'MAX ARM WAIT',
  'Ölçüm kolunun geri gelmesi için en uzun bekleme. Vars. 10000.': 'Maximum wait for the measuring arm to return. Default 10000.',
  'AÇIK: her ölçümden önce ölçüm kolu geri çekilir ve sensör okuması durana kadar beklenir (kol tam inmeden yeni ölçüme başlanmaz). Kol en uzun bekleme süresinde gelmezse ölçüm hatalı sayılır. KAPALI: eski (beklemeden).': 'ON: before each measurement the measuring arm is retracted and the reading must settle (no new measurement before the arm is fully back). If the arm does not return within the max wait, the measurement fails. OFF: previous (no wait).',
  'Dairesel: karşı sensörün ölçümü, önceki ölçüm − yapılan düzeltmeye göre beklenenden bu kadardan fazla saparsa iki sensör uyuşmuyor sayılır; parça düzeltmesiz diğer sensöre gönderilip orada da ölçülür. 0 = kapalı. Vars. 50.': 'Circular: if the other sensor reads more than this away from what the previous reading minus the correction predicts, the sensors disagree; the part is sent to the other sensor without correction and measured there too. 0 = off. Default 50.',
  'Tekrar ölçüm sayısı. Dairesel: bulunamazsa sensör HATALI, diğer sensörle devam; çok açılı: iş durur. Vars. 10.': 'Number of re-measurements. Circular: if none is consistent the sensor is marked FAULTY and the other sensor continues; multi-angle: the job stops. Default 10.',
  'AÇIK: yeni ölçüm bir öncekinden BÜYÜME İZNİ kadardan fazla büyük ya da yapılan düzeltmenin beklediğinden KÜÇÜLME SINIRI kadardan fazla küçükse şüphelidir: aynı sensör rotasyon yapmadan tekrar ölçer; birbirine YAKINLIK içinde 2 okuma + 1 kontrol okuması bulunca üçünün ortalaması alınır. Dairesel: iki sensör UYUŞMAZLIK SINIRI kadardan fazla uyuşmazsa parça düzeltme yapılmadan diğer sensöre gönderilip orada da ölçülür; en küçük düzeltmeyi gerektiren ölçüm kullanılır, kendi ölçüm serisini bozan sensör bu iş için HATALI işaretlenir (sonraki her ölçümünde iki kez ölçer). Tutarlı değer vermeyen sensör de HATALI olur ve diğer sensörle devam edilir; iki sensör de tutarsızsa iş durur. Çok açılıda tutarlı değer bulunamazsa iş durur.': 'ON: a reading larger than the previous by more than INCREASE ALLOWANCE, or smaller than the correction explains by more than DECREASE LIMIT, is suspicious: the same sensor re-measures without rotation; 2 readings within AGREEMENT plus 1 check reading are averaged. Circular: if the two sensors disagree by more than DISAGREEMENT LIMIT, the part is sent to the other sensor without correction and measured there too; the reading needing the smallest correction is used and the sensor that broke its own series is marked FAULTY for this job (measures twice afterwards). A sensor that gives no consistent value is also marked FAULTY and the other sensor continues; if both are inconsistent the job stops. Multi-angle: the job stops if no consistent value is found.',
  'SENSÖRLER UYUŞMUYOR — KÜÇÜK DEĞER KULLANILDI': 'SENSORS DISAGREE — SMALLER VALUE USED',
  'İKİ SENSÖRLE DOĞRULANDI': 'CONFIRMED BY BOTH SENSORS',
  // 2026-12-02 — ölçüm kuralı v3
  'HEDEFE YAKIN TEYİT': 'NEAR-TARGET CONFIRMATION',
  'SENSÖR HATA UYARISI': 'SENSOR ERROR WARNING',
  'KOL EN AZ GERİ ÇEKME': 'MIN ARM RETRACT',
  'Ölçülen çap hedefe bu kadar (veya daha az) yaklaşmışsa ölçüm her zaman teyit edilir (2 okuma + kontrol). 0 = kapalı. Vars. 50.': 'If the measured diameter is within this distance of the target, the reading is always confirmed (2 readings + control). 0 = off. Default 50.',
  'Dairesel: bir sensör bu işte bu kadar (veya daha fazla) hatalı ölçüm yaparsa büküm sonunda kalibrasyonunu kontrol edin uyarısı verilir. Vars. 2.': 'Circular: if a sensor makes this many (or more) faulty readings in a job, a check-calibration warning is shown at the end. Default 2.',
  'Ölçümden önce geri çekme komutundan sonra en az bu kadar beklenir (sensör ucu parçadan ayrılınca hemen durur ama pnömatik silindir hâlâ geri gidiyor olabilir). 0 = kapalı. Vars. 2000.': 'Minimum wait after the retract command before measuring (the sensor tip settles as soon as it leaves the part, but the pneumatic cylinder may still be retracting). 0 = off. Default 2000.',
  'AÇIK: parça her geçişte daha çok bükülür, yeni ölçüm bir öncekinden (hangi sensör ölçtüyse) küçük olmalı — ne kadar küçük olduğu önemli değil. Öncekinden BÜYÜME İZNİ kadardan fazla BÜYÜK ölçüm ve hedefe HEDEFE YAKIN TEYİT kadar yaklaşmış ölçüm teyit edilir: aynı sensör rotasyon yapmadan tekrar ölçer, YAKINLIK içinde 2 okuma + 1 kontrol → üçünün ortalaması. Dairesel: teyitten sonra da öncekinden büyükse parça DÜZELTME YAPILMADAN diğer sensöre gönderilir, orada (teyitli) ölçülür; o sensör daha küçük ölçerse ilk sensör hata yapmış sayılır, düzeltme doğru ölçüme göre yapılır. Bir sensör SENSÖR HATA UYARISI kadar hata yaparsa büküm sonunda kalibrasyon uyarısı verilir. Tutarlı değer vermeyen sensör de hata sayılır, diğer sensörle devam edilir; iki sensör de tutarsızsa iş durur. Çok açılıda tutarlı değer bulunamazsa iş durur.': 'ON: the part bends more on every pass, so each reading must be smaller than the previous one (whichever sensor took it) — how much smaller does not matter. A reading larger than the previous one by more than INCREASE ALLOWANCE, or within NEAR-TARGET CONFIRMATION of the target, is confirmed: the same sensor re-measures without rotation; 2 readings within AGREEMENT + 1 control → average of three. Circular: if it is still larger after confirmation, the part is sent to the other sensor WITHOUT correction and measured there (confirmed); if that sensor reads smaller, the first sensor made an error and the correction uses the correct reading. A sensor reaching SENSOR ERROR WARNING errors triggers a calibration warning at the end. A sensor giving no consistent value also counts as an error and the other sensor continues; if both are inconsistent the job stops. Multi-angle: the job stops if no consistent value is found.',
  '3 ÖLÇÜM ORTALAMASI (ŞÜPHELİ)': 'AVERAGE OF 3 MEASUREMENTS (SUSPICIOUS)',
  'SOL TUTARSIZ — SAĞ İLE ÖLÇÜLDÜ': 'LEFT INCONSISTENT — MEASURED WITH RIGHT',
  'SOL ÖNCEKİ ÖLÇÜMÜ TUTMADI': 'LEFT PREVIOUS READING DID NOT HOLD',
  'SOL HATALI ÖLÇTÜ — SAĞ İLE DOĞRULANDI': 'LEFT MEASURED WRONG — CONFIRMED WITH RIGHT',
  'ÖNCEKİNDEN BÜYÜK — SAĞ SENSÖRLE KONTROL': 'LARGER THAN PREVIOUS — CHECKING WITH RIGHT SENSOR',
  'SAĞ SENSÖRLE ÖLÇÜLECEK': 'WILL BE MEASURED WITH RIGHT SENSOR',
  'SAĞ TUTARSIZ — SOL İLE ÖLÇÜLDÜ': 'RIGHT INCONSISTENT — MEASURED WITH LEFT',
  'SAĞ ÖNCEKİ ÖLÇÜMÜ TUTMADI': 'RIGHT PREVIOUS READING DID NOT HOLD',
  'SAĞ HATALI ÖLÇTÜ — SOL İLE DOĞRULANDI': 'RIGHT MEASURED WRONG — CONFIRMED WITH LEFT',
  'ÖNCEKİNDEN BÜYÜK — SOL SENSÖRLE KONTROL': 'LARGER THAN PREVIOUS — CHECKING WITH LEFT SENSOR',
  'SOL SENSÖRLE ÖLÇÜLECEK': 'WILL BE MEASURED WITH LEFT SENSOR',
  // 2026-12-03 — her ölçümde art arda yakın ölçümler + AYAR ARA
  "Dairesel ve çok açılı geri esneme ölçümü. Her ölçümde pnömatik birkaç kez gidip okur; birbirine yakın ölçümlerin ortalaması kullanılır.":
    "Circular and multi-angle springback measurement. For each measurement the pneumatic extends and reads several times; the average of agreeing measurements is used.",
  "AÇIK: her ölçümde (dairesel + çok açılı) sensör parça yerindeyken tekrar tekrar ölçer — pnömatik uzar, okur, ÖLÇÜM PNÖMATİĞİ GERİ ÇEKME BEKLEMESİ kadar geri çekilir, tekrar uzar — alınan ölçümler içinde (sırası önemsiz, arada sapık ölçüm olabilir) YAKIN ÖLÇÜM SAYISI kadarı birbirine YAKINLIK içinde olunca ortalaması alınır. EN FAZLA DENEME içinde bulunamazsa: dairesel → o sensör hata yapmış sayılır, parça düzeltmesiz diğer sensöre gider (iki sensör de tutarsızsa iş durur); çok açılı → iş durur. Parça her geçişte daha çok bükülür, ölçüm bir öncekinden (hangi sensör ölçtüyse) küçük olmalı — ne kadar küçük olduğu önemli değil. Dairesel: öncekinden BÜYÜME İZNİ kadardan fazla BÜYÜKSE parça düzeltme yapılmadan diğer sensöre gönderilip orada ölçülür; o daha küçük ölçerse ilk sensör hata yapmıştır, düzeltme doğru ölçüme göre yapılır. Bir sensör SENSÖR HATA UYARISI kadar hata yaparsa büküm sonunda kalibrasyon uyarısı verilir. KAPALI: tek ölçüm.":
    "ON: every measurement (circular + multi-angle) is repeated with the part in place — the pneumatic extends, reads, retracts for MEASURE PNEUMATIC RETRACT WAIT, extends again — until any CONSISTENT MEASUREMENTS of the measurements taken (order does not matter, outliers in between are allowed) agree within AGREEMENT; their average is used. If not found within MAX ATTEMPTS: circular → that sensor is counted as faulty and the part goes to the other sensor without correction (if both are inconsistent the job stops); multi-angle → the job stops. The part is bent more on every pass, so a measurement must be smaller than the previous one (whichever sensor took it) — how much smaller does not matter. Circular: if it is larger than the previous by more than INCREASE ALLOWANCE, the part is sent to the other sensor without correction and measured there; if that one reads smaller, the first sensor was wrong and the correction uses the right measurement. If a sensor makes SENSOR ERROR WARNING errors, a calibration warning is shown at the end of the bend. OFF: a single measurement.",
  "Seçilen ölçümlerin en büyüğü ile en küçüğü arasındaki fark (çap) bu kadar veya azsa tutarlı sayılır. Vars. 3.":
    "The selected measurements count as consistent when the difference between the largest and smallest (diameter) is at most this. Default 3.",
  "YAKIN ÖLÇÜM SAYISI":
    "CONSISTENT MEASUREMENTS",
  "Pnömatik her seferinde gidip okur ve geri çekilir. Alınan ölçümler içinde (sırası önemsiz) bu kadarı birbirine YAKINLIK içinde olunca ortalaması kabul edilir. (Sensör denemesindeki OKUMA SAYISI farklıdır: tek temas içindeki sabitlenme okumaları.) Vars. 3.":
    "Each time the pneumatic extends, reads and retracts. When this many of the measurements taken (order does not matter) agree within AGREEMENT, their average is accepted. (Different from READINGS in the sensor test: stability readings within one contact.) Default 3.",
  "Bir ölçümde pnömatik en fazla bu kadar gidip okur. Dairesel: bulunamazsa o sensör hata yapmış sayılır, diğer sensörle devam; çok açılı: iş durur. Vars. 10.":
    "Maximum number of times the pneumatic extends and reads for one measurement. Circular: if not found, that sensor counts as faulty and the other sensor continues; multi-angle: the job stops. Default 10.",
  "AYAR ARA":
    "SEARCH SETTINGS",
  "ARA":
    "SEARCH",
  "ARAMAYI KAPAT":
    "CLOSE SEARCH",
  "Bu aramayla eşleşen ayar yok.":
    "No setting matches this search.",
  "BOŞLUK ALINAMAZSA":
    "IF SLACK TAKE-UP FAILS",
  "İŞİ DURDUR":
    "STOP THE JOB",
  "DAİRESEL ADIM SAYISI":
    "CIRCULAR STEP COUNT",
  "ÇİFT ADIM":
    "EVEN STEPS",
  "ÇİFT ADIM: encoder temasından hedefe kadarki mesafe her zaman çift sayıda eşit adımla gidilir — kalan adımın yarısı veya daha küçükse adımlara dağıtılır (adım büyür), yarısından büyükse 2 adım eklenir (adım küçülür); ilk pasoda 130/140 mm küçültmesi yok. ESKİ: sabit adım, son paso ne kalırsa.":
    "EVEN STEPS: the distance from the encoder contact to the target is always covered in an even number of equal steps — if the remainder is half a step or less it is spread over the steps (step grows), if more than half, 2 steps are added (step shrinks); no 130/140 mm reduction in the first pass. PREVIOUS: fixed step, the last pass takes whatever remains.",
  "DEVAM ET: boşluk alma (pasoda, DEVAM ET sırasında ve top değişiminde) denenir; üst top hedefe / basınca gelemezse durdurulur, iş loguna uyarı yazılır, büküm devam eder (acil stop / faz / termik / iptal yine durdurur). İŞİ DURDUR: eski davranış, iş hata ile biter.":
    "CONTINUE: slack take-up (in each pass, on RESUME and at roll change) is attempted; if the upper roll cannot reach the target / pressure it is stopped, a warning is written to the job log and bending continues (emergency stop / phase / thermal / cancel still stop it). STOP THE JOB: old behaviour, the job ends with an error.",
}

export default en
