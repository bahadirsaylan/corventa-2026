// İngilizce sözlük — 2026-11-20 güvenlik paketi: yan dayama geri sınırı, tuş takımı hızları, PC kapat / yeniden başlat,
// alarm susturma, GÜVENLİ MOD (hata tekrarı → bakım kilidi), pnömatik düğmeleri. ({0} = C# interpolasyon boşluğu)

const en: Record<string, string> = {
  // ── Tuş takımı ──

  // ── Hızlı menü ──
  'PC YENİDEN BAŞLAT': 'RESTART PC',
  'PC KAPAT': 'SHUT DOWN PC',
  'BİLGİSAYAR KAPATILSIN MI?': 'SHUT DOWN THE COMPUTER?',
  'BİLGİSAYAR YENİDEN BAŞLATILSIN MI?': 'RESTART THE COMPUTER?',
  'Hidrolik motor durdurulur, program kapanır.': 'The hydraulic motor is stopped and the program closes.',
  'DEMO / GELİŞTİRME — BİLGİSAYAR KAPATILMADI': 'DEMO / DEVELOPMENT — COMPUTER NOT SHUT DOWN',
  'YENİDEN BAŞLAT': 'RESTART',

  // ── Alarm ──
  'ALARMI SESSİZE AL': 'SILENCE ALARM',
  'ALARM SESİNİ AÇ': 'TURN ALARM SOUND ON',
  'Açıklama': 'Description',
  'ALARM KOMUTU GÖNDERİLEMEDİ — TEKRAR DENE': 'ALARM COMMAND FAILED — TRY AGAIN',
  'SUSTURULAMADI — TEKRAR DENE': 'COULD NOT SILENCE — TRY AGAIN',
  'Alarm susturuldu': 'Alarm silenced',

  // ── Makine değerleri: pnömatik ──
  'DUR': 'STOP',

  // ── Güvenli mod ──
  'GÜVENLİ MOD — BAKIM KİLİDİ': 'SAFE MODE — MAINTENANCE LOCK',
  'Yetkili kişi kilidi kapatana kadar büküm başlatılamaz.': 'Bending cannot be started until an authorized person releases the lock.',
  'KİLİDİ KAPAT': 'RELEASE LOCK',
  'GÜVENLİ MOD KAPATILDI': 'SAFE MODE RELEASED',
  'Kilit kapatılamadı: {err}': 'Lock could not be released: {err}',
  'HATA TEKRARINDA GÜVENLİ MOD': 'SAFE MODE ON REPEATED ERRORS',
  'AÇIK: aynı hata / uyarı belirtilen sürede belirtilen sayıda tekrarlarsa bakım kilidi açılır; servis yetkilisi kapatana kadar büküm başlatılamaz.':
    'ON: if the same error / warning repeats the given number of times within the given period the maintenance lock is set; bending cannot start until service releases it.',
  'TEKRAR SAYISI': 'REPEAT COUNT',
  'TEKRAR SÜRESİ': 'REPEAT PERIOD',
  'ACİL STOP DA SAYILSIN': 'COUNT EMERGENCY STOPS TOO',
  'KAPALI: operatörün bastığı acil stop sayılmaz (arıza değil).': 'OFF: emergency stops pressed by the operator are not counted (not a fault).',
  'Hata tekrar sayısı 2-20 arası olmalı': 'Repeat count must be between 2 and 20',
  'Hata tekrar penceresi 1-168 saat arası olmalı': 'Repeat period must be between 1 and 168 hours',

  // ── Yan dayama geri sınırı ──
  'YAN DAYAMA GERİ SINIRI': 'SIDE SUPPORT BACK LIMIT',
  'AÇIK: yan dayamalar sınırın gerisine gitmez (jog durur, konum reddedilir, gönyede sınıra çekilir). Sınır = bu değer veya o yan dayamanın ofseti (büyük olan).':
    'ON: side supports never go behind the limit (jog stops, positions are rejected, homing retracts to the limit). Limit = this value or that support\'s offset (whichever is larger).',
  'GERİ SINIR (EN GERİDEN)': 'BACK LIMIT (FROM FULL RETRACTION)',
  'Kalibre cetvelde mekanik en geriden mesafe. Varsayılan 5 mm.': 'Distance from the mechanical back end on the calibrated ruler. Default 5 mm.',
  'GERİ SINIR DURMA PAYI': 'BACK LIMIT STOP MARGIN',
  'Elle geri sürerken sınırın bu kadar önünde durdurulur (okuma gecikmesi + kayma). Sınırın gerisine geçiyorsa büyütün.':
    'When driving back manually it is stopped this far before the limit (read delay + coasting). Increase it if it passes the limit.',
  'Sadece geri sınır KAPALI ve ofset 0 iken: cetvel okunamıyorsa yan dayamalar bu kadar süre geri sürülür.':
    'Only when the back limit is OFF and the offset is 0: if the rulers cannot be read the side supports are driven back this long.',
  'Yan dayama geri sınırı 0-50 mm arası olmalı': 'Side support back limit must be between 0 and 50 mm',
  'Yan dayama geri sınır payı 0-30 mm arası olmalı': 'Side support back limit margin must be between 0 and 30 mm',
  '{0} GERİ SINIRDA — daha geri gidemez': '{0} AT BACK LIMIT — cannot go further back',
  '{0}: hedef {1} mm geri sınırın gerisinde (en az {2} mm)': '{0}: target {1} mm is behind the back limit (at least {2} mm)',
  '{0} CETVELİ OKUNMUYOR — GERİ ÇEKİLMEDİ (GERİ SINIRI KORUNAMAZ)': '{0} RULER NOT READ — NOT RETRACTED (BACK LIMIT CANNOT BE KEPT)',
  '{0} GERİ SINIRA GİDEMEDİ: {1}': '{0} COULD NOT REACH THE BACK LIMIT: {1}',
  '{0} {1} SN İÇİNDE GERİ SINIRA / EN GERİYE GELMEDİ': '{0} DID NOT REACH THE BACK LIMIT / FULL RETRACTION WITHIN {1} S',

  // ── Bükümde yan dayama konumları ──
  'BÜKÜMDE YAN DAYAMA KONUMLARI': 'SIDE SUPPORT POSITIONS DURING BENDING',
  'Açıkken büküm başlarken (parça sıkılmadan önce) yan dayamalar bu konumlara gider, varınca durur ve iş boyunca orada kalır. Değerler tuş takımında görünen mm (ofsetli sıfırdan). Geri sınırın gerisindeki değer sınıra çekilir. Gidemezse büküm başlamaz.':
    'When ON, the side supports move to these positions when bending starts (before clamping), stop there and stay for the whole job. Values are the mm shown on the keypad (from the offset zero). Values behind the back limit are raised to the limit. If they cannot get there, bending does not start.',
  'BÜKÜMDE YAN DAYAMALARI KONUMA GÖNDER': 'SEND SIDE SUPPORTS TO POSITION DURING BENDING',
  'TOP ÇENE KALINLIĞI (SAĞ + SOL GÖVDE)': 'ROLL JAW THICKNESS (RIGHT + LEFT BODY)',
  'Gövde bükümde sıfırdan bu kadar ileri çıkar.': 'During bending the body moves this far forward from zero.',
  'Yan dayamalar büküm konumuna gidiyor...': 'Side supports moving to bending position...',
  'Bükümde yan dayama konumları -50 … 400 mm arası olmalı': 'Side support bending positions must be between -50 and 400 mm',
  'Bükümde yan dayama konumu: {0}': 'Side support bending position: {0}',
  'Bükümde yan dayama konuma gidemedi: {0}': 'Side support could not reach bending position: {0}',
  '{0} zaten {1} mm konumunda': '{0} already at {1} mm',

  // ── AI öğrenme (2026-11-23) ──
  'İLK GERİ ESNEME ÖLÇÜMÜ': 'FIRST SPRINGBACK MEASUREMENT',
  'Kaydın ilk ölçümü (çap) bu parçanın ilk ölçümüne yakın olmalı': "The record's first measurement (diameter) must be close to this part's first measurement",
  'Büküm hızı (%) farkı': 'Bending speed (%) difference',
  'piston hızı toleransı 0..100 % olmalı': 'piston speed tolerance must be 0..100 %',
  'ilk ölçüm benzerlik toleransı 0..1000 mm olmalı': 'first measurement similarity tolerance must be 0..1000 mm',
  'AI ÖĞRENME: ilk ölçüm {0} mm — benzer kayıt yok, klasik düzeltme': 'AI LEARNING: first measurement {0} mm — no similar record, classic correction',
  "AI ÖĞRENME: ilk ölçüm {0} mm ≈ Job #{1} → doğrudan {2} mm'ye (o kayıtta parçayı toleransa sokan pozisyon)": 'AI LEARNING: first measurement {0} mm ≈ Job #{1} → directly to {2} mm (the position that brought that part into tolerance)',
  'Düzeltme {0} mm, adım {1} mm → {2} parçada (her parçada rotasyon)': 'Correction {0} mm, step {1} mm → in {2} parts (rotation in each part)',

  // ── Elle konumlandırma çizimi (2026-11-23) ──
  'SOL PARÇA SENSÖRÜNÜN YERİ': 'LOCATION OF THE LEFT PART SENSOR',
  'Makineye önden bakınca "SOL" parça varlık sensörünün durduğu taraf. Sadece elle konumlandırma çizimini etkiler.':
    'The side where the "LEFT" part presence sensor sits when looking at the machine from the front. Only affects the manual placement drawing.',
  'SAĞDA': 'ON THE RIGHT',
  'SOLDA': 'ON THE LEFT',
  'PARÇA {mm} mm': 'PART {mm} mm',

  'SIKIŞTIRMA SÜRÜYOR — yan dayama hareket ettirilemez (üst top basıncını bozar)': 'CLAMPING IN PROGRESS — side supports cannot move (it disturbs the upper roll pressure)',

  'TOP ÇENE KALINLIĞI': 'ROLL JAW THICKNESS',
  'Gövde ve mafsal bu kadar + kendi ek değeri kadar ileri çıkar.': 'Body and joint move forward by this plus their own extra value.',
  'SAĞ GÖVDE (EK)': 'RIGHT BODY (EXTRA)',
  'SOL GÖVDE (EK)': 'LEFT BODY (EXTRA)',
  'SAĞ MAFSAL (EK)': 'RIGHT JOINT (EXTRA)',
  'SOL MAFSAL (EK)': 'LEFT JOINT (EXTRA)',
  'Hedef = çene kalınlığı + bu değer.': 'Target = jaw thickness + this value.',

  'PARÇA UCUNU SENSÖR TARAFINDA MERKEZDEN {mm} MM UZAĞA (SENSÖR HİZASINA) GETİRİN.': 'BRING THE PART END ON THE SENSOR SIDE {mm} MM FROM THE CENTER (IN LINE WITH THE SENSOR).',

  'ÖLÇÜMDE GÖVDEYİ GERİ ÇEK': 'RETRACT BODY DURING MEASUREMENT',
  'Geri esneme ölçümünden önce ölçüm tarafındaki gövde geri sınıra çekilir, ölçümden sonra eski yerine döner. Geri çekilemezse ölçüm yapılmaz.':
    'Before the springback measurement the body on the measuring side retracts to the back limit and returns afterwards. If it cannot retract, no measurement is made.',
  'Ölçüm için mafsal geri çekilemedi: {0}': 'Joint could not be retracted for measurement: {0}',
  'Mafsal ölçümden sonra eski yerine dönemedi: {0}': 'Joint could not return to its position after measurement: {0}',
  // 2026-11-28 — ölçümde geri çekilen artık fiziksel GÖVDE
  'Ölçüm için gövde geri çekilemedi: {0}': 'Body could not be retracted for measurement: {0}',
  'Gövde ölçümden sonra eski yerine dönemedi: {0}': 'Body could not return to its position after measurement: {0}',

  // ── Sensör durumları (2026-11-23, sadece arayüz) ──
  'SENSÖR DURUMLARI': 'SENSOR STATES',
  'ÖNİZLEME — seçimler henüz makineye uygulanmıyor.': 'PREVIEW — selections are not applied to the machine yet.',
  'AKTİF: kullanılır · PASİF: gösterilir, hata vermez · DEAKTİF: yok sayılır': 'ACTIVE: used · PASSIVE: shown, raises no errors · DISABLED: ignored',
  'PARÇA VARLIK SENSÖRLERİ': 'PART PRESENCE SENSORS',
  'SOL PARÇA VARLIK': 'LEFT PART PRESENCE',
  'SAĞ PARÇA VARLIK': 'RIGHT PART PRESENCE',
  'GERİ ESNEME ÖLÇÜM SENSÖRLERİ': 'SPRINGBACK MEASUREMENT SENSORS',
  'SOL ÖLÇÜM SENSÖRÜ': 'LEFT MEASUREMENT SENSOR',
  'SAĞ ÖLÇÜM SENSÖRÜ': 'RIGHT MEASUREMENT SENSOR',
  'PİSTON CETVELLERİ': 'PISTON RULERS',
  'SAĞ TOP CETVELİ': 'RIGHT ROLL RULER',
  'SOL TOP CETVELİ': 'LEFT ROLL RULER',
  'ÜST TOP CETVELİ': 'UPPER ROLL RULER',
  'ALT TOP CETVELİ': 'LOWER ROLL RULER',
  'YAN DAYAMA CETVELLERİ': 'SIDE SUPPORT RULERS',
  'HİDROLİK SENSÖRLERİ': 'HYDRAULIC SENSORS',
  'S1 BASINÇ': 'S1 PRESSURE',
  'S2 BASINÇ': 'S2 PRESSURE',
  'S1 AKIŞ': 'S1 FLOW',
  'S2 AKIŞ': 'S2 FLOW',
  'YAĞ SEVİYESİ': 'OIL LEVEL',
  'NEM': 'HUMIDITY',
  'AKTİF': 'ACTIVE',
  'PASİF': 'PASSIVE',
  'DEAKTİF': 'DISABLED',

  // ── Yan dayama sırası (2026-11-23) ──
  'STAGE GEÇİŞİNDE YAN DAYAMALARI SIFIRA ÇEK': 'RETRACT SIDE SUPPORTS TO ZERO ON STAGE CHANGE',
  'KARŞI TARAF EK MESAFE': 'OPPOSITE SIDE EXTRA DISTANCE',
  'Dairesel bükümde karşı taraf yan dayamaları, ilk rotasyonda parça emniyet payı + stage XA1 + bu kadar ilerleyince gelir.':
    'In circular bending the opposite side supports come in once the part has travelled safety margin + stage XA1 + this distance in the first rotation.',
  // 2026-11-29 SENSÖR DENEMESİ
  'SENSÖR DENEMESİ': 'SENSOR TEST',
  'ÖLÇÜM SENSÖRÜ': 'MEASURING SENSOR',
  'ÖLÇ': 'MEASURE',
  'DURDURULUYOR…': 'STOPPING…',
  'ÖLÇÜLÜYOR — gövde geri, pnömatik uzar, sensör okunur, pnömatik geri çekilir…': 'MEASURING — body back, pneumatic extends, sensor is read, pneumatic retracts…',
  'Parçayı sensörün önüne koyun ve ÖLÇ deyin.': 'Place the part in front of the sensor and press MEASURE.',
  'Büküm devam ediyor — deneme yapılamaz.': 'Bending in progress — test not possible.',
  'Ölçüm yapılamadı': 'Measurement failed',
  'PARÇA ÇAPI (Ø)': 'PART DIAMETER (Ø)',
  'SEHİM (H)': 'SAG (H)',
  'YARIÇAP (R)': 'RADIUS (R)',
  'YARIM GENİŞLİK (L)': 'HALF WIDTH (L)',
  'OKUMA SÜRESİ': 'READING TIME',
  'TOPLAM SÜRE': 'TOTAL TIME',
  'OKUMA SAYISI': 'READINGS',
  'Ayarlar: uzatma bekleme {a} ms · ölçüm süresi {b} ms · geri çekme {c} ms': 'Settings: extend wait {a} ms · sample time {b} ms · retract {c} ms',
  'OKUMALAR': 'READINGS',
  'boştaki {b} · temas eşiği {c} · ±{t} pulse': 'idle {b} · contact threshold {c} · ±{t} pulse',
  'boştaki {b} · temas eşiği {c} · şok beklemesi {s} ms · {n} okuma ±{t} pulse': 'idle {b} · contact threshold {c} · shock wait {s} ms · {n} readings ±{t} pulse',
  'Şok beklemesi (sayılmaz)': 'Shock wait (not counted)',
  'Biçim ms:ham · turuncu = temas başı · gri = şok beklemesi · yeşil = sabit sayılan (H bunların ortalaması)': 'Format ms:raw · orange = contact start · grey = shock wait · green = counted as stable (H is their average)',
  // 2026-11-30 — SENSÖR DENEMESİ ölçüm ayarları
  'ÖLÇÜM AYARLARI': 'MEASUREMENT SETTINGS',
  'Rulman düzeltmesi: R {raw} − {r} = {fin} mm': 'Roller correction: R {raw} − {r} = {fin} mm',
  'Okumalar, grafik ve süreler sonraki sayfada (›).': 'Readings, chart and durations are on the next page (›).',
  'TOLERANS': 'TOLERANCE',
  'Sabit sayılan okumaların hepsi bu aralıkta olmalı (en büyük − en küçük ≤ 2 × tolerans). 1 pulse = makine ayarındaki pulse başına mm (vars. 4).':
    'All readings counted as stable must be within this range (largest − smallest ≤ 2 × tolerance). 1 pulse = the mm per pulse machine setting (default 4).',
  'Sensör parçaya değince önce ŞOK BEKLEMESİ kadar beklenir (bu sürede okumalar sayılmaz), sonra art arda OKUMA SAYISI kadar okuma ± TOLERANS içinde kalınca ölçüm biter; çap bu okumaların ortalamasından hesaplanır. KAYDET makine ayarına yazar: bükümdeki geri esneme ölçümü de aynı değerleri kullanır (Admin Ayarları ölçüm alanlarıyla aynı ayar).':
    'When the sensor touches the part it first waits for the SHOCK WAIT (readings are not counted meanwhile), then the measurement finishes when READING COUNT consecutive readings stay within ± TOLERANCE; the diameter is computed from their average. SAVE writes the machine setting: the springback measurement during bending uses the same values (same setting as the Admin Settings measurement fields).',
  'Ölçüm ayarları okunamadı': 'Measurement settings could not be read',
  'Kaydedildi — büküm ölçümü de bu ayarları kullanır.': 'Saved — the bending measurement uses these settings too.',
  '± {p} pulse = ± {mm} mm': '± {p} pulse = ± {mm} mm',
  'Okuma (ham)': 'Reading (raw)',
  'Temas başı': 'Contact start',
  'Sabit sayılan': 'Counted as stable',
  'Biçim ms:ham · turuncu = temas başı · yeşil = sabit sayılan (H bunların ortalaması)': 'Format ms:raw · orange = contact start · green = counted as stable (H is their average)',
  '{n} okumanın {m} tanesi gösteriliyor, tamamı makine logunda': 'showing {m} of {n} readings, all are in the machine log',
  'Ölçüm bitince okumalar burada görünür.': 'Readings appear here when the measurement ends.',
  'Henüz deneme yapılmadı.': 'No test yet.',
  // 2026-11-29 top değişiminde boşluk alma
  'TOP DEĞİŞİMİNDE BOŞLUK ALMA': 'SLACK TAKE-UP AT ROLL SWAP',
  'YAP': 'DO',
  'YAPMA': "DON'T",
  'YAP: dairesel bükümde her top değişiminde bükmeyi yapan top geri çekildikten sonra, diğer top gelmeden önce üst top boşluk alır (pasolardaki boşluk almanın aynısı: boşluk alma mesafesi / basıncı ve BOŞLUK ALMA HIZI). Büküm, DEVAM ET, geri esneme düzeltmesi ve elle düzeltmede. YAPMA: eski davranış.':
    "DO: in circular bending, at every roll swap the upper roll takes up slack after the bending roll retracts and before the other roll comes in (same as the per-pass slack take-up: slack distance / pressure and SLACK SPEED). In bending, CONTINUE, springback correction and manual correction. DON'T: old behaviour.",
  'PİSTON HEDEFİ YUVARLAMA': 'PISTON TARGET ROUNDING',
  'YUKARI': 'UP',
  'AŞAĞI': 'DOWN',
  'PLC piston hedefini 0,1 mm adımlarla alır. YUKARI: küsurat yukarı yuvarlanır (30,64 → 30,7) — küçük ileri hareketler (boşluk alma) kaybolmaz. AŞAĞI: eski davranış, küsurat atılır (30,64 → 30,6).':
    'The PLC takes the piston target in 0.1 mm steps. UP: the fraction is rounded up (30.64 → 30.7) so small forward moves (slack take-up) are not lost. DOWN: old behaviour, the fraction is dropped (30.64 → 30.6).',
  // 2026-11-30 güvenli kapatma
  "KAPATMADA GÖNYE": "GONYE ON SHUTDOWN",
  "AL": "DO",
  "ALMA": "DON'T",
  "SORUN KONTROLÜ": "CHECK",
  "MOTOR / FAN / ALARM KAPAT": "MOTOR / FAN / ALARM OFF",
  "BİLGİSAYAR": "COMPUTER",
  "ATLANDI": "SKIPPED",
  "GÜVENLİ KAPATMA": "SAFE SHUTDOWN",
  "GÜVENLİ YENİDEN BAŞLATMA": "SAFE RESTART",
  "ŞU AN KAPATILAMAZ:": "CANNOT SHUT DOWN NOW:",
  "İşlem bitince tekrar deneyin.": "Try again when the operation has finished.",
  "GÖNYE ALINAMAZ:": "GONYE NOT POSSIBLE:",
  "Gönyesiz güvenli kapatma yapılabilir: motor, fan ve alarm kapatılır.": "Safe shutdown without gonye is possible: motor, fan and alarm are switched off.",
  "Makine gönyeye alınacak, sonra hidrolik motor, fan ve alarm kapatılıp bilgisayar kapanacak. Toplar arasında parça olmadığından emin olun.": "The machine will take gonye, then hydraulic motor, fan and alarm are switched off and the computer shuts down. Make sure there is no part between the rolls.",
  "Hidrolik motor, fan ve alarm kapatılıp bilgisayar kapanacak (gönye ayarı kapalı).": "Hydraulic motor, fan and alarm are switched off and the computer shuts down (gonye setting off).",
  "GÖNYE ÖNCESİ ONAY": "CONFIRM BEFORE GONYE",
  "Topların arasında ve önünde parça / engel olmadığını kontrol edin.": "Check that there is no part / obstacle between and in front of the rolls.",
  "TEKRAR KONTROL ET": "CHECK AGAIN",
  "GÖNYE AL VE KAPAT": "TAKE GONYE AND SHUT DOWN",
  "GÜVENLİ KAPAT": "SAFE SHUTDOWN",
  "ENGEL YOK — DEVAM": "NO OBSTACLE — CONTINUE",
  "GÖNYESİZ GÜVENLİ KAPAT": "SAFE SHUTDOWN WITHOUT GONYE",
  "Kontrol ediliyor…": "Checking…",
  "Lütfen bekleyin — makineye dokunmayın.": "Please wait — do not touch the machine.",
  "HİDROLİK MOTOR ÇALIŞMADI": "HYDRAULIC MOTOR DID NOT START",
  "KAPATILAMADI — {e}": "COULD NOT SWITCH OFF — {e}",
  "Makine yazılımına ulaşılamıyor: {e}": "Machine software not reachable: {e}",
  "ZORLA KAPAT": "FORCE SHUTDOWN",
  "ZORLA KAPATILSIN MI?": "FORCE SHUTDOWN?",
  "EVET, ZORLA KAPAT": "YES, FORCE SHUTDOWN",
  "VAZGEÇ": "CANCEL",
  "Makine durumu kontrol edilmeden ve gönye alınmadan kapatılır. Hidrolik motor, fan ve alarm kapatılmaya çalışılır; olmazsa da bilgisayar kapanır.": "Shuts down without checking the machine and without gonye. Motor, fan and alarm are switched off if possible; the computer shuts down either way.",
  "DİKKAT: makine şu an meşgul — çalışan iş yarıda kalır.": "WARNING: the machine is busy — the running job will be interrupted.",
  "Bu işlem kullanıcı adınızla kayda geçer (Hata Kayıtları).": "This action is recorded with your user name (Error Reports).",
  "ZORLA KAPATMA": "FORCED SHUTDOWN",
  "Kapatma kontrolü yanıtı anlaşılamadı": "Shutdown check response not understood",
  "DAİRESEL — YAN DAYAMA BAŞLAMA": "CIRCULAR — SIDE SUPPORT START",
  "|XA1|: parça stage XA1 kadar ilerleyince yan dayamalar konuma gönderilir (rotasyon durmadan). |XA1| × 2: eski, kısa rotasyon mesafesinde. Büküm akışı (kısa rotasyon, top değişimi) değişmez. Sadece YAN DAYAMA SIRASINDA ROTASYON = DURMADAN iken geçerli.": "|XA1|: side supports are sent to position once the part has moved stage XA1 (rotation keeps running). |XA1| × 2: old, at the short-rotation distance. The bending flow (short rotation, roll swap) does not change. Only applies when ROTATION DURING SIDE SUPPORT = WITHOUT STOPPING.",
  "DAİRESEL — MAKARA HER PASODA YUKARI": "CIRCULAR — REEL UP EVERY PASS",
  "AÇIK: büküm N pasoda bitecekse parçanın gittiği taraftaki makara her pasoda rotasyonla birlikte paso / N kadar yükselir, son pasoda üst sınırda olur (paso sayısı adaptif temastan sonra değişirse yeni sayıya göre). Büküm bitince iki makara üst sınırda kalır (geri esneme). Başlangıç = makara büküm konumu, üst sınır = izin verilen aralığın üstü − MAKARA ÜST PAYI. KAPALI: makara büküm konumunda sabit.": "ON: if bending takes N passes, the reel on the side the part moves towards rises by pass / N with every pass during rotation and is at the top limit on the last pass (if the pass count changes after adaptive contact, the new count is used). When bending ends both reels stay at the top limit (springback). Start = reel bending position, top limit = top of the allowed range − REEL TOP MARGIN. OFF: reel stays at its bending position.",
  "MAKARA ÜST PAYI": "REEL TOP MARGIN",
  "Makara üst sınırı, izin verilen aralığın üstünden bu kadar aşağıda — kurs sonuna dayanmasın.": "The reel top limit is this much below the top of the allowed range — so it does not hit the end of stroke.",
}

export default en
