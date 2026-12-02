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
}

export default en
