// 2026-11-27 — dairesel bükümde ölçüm hatasında TEKRAR ÖLÇ
const en: Record<string, string> = {
  'Geri esneme sensörü ölçüm yapamadı.': 'The springback sensor could not measure.',
  'Parçayı ve sensörü kontrol edin, sonra <b>TEKRAR ÖLÇ</b> ile yeniden ölçün.': 'Check the part and the sensor, then measure again with <b>MEASURE AGAIN</b>.',
  'BÜKÜMÜ BİTİR': 'FINISH BENDING',
  'TEKRAR ÖLÇ': 'MEASURE AGAIN',
  'DAİRESEL — ÖLÇÜM HATASINDA': 'CIRCULAR — ON MEASUREMENT ERROR',
  'TEKRAR ÖLÇ SOR': 'ASK TO MEASURE AGAIN',
  'TEKRAR ÖLÇ SOR: geri esneme sensörü ölçemezse büküm bitmez, operatöre TEKRAR ÖLÇ / BÜKÜMÜ BİTİR sorulur (en fazla 5 kez). BÜKÜMÜ BİTİR: eski davranış.':
    'ASK TO MEASURE AGAIN: if the springback sensor cannot measure, bending does not end; the operator is asked MEASURE AGAIN / FINISH BENDING (up to 5 times). FINISH BENDING: previous behaviour.',
  'PARÇA BOYU EN AZ {min} mm OLMALI (SIFIRLAMA {reset} + EMNİYET {safety}) — GİRİLEN {l} mm':
    'PART LENGTH MUST BE AT LEAST {min} mm (ZERO RESET {reset} + SAFETY {safety}) — ENTERED {l} mm',
  'EN KISA PARÇA BOYU': 'MINIMUM PART LENGTH',
  'KONTROL ET': 'CHECK',
  'KONTROL ETME': 'DO NOT CHECK',
  'KONTROL ET: parça boyu en az SIFIRLAMA MESAFESİ + EMNİYET PAYI olmalı; kısa parça ile büküm başlatılamaz. KONTROL ETME: eski davranış.':
    'CHECK: part length must be at least ZERO RESET DISTANCE + SAFETY MARGIN; bending cannot start with a shorter part. DO NOT CHECK: previous behaviour.',
  // 2026-11-28 — dairesel yan dayama zamanı
  'DAİRESEL — YAN DAYAMA ZAMANI': 'CIRCULAR — SIDE SUPPORT TIMING',
  'TOP DEĞİŞİMİNDE': 'AT ROLL CHANGE',
  'SIFIRLAMADA': 'AT ZEROING',
  'TOP DEĞİŞİMİNDE: sıkıştırma ve sıfırlamada yan dayama gelmez; ön bükümden sonra rotasyon top değişiminde durunca parçanın gittiği taraf konuma gelir, sonraki top değişiminde öbür taraf. SIFIRLAMADA: eski davranış (sıfırlamayla sensör tarafı, ilk rotasyonda karşı taraf).':
    'AT ROLL CHANGE: no side support moves during clamping and zeroing; after the pre-bend, when rotation stops at the roll change the side the part is heading to moves into position, at the next roll change the other side. AT ZEROING: previous behaviour (sensor side with zeroing, other side during the first rotation).',
  // 2026-11-28 — çok açılı sadece kıvrım tarafı
  'ÇOK AÇILI — HANGİ TARAF': 'MULTI-ANGLE — WHICH SIDE',
  'SADECE KIVRIM TARAFI': 'BEND SIDE ONLY',
  'İKİ TARAF': 'BOTH SIDES',
  'SADECE KIVRIM TARAFI: sıkıştırmada yan dayama gelmez; sıfırlamadan sonra kıvrım başlamadan sadece kıvrımın yapılacağı taraf (sol sensör → sağ) konuma gelir, sensör tarafına dokunulmaz. İKİ TARAF: eski davranış.':
    'BEND SIDE ONLY: no side support moves during clamping; after zeroing, before the bend starts, only the side the bend is made towards (left sensor → right) moves into position; the sensor side is not touched. BOTH SIDES: previous behaviour.',
  // 2026-11-28 — yan dayama sırasında rotasyon
  'DAİRESEL — YAN DAYAMA SIRASINDA ROTASYON': 'CIRCULAR — ROTATION DURING SIDE SUPPORT',
  'DURMADAN': 'WITHOUT STOPPING',
  'DURARAK': 'STOPPING',
  'DURMADAN: yan dayamalar konuma giderken top değişimi ve rotasyon devam eder; sonraki paso bükmeden önce yan dayamaların bitmesi beklenir. Tek rotasyon ön bükümde rotasyon hiç durmaz; yan dayamaların başlama noktası aşağıdaki YAN DAYAMA BAŞLAMA ayarındadır. DURARAK: rotasyon durur, yan dayamalar gelir, sonra devam eder (eski).':
    'WITHOUT STOPPING: while the side supports move into position the roll change and rotation continue; before the next pass bends, the side supports must have finished. In single-pass pre-bend rotation never stops; where the side supports start is set by SIDE SUPPORT START below. STOPPING: rotation stops, side supports come, then continues (previous).',
  // 2026-11-28 — gönye otomatik
  'GÖNYE OTOMATİK (TOP ÇAPINA GÖRE)': 'AUTOMATIC SQUARE-UP (BY ROLL DIAMETER)',
  "AÇIK: gönyede üç alt topun üstü aynı çizgide kalsın diye çap farkı düzeltilir (gönye 10,5 / 3,75 = 220'lik toplar için). Alt top büyükse sağ ve sol top (alt çap − yan çap) ÷ 2 ÷ sin θ kadar fazla çıkar (280/220 → +33,67 mm); yan toplar büyükse alt top farkın yarısı kadar fazla çıkar. Stage'ler gönyeye göre aynı kalır. XA1/YA1 hesaplanmaz, stage ayarından girilmeli. KAPALI: sabit gönye.":
    'ON: the diameter difference is corrected so the tops of the three lower rolls stay on one line at square-up (10.5 / 3.75 are for 220 rolls). If the lower roll is larger, the right and left rolls rise further by (lower diameter − side diameter) ÷ 2 ÷ sin θ (280/220 → +33.67 mm); if the side rolls are larger, the lower roll rises further by half the difference. Stages stay the same relative to square-up. XA1/YA1 are not calculated, enter them in the stage settings. OFF: fixed square-up.',
  // 2026-11-28 — ölçüm yöntemi (temas + sabitlenme)
  'ÖLÇÜM YÖNTEMİ': 'MEASUREMENT METHOD',
  'SABİTLENİNCE': 'WHEN STABLE',
  'KAYAN PENCERE': 'SLIDING WINDOW',
  "SABİTLENİNCE: pnömatik uzamadan önce sensörün boştaki değeri alınır; sadece bundan TEMAS EŞİĞİ kadar ayrılan okumalar kullanılır (temas öncesi değerler sayılmaz). Temastan sonra art arda OKUMA SAYISI kadar okuma ± TOLERANS içinde kalınca sabit sayılır, ölçüm bu okumaların ortalamasıdır (ilk vuruş piki sayılmaz). Sabitlenince hemen biter; uzatma bekleme + örnekleme süresi içinde olmazsa ölçüm hatalı. KAYAN PENCERE: eski (sabit bekleme + 5'lik ortalamaların en büyüğü).":
    'WHEN STABLE: the sensor idle value is taken before the pneumatic extends; only readings that differ from it by at least the CONTACT THRESHOLD are used (readings before contact are ignored). After contact, when READING COUNT consecutive readings stay within ± TOLERANCE the value is stable and the measurement is their average (the first impact peak is ignored). Finishes as soon as stable; if not within extend wait + sampling time the measurement fails. SLIDING WINDOW: previous (fixed wait + maximum of 5-sample averages).',
  'SABİTLENME OKUMA SAYISI': 'STABILITY READING COUNT',
  'Art arda bu kadar okuma tolerans içinde olunca sabit sayılır (vars. 10).': 'Stable when this many consecutive readings are within tolerance (default 10).',
  // 2026-12-01 — ölçüm formülü L + rulman
  'SENSÖR YARIM AÇIKLIĞI (L)': 'SENSOR HALF SPAN (L)',
  'SOL SENSÖR YARIM AÇIKLIĞI (L)': 'LEFT SENSOR HALF SPAN (L)',
  'SAĞ SENSÖR YARIM AÇIKLIĞI (L)': 'RIGHT SENSOR HALF SPAN (L)',
  'SOL yarıçap sensörünün ölçüm aparatında iki dayanma noktası arasındaki mesafenin yarısı. Formül: R = (L² + H²) / 2H. Bükümdeki ölçüm ve sensör denemesi SOL sensörde bu değeri kullanır (vars. 70).':
    'Half the distance between the two support points of the LEFT radius sensor fixture. Formula: R = (L² + H²) / 2H. Bending measurement and the sensor test use this value on the LEFT sensor (default 70).',
  'SAĞ yarıçap sensörünün ölçüm aparatında iki dayanma noktası arasındaki mesafenin yarısı. Formül: R = (L² + H²) / 2H. Bükümdeki ölçüm ve sensör denemesi SAĞ sensörde bu değeri kullanır (güncellemede SOL değeri kopyalandı).':
    'Half the distance between the two support points of the RIGHT radius sensor fixture. Formula: R = (L² + H²) / 2H. Bending measurement and the sensor test use this value on the RIGHT sensor (copied from LEFT on update).',
  'Ölçüm aparatının iki dayanma noktası arasındaki mesafenin yarısı. Formül: R = (L² + H²) / 2H. Bükümdeki ölçüm ve sensör denemesi bu değeri kullanır (vars. 70).':
    'Half the distance between the two support points of the measuring fixture. Formula: R = (L² + H²) / 2H. The bending measurement and the sensor test use this value (default 70).',
  'ÖLÇÜM RULMANI ÇAPI': 'MEASURING ROLLER DIAMETER',
  'Ölçüm aparatının parçaya değen rulmanlarının çapı. RULMAN DÜZELTMESİ açıkken hesaplanan yarıçaptan bu çapın yarısı düşülür (vars. 35).':
    'Diameter of the fixture rollers that touch the part. With ROLLER CORRECTION ON, half of this diameter is subtracted from the calculated radius (default 35).',
  'RULMAN DÜZELTMESİ': 'ROLLER CORRECTION',
  'AÇIK: rulmanlar parçanın dış yüzüne değdiği için hesaplanan yarıçaptan rulman çapının yarısı düşülür, çap = 2 × düzeltilmiş yarıçap. AI eski kayıtları otomatik çevirerek eşleştirir. KAPALI: eski formül (düzeltme yok).':
    'ON: the rollers touch the outer surface of the part, so half the roller diameter is subtracted from the calculated radius; diameter = 2 × corrected radius. AI converts old records automatically when matching. OFF: previous formula (no correction).',
  // 2026-11-30 — ölçüm şok beklemesi
  'ŞOK BEKLEMESİ': 'SHOCK WAIT',
  'Sensör parçaya ilk değdikten sonra bu süre boyunca okumalar sayılmaz (vuruş / titreşim sönsün); sonra art arda OKUMA SAYISI kadar okuma ± TOLERANS içinde kalınca ölçüm biter. 0 = bekleme yok. Sensör denemesi ve büküm aynı ayarı kullanır (vars. 1000 ms).':
    'After the sensor first touches the part, readings are not counted for this long (the impact / vibration settles); then the measurement finishes when READING COUNT consecutive readings stay within ± TOLERANCE. 0 = no wait. The sensor test and bending use the same setting (default 1000 ms).',
  'SABİTLENME TOLERANSI': 'STABILITY TOLERANCE',
  '1 pulse = 0,0005 mm → ±4 pulse = ±0,002 mm (vars. 4).': '1 pulse = 0.0005 mm → ±4 pulses = ±0.002 mm (default 4).',
  'TEMAS EŞİĞİ': 'CONTACT THRESHOLD',
  'Sensör boştaki değerden en az bu kadar ayrılınca temas sayılır (vars. 100 = 0,05 mm).': 'Contact when the sensor differs from its idle value by at least this much (default 100 = 0.05 mm).',
  'ÖLÇÜM OKUMALARINI KAYDET': 'LOG MEASUREMENT READINGS',
  "AÇIK: SABİTLENİNCE ölçümünde sensörün tüm okumaları (ms : ham pulse; temas başı ! , sabit sayılan * işaretli) büküm loguna yazılır, Büküm Geçmişi'nde görülür. KAPALI: sadece özet.":
    'ON: in WHEN STABLE measurement all sensor readings (ms : raw pulses; contact start !, readings counted as stable *) are written to the bending log and shown in Bending History. OFF: summary only.',
  // 2026-12-24 — çap farkı stage'de
  'ÇAP FARKI NEREDE VERİLSİN': 'APPLY DIAMETER DIFFERENCE AT',
  'GÖNYEDE': 'SQUARE-UP',
  "STAGE'DE": 'STAGE',
  "GÖNYE DENGE açıkken. STAGE'DE: gönye düz ofsetlerle alınır, alt top stage geçişinde hizalanır: yan ofset × sin θ − (alt Ø − yan Ø)/2 (280/220, Stage 2: 60 → 30). Alt top o kadar inemiyorsa stage reddedilir; çaplar farklıyken stage seçmeden büküm başlamaz. GÖNYEDE: eski; inemiyorsa gönye yapılmaz.":
    'When SQUARE-UP BALANCE is on. STAGE: square-up uses the plain offsets and the lower roll is aligned during the stage change: side offset × sin θ − (lower Ø − side Ø)/2 (280/220, Stage 2: 60 → 30). If the lower roll cannot go down that far the stage is refused; with different diameters bending does not start without a stage. SQUARE-UP: previous behaviour; if it cannot go down, square-up is refused.',
  'TOP ÇAPI DEĞİŞTİ — YENİDEN ALIN': 'ROLL DIAMETER CHANGED — REPEAT',
  'Alt ofset = sol ofset × sin θ, YA1 = 0. Çap farkı {d} mm eklenir → stage geçişinde alt top {x} mm konumuna gider.':
    'Lower offset = left offset × sin θ, YA1 = 0. The diameter difference {d} mm is added → on stage change the lower roll goes to {x} mm.',
  // 2026-11-28 — stage otomatik
  'STAGE YAN OFSETİ OTOMATİK (KAYITTA)': 'AUTOMATIC STAGE SIDE OFFSET (ON SAVE)',
  'STAGE OTOMATİK (TOP ÇAPINA GÖRE)': 'AUTOMATIC STAGES (BY ROLL DIAMETER)',
  "Sadece STAGE ALT TOP YAN TOPTAN KAPALIYKEN etkilidir. AÇIK: stage 1 (gönye) değişmez; diğer stage'lerde sağ/sol top alt ofsetten hesaplanan yere gider (alt ÷ sin θ: 60 → 67,34, 120 → 134,68). XA1/YA1 kayıtlı stage değerlerinden alınır (top çapı değişince stage ayarından girilmeli). KAPALI: kayıtlı stage değerleri.":
    'Only effective when LOWER ROLL FROM SIDE ROLLS is OFF. ON: stage 1 (square-up) does not change; on the other stages the right/left rolls go to the position calculated from the lower offset (lower ÷ sin θ: 60 → 67.34, 120 → 134.68). XA1/YA1 are taken from the stored stage values (enter them in the stage settings when roll diameters change). OFF: stored stage values.',
  // 2026-11-28 — ölçümden sonra gövde
  'ÖLÇÜMDEN SONRA GÖVDE': 'BODY AFTER MEASUREMENT',
  'SORUNSUZ ÖLÇÜMDE DÖNSÜN': 'RETURN AFTER GOOD MEASUREMENT',
  'HER ÖLÇÜMDE DÖNSÜN': 'RETURN AFTER EVERY MEASUREMENT',
  'SORUNSUZ ÖLÇÜMDE DÖNSÜN: ölçüm hatalıysa gövde geride bekler (tekrar ölçümde ileri-geri gitmez), ölçüm sorunsuzsa konumuna döner, sonra düzeltme yapılır. HER ÖLÇÜMDE DÖNSÜN: eski davranış.':
    'RETURN AFTER GOOD MEASUREMENT: if the measurement fails the body stays back (no back-and-forth on re-measure); after a good measurement it returns to its position, then the correction is made. RETURN AFTER EVERY MEASUREMENT: previous behaviour.',
  // 2026-11-28 — değişken top çapı formülü
  'DEĞİŞKEN TOP ÇAPI FORMÜLÜ': 'VARIABLE ROLL DIAMETER FORMULA',
  'AÇIK: büküm hesabı üst, alt ve yan topu ayrı çapla kullanır; merkez mesafesi = üst çap/2 + alt çap/2 + profil A + eksen kayması (220/220 + A 80 → 300,82). KAPALI: eski formül (tek top çapı, merkez 300,82 sabit). Tüm toplar 220 ve A 80 iken sonuç aynı.':
    'ON: the bending calculation uses the upper, lower and side rolls with their own diameters; centre distance = upper diameter/2 + lower diameter/2 + profile A + axis offset (220/220 + A 80 → 300.82). OFF: previous formula (single roll diameter, centre 300.82 fixed). Same result when all rolls are 220 and A is 80.',
  'MERKEZ MESAFESİ EKSEN KAYMASI': 'CENTRE DISTANCE AXIS OFFSET',
  'Değişken top çapı formülünde merkez mesafesine eklenir (SolidWorks: 300 + 0,82).': 'Added to the centre distance in the variable roll diameter formula (SolidWorks: 300 + 0.82).',
  'STAGE YAN OFSETİ OTOMATİK': 'AUTOMATIC STAGE SIDE OFFSET',
  'AÇIK: stage kaydedilirken sağ ve sol ofset alt ofsetten hesaplanır (alt ÷ sin θ: 60 → 67,34, 120 → 134,68). KAPALI: elle girilen değerler.':
    'ON: when a stage is saved the right and left offsets are calculated from the lower offset (lower ÷ sin θ: 60 → 67.34, 120 → 134.68). OFF: manually entered values.',
  'STAGE YAN OFSETİ OTOMATİK açıksa kayıtta alt ofsetten hesaplanır.': 'If AUTOMATIC STAGE SIDE OFFSET is on, calculated from the lower offset when saved.',
  'DEĞİŞKEN TOP ÇAPI FORMÜLÜ açıkken büküm hesabında yan top çapı (sağ ile aynı olmalı). Kapalıyken sadece kayıt.': 'Side roll diameter in the bending calculation when VARIABLE ROLL DIAMETER FORMULA is on (must equal right). Record only when off.',
  'Sol ile aynı olmalı (formül sol top çapını kullanır).': 'Must equal left (the formula uses the left roll diameter).',
  // 2026-11-28 — acil stop ekranı
  'ACİL STOP BASILI': 'EMERGENCY STOP PRESSED',
  'MAKİNE DURDURULDU. ACİL STOP BIRAKILANA KADAR İŞLEM YAPILAMAZ.': 'MACHINE STOPPED. NO OPERATION IS POSSIBLE UNTIL THE EMERGENCY STOP IS RELEASED.',
  'TEHLİKE ORTADAN KALKINCA ACİL STOP BUTONUNU ÇEVİREREK BIRAKIN.': 'WHEN THE DANGER IS GONE, RELEASE THE EMERGENCY STOP BUTTON BY TURNING IT.',
  'ACİL STOP EKRANI': 'EMERGENCY STOP SCREEN',
  'TAM EKRAN': 'FULL SCREEN',
  'ŞERİT': 'STRIP',
  'TAM EKRAN: acil stop basılıyken tüm ekranı kaplayan pencere açılır, acil stop bırakılana kadar başka işlem yapılamaz (sadece ALARMI SESSİZE AL). ŞERİT: eski davranış, sadece alt şeritte uyarı.':
    'FULL SCREEN: while the emergency stop is pressed a window covers the whole screen and nothing else can be done until it is released (only MUTE ALARM). STRIP: previous behaviour, warning in the bottom strip only.',
  // 2026-11-28 — top değişimi kısa rotasyon
  'DAİRESEL — TOP DEĞİŞİMİ': 'CIRCULAR — ROLL CHANGE',
  'Top değişiminde rotasyon önce bu kadar gidip durur, bükmeyi yapan top geri çekilir, diğer top gelir, sonra rotasyon devam eder (büküm, düzeltme ve elle düzeltmede). |XA1| × 2: stage XA1 değerinin iki katı. |XA1| + A: eski davranış.':
    'At a roll change the rotation first travels this far and stops, the bending roll retracts, the other roll comes in, then rotation continues (in bending, correction and manual correction). |XA1| × 2: twice the stage XA1 value. |XA1| + A: previous behaviour.',
  "AŞIRI BÜKÜLEN İŞ":
    "OVERBENT JOB",
  "BAŞARISIZ SAY":
    "MARK AS FAILED",
  "TAMAMLANDI SAY":
    "MARK AS COMPLETED",
  "BAŞARISIZ SAY: geri esneme ölçümü hedef çaptan tolerans kadar küçükse (parça fazla bükülmüş, açılamaz) iş BAŞARISIZ kapanır, \"AŞIRI BÜKÜM — TOLERANS DIŞI\" yazar. Hata kaydı alınmaz, bakım kilidine sayılmaz. TAMAMLANDI SAY: eski davranış.":
    "MARK AS FAILED: if the springback measurement is smaller than the target diameter by more than the tolerance (part overbent, cannot be opened) the job ends as FAILED with \"OVERBENT — OUT OF TOLERANCE\". No error snapshot, not counted for the maintenance lock. MARK AS COMPLETED: previous behaviour.",
  "KAPASİTE KONTROLÜ":
    "CAPACITY CHECK",
  "TÜM PROFİLLER":
    "ALL PROFILES",
  "SADECE LAMA":
    "FLAT BAR ONLY",
  "TÜM PROFİLLER: çember ölçü ekranında kapasite kataloğu (min. çap, deformasyon, pekleşme) lama, dolu kare, dolu mil, boru, kare / dikdörtgen kutu, UPN, IPN ve HEB için çalışır; katalogda yazan stage dışındaki stage engellenir. SADECE LAMA: eski davranış (stage kontrolü yok).":
    "ALL PROFILES: on the circle measurement screen the capacity catalogue (min. diameter, deformation, work hardening) is checked for flat bar, solid square, solid round, pipe, square / rectangular tube, UPN, IPN and HEB; a stage not listed in the catalogue is blocked. FLAT BAR ONLY: previous behaviour (no stage check).",
  "KOLAY":
    "EASY",
  "ZOR":
    "HARD",
  "BU PROFİL STAGE {stage} İLE BÜKÜLEMEZ (KAPASİTE). UYGUN STAGE: {list}.":
    "THIS PROFILE CANNOT BE BENT WITH STAGE {stage} (CAPACITY). SUITABLE STAGE: {list}.",
  // 2026-12-10 — malzeme sertliği eksen kayması
  'MALZEME': 'MATERIAL',
  'YUMUŞAK': 'SOFT',
  'SERT': 'HARD',
  'Alüminyum, bakır vb.': 'Aluminium, copper etc.',
  'Standart lama ve borular': 'Standard flat bars and pipes',
  'IPN, UPN, HEB, paslanmaz vb.': 'IPN, UPN, HEB, stainless etc.',
  'MALZEME SERTLİĞİNE GÖRE EKSEN KAYMASI': 'AXIS OFFSET BY MATERIAL HARDNESS',
  'AÇIK: ölçü ekranında seçilen malzeme (YUMUŞAK / NORMAL / SERT) eksen kaymasını belirler (Operatör Ayarları > BÜKÜM: 1,8 / 2,2 / 3 mm); merkez mesafesi = top çapı + profil A + kayma (değişken top çapı formülü kapalıyken de). KAPALI: eski davranış (sabit merkez mesafesi).':
    'ON: the material selected on the measurement screen (SOFT / NORMAL / HARD) sets the axis offset (Operator Settings > BENDING: 1.8 / 2.2 / 3 mm); centre distance = roll diameter + profile A + offset (also when the variable roll formula is off). OFF: previous behaviour (fixed centre distance).',
  'Değişken top çapı formülünde merkez mesafesine eklenir (SolidWorks: 300 + 0,82). MALZEME SERTLİĞİNE GÖRE EKSEN KAYMASI açıkken kullanılmaz.':
    'Added to the centre distance in the variable roll formula (SolidWorks: 300 + 0.82). Not used while AXIS OFFSET BY MATERIAL HARDNESS is on.',
  'EKSEN KAYMASI — YUMUŞAK': 'AXIS OFFSET — SOFT',
  'EKSEN KAYMASI — NORMAL': 'AXIS OFFSET — NORMAL',
  'EKSEN KAYMASI — SERT': 'AXIS OFFSET — HARD',
  'Alüminyum, bakır vb. Ölçü ekranında YUMUŞAK seçilince merkez mesafesine eklenir.': 'Aluminium, copper etc. Added to the centre distance when SOFT is selected on the measurement screen.',
  'Standart lama ve borular. Ölçü ekranında NORMAL seçilince merkez mesafesine eklenir.': 'Standard flat bars and pipes. Added to the centre distance when NORMAL is selected on the measurement screen.',
  'İnşaat demirleri (IPN, UPN, HEB vb.), paslanmaz türevleri. Ölçü ekranında SERT seçilince merkez mesafesine eklenir.': 'Structural steel (IPN, UPN, HEB etc.), stainless grades. Added to the centre distance when HARD is selected on the measurement screen.',
  // 2026-12-10 — gönye ofsetleri ayardan
  'GÖNYE OFSETLERİ AYARDAN': 'SQUARING OFFSETS FROM SETTINGS',
  "AÇIK: gönye konumları GÖNYE sekmesindeki GÖNYE OFSETLERİ'nden alınır (sol / sağ / üst / alt; 0 = o top gönyede hareket etmez). KAPALI: eski sabitler (alt 10,5, sol 3,75; sağ ve üst hareket etmez).":
    'ON: squaring positions come from SQUARING OFFSETS on the SQUARING tab (left / right / upper / lower; 0 = that roll does not move during squaring). OFF: previous fixed values (lower 10.5, left 3.75; right and upper do not move).',
  'Mekanik limitten gönye konumuna mesafeler. 0 = o top gönyede hareket etmez. Bir sonraki Gönye Al işleminde geçerli olur (GÖNYE OFSETLERİ AYARDAN açıkken).':
    'Distances from the mechanical limit to the squaring position. 0 = that roll does not move during squaring. Applied at the next squaring (while SQUARING OFFSETS FROM SETTINGS is on).',
  '0 = sağ top gönyede hareket etmez.': '0 = the right roll does not move during squaring.',
  '0 = üst top gönyede hareket etmez.': '0 = the upper roll does not move during squaring.',
  "AÇIK: gönyede üç alt topun üstü aynı çizgide kalsın diye çap farkı düzeltilir (GÖNYE OFSETLERİ 220'lik toplar için). Alt top büyükse sağ ve sol top (alt çap − yan çap) ÷ 2 ÷ sin θ kadar fazla çıkar (280/220 → +33,67 mm); yan toplar büyükse alt top farkın yarısı kadar fazla çıkar. Stage'ler gönyeye göre aynı kalır. XA1/YA1 hesaplanmaz, stage ayarından girilmeli. KAPALI: düzeltme yok.":
    'ON: squaring corrects the diameter difference so the tops of the three lower rolls stay in line (SQUARING OFFSETS are for 220 rolls). If the lower roll is larger, the right and left rolls advance (lower Ø − side Ø) ÷ 2 ÷ sin θ further (280/220 → +33.67 mm); if the side rolls are larger, the lower roll advances half the difference further. Stages stay relative to squaring. XA1/YA1 are not calculated; enter them in stage settings. OFF: no correction.',
}

export default en
