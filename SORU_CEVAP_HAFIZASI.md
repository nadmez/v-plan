# v-plan — Soru-cevap hafızası

Son güncelleme: 29 Aralık 2026 (Aşama 4 oturum teyidi)
Amaç: Ajanların daha önce sorulmuş ürün, teslim ve ortam sorularını yeniden sormaması.  
Güncel ürün özeti: [`PROJE_HAFIZASI.md`](PROJE_HAFIZASI.md). Bu dosya soru, yanıt, tarih ve değişen yanıtların kaydıdır.

## Ajanlar için kullanım

1. Ürün, kapsam, akış, teslim veya ortam kuralı gerektiğinde önce bu dosyayı, sonra `PROJE_HAFIZASI.md` dosyasını oku.
2. **Geçerli yanıt** sütunu şu an uygulanacak karardır. Eski yanıt silinmez; **Yanıt geçmişi** içinde durur.
3. Aynı soru daha önce yanıtlandıysa kullanıcıya tekrar sorma. Yeni bir yanıt gelirse hem bu dosyaya hem `PROJE_HAFIZASI.md` içine işle; eski yanıtı geçmişte bırak.
4. Yanıt yoksa veya **Açık** ise yalnızca o işi beklet; bağımsız işi durdurma.
5. Eski sohbette form yanıtının ham seçenek kimliği her zaman saklanmadı. Böyle kayıtlarda kaynak, asistanın bir sonraki turdaki özeti ve o gün `PROJE_HAFIZASI.md` içine yazılan karardır.

Kaynak sohbetler:

- Eski planlama sohbeti: ürün keşfi, arayüz, rol becerileri ve beş aşamalı MVP planı. 27 Aralık 2026.
- Uygulama sohbeti: Aşama 1 öncesi ürün soruları. 27 Aralık 2026.

## Değişen yanıtlar — silinmedi

| Konu                            | Önceki yanıt                                                                                                         | Sonraki / geçerli yanıt                                                                                                           | Ne zaman değişti                                                                              |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Organizatör yetkisi             | Plan turu 1/5: organizatör yetkisi **davetle** verilir.                                                              | Davet yok. Giriş yapan her hesap maç yayımlayabilir ve oyuncu olabilir.                                                           | Aynı plan görüşmesinde, 3/5 turundaki kullanıcı yanıtı önceki davet tercihini değiştirdi.     |
| Kontenjan                       | İlk ürün taslağında organizatör kapasiteyi belirler. Plan turu 4/5’te aktif kayıt varken kontenjan değişimi soruldu. | Kapasite sabit **12 asil + en fazla 2 yedek**; formda düzenlenmez.                                                                | Plan turu 4/5 ek kararları.                                                                   |
| Yedek / bekleme listesi         | İlk MVP önerisinde bekleme listesi kapsam dışıydı.                                                                   | İlk teslimde en fazla 2 yedek vardır. Sınırsız bekleme listesi hâlâ kapsam dışıdır.                                               | Plan turu 4/5.                                                                                |
| Yedekten asile geçiş            | Öneri: kaydı önce kesinleşen yedek otomatik asile geçsin.                                                            | Kullanıcı onaylı teklif: ilk uygun yedeğe yer önerilir; kabul ederse asile geçer.                                                 | Plan turu 4/5 ek kararları. `reserve_promotion` için önerilen otomatik geçiş seçilmedi.       |
| Cihaz                           | İlk MVP kararı: fiziksel doğrulama iPhone **ve** Android’i kapsar.                                                   | Eldeki cihaz Android; ilk deneme Android. iPhone kapsamda kalır, sonra gelir. İki platform ancak iki fiziksel kanıtla tamamlanır. | Kullanılabilirlik turu ve plan turu 5/5. İlk “ikisi de” kararı iptal edilmedi; sıra netleşti. |
| İlk hazır olma kanıtı           | Project Manager sorusunda öneri: geçen test + iPhone ve Android.                                                     | Geçen test + eldeki tek fiziksel cihazda Expo Go. İkinci platform açık risk.                                                      | Project Manager beceri turu.                                                                  |
| Görünen ad                      | Aşama 1 uygulamasında öneri: ad deneme hesabında hazır dursun.                                                       | İlk girişte görünen ad sorulur.                                                                                                   | Aşama 1 soru turu.                                                                            |
| Maç saati değişince son ayrılma | Aşama 1 uygulamasında öneri: son ayrılma saati olduğu gibi kalsın.                                                   | Başlangıç değişince son ayrılma saati aynı miktarda kayar.                                                                        | Aşama 1 soru turu.                                                                            |
| Başlamış maç                    | Aşama 1 uygulamasında öneri: düzenleme yok, iptal mümkün.                                                            | Başlamış maçta sahibi **düzenleyemez ve iptal edemez**.                                                                           | Aşama 1 soru turu.                                                                            |
| Aşama 2 ortamı                  | Aşama 1 sorusunda ağ, PostgreSQL izni, manuel kontrol sorumlusu ve harcama birlikte soruldu.                         | Yalnızca “Android telefon var ve Expo Go kurulu” onaylandı. Diğerleri bu turda seçilmedi; açık kaldı.                             | Aşama 1 soru turu.                                                                            |
| Aşama 2 ortamı                  | Aşama 1’de ağ, PostgreSQL izni ve manuel kontrol sorumlusu açık kaldı.                                               | Aynı yerel ağ: evet. Yerel PostgreSQL: izin verildi. Manuel telefon kontrolleri: kullanıcı yapacak.                               | Aşama 2 oturumu, 27 Aralık 2026.                                                              |

---

## Keşif ve ilk MVP kararları

### Q-001 — Takip ve gerçek push ilk pilotta şart mı?

- **Aşama:** Keşif / ilk teslim sınırı
- **Soru:** İlk kullanılabilir pilotta organizatör takibi ve gerçek push bildirimi şart mı?
- **Geçerli yanıt:** Önce Expo Go’da maç açma ve katılım; takip ve push bir sonraki teslimde.
- **Yanıt geçmişi:** 27 Aralık 2026, ilk MVP formu. Önerilen seçenek kabul edildi.
- **Durum:** Geçerli

### Q-002 — Son boş yer yarışı

- **Aşama:** Keşif / Aşama 4
- **Soru:** Son boş yer için birden fazla oyuncu başvurursa yer nasıl verilsin?
- **Geçerli yanıt:** Uygun olan ve sunucuda kaydı ilk kesinleşen oyuncuya otomatik verilir. Organizatör onayı yok. Sunucuya geliş sırası veya telefon dokunma zamanı garanti edilmez.
- **Yanıt geçmişi:** 27 Aralık 2026, ilk MVP formu. Önerilen seçenek kabul edildi.
- **Durum:** Geçerli

### Q-003 — İlk pilot ücreti

- **Aşama:** Keşif
- **Soru:** İlk pilot maçların ücretini nasıl ele alalım?
- **Geçerli yanıt:** Ücretsiz maçlarla başlanır. Kart ödemesi daha sonra.
- **Yanıt geçmişi:** 27 Aralık 2026, ilk MVP formu.
- **Durum:** Geçerli

### Q-004 — İlk fiziksel cihaz testi

- **Aşama:** Keşif / Aşama 5
- **Soru:** İlk fiziksel cihaz testini hangi platformda yapacaksın?
- **Geçerli yanıt:** Doğrulama kapsamı iPhone ve Android’dir. Eldeki cihaz Android olduğu için ilk deneme Android’de yapılır. iPhone sonra gelir.
- **Yanıt geçmişi:**
  1. 27 Aralık 2026 ilk MVP formu: İkisi de.
  2. 27 Aralık 2026 kullanılabilirlik turu: Öncelik Android; fiziksel Android telefon var.
  3. 27 Aralık 2026 Aşama 1 turu: iPhone daha sonra gelecek; şimdi Android ile devam.
- **Durum:** Geçerli; önceki “ikisi de” kapsam kararı duruyor, sıra değişti.

### Q-005 — Pilot grubu var mı?

- **Aşama:** Keşif / Aşama 1 / Aşama 5
- **Soru:** İlk maçları hangi grupla düzenleyebiliriz? / İlk ücretsiz maçları kimlerle deneyebiliriz?
- **Geçerli yanıt:** Henüz pilot grubu veya organizatör yok. Önce deneme hesaplarıyla cihaz doğrulaması yapılır. Gerçek pilot sonucu varmış gibi raporlanmaz.
- **Yanıt geçmişi:** İlk turda açık kaldı. Plan turu 1/5’te `none` yanıtı kayda geçti. Aşama 1 turunda grup hâlâ yok.
- **Durum:** Geçerli. Grup bulununca dış erişim ayrıca seçilecek.

---

## Arayüz ve kullanılabilirlik

### Q-006 — Kullanım ilkesi ve cihaz yüzeyi

- **Aşama:** Arayüz / Aşama 3–5
- **Soru:** Uygulama nasıl kullanılacak?
- **Geçerli yanıt:** En önemli ilke kolay kullanılabilirlik. Ağırlıklı telefon, dik kullanım. İlk deneme Android. Push ürün için merkezi; teslim sırası yine ikinci teslim.
- **Yanıt geçmişi:** 27 Aralık 2026, kullanıcı serbest metin.
- **Durum:** Geçerli

### Q-007 — UI kütüphanesi ve akış

- **Aşama:** Arayüz / Aşama 3–4
- **Soru:** Hangi arayüz yaklaşımı kullanılsın?
- **Geçerli yanıt:** React Native Paper ana kütüphane. Expo Router. Maç listesi `FlatList`. Akış: yaklaşan maç listesi → tam ekran detay → `Katıl`. İlk pilotta alt sekme, fotoğraf ve ayrıntılı filtre yok. Paper’ın karşılamadığı yerel tarih/saat seçicide hedef SDK ile uyumlu `@expo/ui` değerlendirilir.
- **Yanıt geçmişi:** 27 Aralık 2026, kullanıcı: “React Native Paper kullanalım tercihini kaydet, diğer önerilerini de kabul ediyorum.”
- **Durum:** Geçerli

---

## Plan turu — Aşama 1 Pilot ve erişim

### Q-008 — Maç görünürlüğü

- **Aşama:** Aşama 1
- **Soru:** Pilotta yayımlanan maçları kim görebilsin ve katılabilsin?
- **Geçerli yanıt:** Giriş yapan herkes maçları görür; koşullar ve kontenjan uygunsa katılır. Giriş yapmamış kullanıcı giriş ekranını görür.
- **Yanıt geçmişi:** Plan turu 1/5: giriş yapan herkes. Aşama 1 uygulaması: oturumsuz kullanıcı giriş ekranını görür; liste ve detay giriş ister.
- **Durum:** Geçerli

### Q-009 — Kim maç yayımlayabilir?

- **Aşama:** Aşama 1 / Aşama 3
- **Soru:** İlk pilotta kimin maç yayımlayabileceğini nasıl belirleyelim?
- **Geçerli yanıt:** Giriş yapan her hesap maç yayımlayabilir. Ayrı rol, davet veya onay yok.
- **Yanıt geçmişi:**
  1. Plan turu 1/5: asistan özeti “organizatör yetkisi davetle verilecek” dedi.
  2. Plan turu 3/5: kullanıcı önceki davet tercihini değiştirdi; davet yok.
- **Durum:** Geçerli yanıt davetsiz modeldir. Davet yanıtı geçersizdir, geçmişte durur.

### Q-010 — Tek hesap, iki iş

- **Aşama:** Aşama 1
- **Soru:** Organizatör yetkisi olan hesap başka bir organizatörün maçına oyuncu olarak katılabilsin mi?
- **Geçerli yanıt:** Evet. Tek hesap her iki işi yapar. Sahibi kendi maçına da `Katıl` ile yer alır; yayımlama otomatik yer ayırmaz.
- **Yanıt geçmişi:** Plan turu 1/5 ve 4/5.
- **Durum:** Geçerli

---

## Plan turu — Aşama 2 Teknik temel

### Q-011 — Altyapı yaklaşımı

- **Aşama:** Aşama 2
- **Soru:** İlk sürümde hesaplar, yetki ve PostgreSQL hangi altyapıyla ele alınsın?
- **Geçerli yanıt:** Önce yerel sunucu ve yerel PostgreSQL. Uzaktan erişilen pilot ortamı sonra seçilir. Sunucu framework’ü ve kimlik kütüphanesi henüz seçilmedi; uygulayan model en küçük yerel doğrulamayla seçer.
- **Yanıt geçmişi:** Plan turu 2/5. Önerilen yönetilen sağlayıcı seçilmedi.
- **Durum:** Geçerli. Kütüphane seçimi hâlâ açık, kullanıcıya framework sorulmaz.

### Q-012 — Giriş yöntemi

- **Aşama:** Aşama 2
- **Soru:** İlk giriş yöntemi ne olsun?
- **Geçerli yanıt:** E-posta ve parola.
- **Yanıt geçmişi:** Plan turu 2/5. Önerilen tek kullanımlık kod seçilmedi.
- **Durum:** Geçerli

### Q-013 — Maliyet sınırı

- **Aşama:** Aşama 2
- **Soru:** İlk pilot altyapısı için hangi maliyet sınırıyla plan yapılsın?
- **Geçerli yanıt:** Ücretsiz katman veya yerel ortam. Harcama gerekirse önce kullanıcıya sorulur.
- **Yanıt geçmişi:** Plan turu 2/5. Aşama 1 uygulamasında harcama maddesi ayrıca işaretlenmedi; eski “önceden onay” kuralı duruyor.
- **Durum:** Geçerli

---

## Plan turu — Aşama 3 Organizatör akışı

### Q-014 — Daveti kim oluşturur?

- **Aşama:** Aşama 3
- **Soru:** Organizatör davetini kim oluşturabilsin?
- **Geçerli yanıt:** Davet mekanizması yok. Bu soru, Q-009’daki sonraki kararla kapandı.
- **Yanıt geçmişi:** Form davet varsayımıyla soruldu. Kullanıcı yanıtı daveti kaldırdı.
- **Durum:** Geçersiz soru / geçerli karar: davet yok.

### Q-015 — Yayımlanmış maç düzenleme

- **Aşama:** Aşama 3
- **Soru:** Yayımlanmış maçın tarihi, salonu veya kontenjanı yanlışsa organizatör ne yapabilsin?
- **Geçerli yanıt:** Katılımcı varken de tarih, saat ve salon düzenlenebilir. Kontenjan düzenlenmez. Maç başladıktan sonra düzenleme ve iptal yok.
- **Yanıt geçmişi:**
  1. Plan turu 3/5: katılımcı olsa da düzenlenebilir; değişiklik bildirme kuralı tasarlanır.
  2. Aşama 1 uygulaması: başlamış maçta düzenleme ve iptal yok.
- **Durum:** Geçerli

### Q-016 — Katılımcı listesinde ne görünür?

- **Aşama:** Aşama 3
- **Soru:** Organizatör kendi maçının katılımcı listesinde oyuncu hakkında ne görsün?
- **Geçerli yanıt:** Görünen ad ve kaydın kesinleştiği saat. E-posta veya telefon yok. Liste yalnızca maç sahibine görünür. Asil, yedek ve bekleyen teklif ayrı gruplanır.
- **Yanıt geçmişi:** Plan turu 3/5: ad + kesinleşme saati. Aşama 1 uygulaması: yalnızca sahip görür.
- **Durum:** Geçerli

### Q-017 — İptal nasıl duyurulur?

- **Aşama:** Aşama 3
- **Soru:** İlk teslimde push yokken maç iptalini oyuncular nasıl öğrensin?
- **Geçerli yanıt:** Uygulama maçı iptal olarak gösterir. Organizatör varsa mevcut grup kanalından ayrıca haber verir.
- **Yanıt geçmişi:** Plan turu 3/5.
- **Durum:** Geçerli

---

## Plan turu — Aşama 4 Oyuncu, kontenjan, yedek

### Q-018 — Saat/salon değişince kayıtlar

- **Aşama:** Aşama 3–4
- **Soru:** Katılımcısı olan maçın tarihi, saati veya salonu değişirse mevcut kayıtlar ne olsun?
- **Geçerli yanıt:** Kayıtlar korunur. Yeni bilgi uygulamada görünür. Oyuncu gerekirse ayrılır.
- **Yanıt geçmişi:** Plan turu 4/5.
- **Durum:** Geçerli

### Q-019 — Aktif kayıt varken kontenjan

- **Aşama:** Aşama 3–4
- **Soru:** Maçta aktif kayıt varken organizatör kontenjanı nasıl değiştirebilsin?
- **Geçerli yanıt:** Kontenjan hiç düzenlenmez. Sabit 12 asil + 2 yedek.
- **Yanıt geçmişi:** Soru aktif kayıt varken değişimi sordu. Aynı turun devamında kapasite sabitlendi. Ham seçenek kimliği transkriptte yok; geçerli karar `PROJE_HAFIZASI.md` kaydıdır.
- **Durum:** Geçerli

### Q-020 — Son ayrılma saati

- **Aşama:** Aşama 4
- **Soru:** Oyuncu kendi kaydını ne zamana kadar iptal edip yerini boşaltabilsin?
- **Geçerli yanıt:** Organizatör her maç için son ayrılma saatini seçer.
- **Yanıt geçmişi:** Plan turu 4/5. Önerilen “maç başlayana kadar” seçilmedi.
- **Durum:** Geçerli

### Q-021 — Değişiklik duyurusu

- **Aşama:** Aşama 3–4
- **Soru:** Push yokken saat veya salon değişince oyuncular nasıl haberdar edilsin?
- **Geçerli yanıt:** Yeni bilgi uygulamada görünür. Organizatör mevcut grup kanalından haber verir.
- **Yanıt geçmişi:** Plan turu 4/5.
- **Durum:** Geçerli

### Q-022 — Organizatör kendi maçına katılım

- **Aşama:** Aşama 4
- **Soru:** Maçı düzenleyen kişi kendi maçında kontenjana nasıl dahil olsun?
- **Geçerli yanıt:** Maç açmak yer ayırmaz. Organizatör isterse `Katıl` ile yer alır.
- **Yanıt geçmişi:** Plan turu 4/5.
- **Durum:** Geçerli

### Q-023 — Yedek yazılma

- **Aşama:** Aşama 4
- **Soru:** 12 asil yer dolduğunda ama yedek yeri boşsa oyuncu nasıl yedek yazılsın?
- **Geçerli yanıt:** Ayrı `Yedek yazıl` düğmesi. `Katıl` habersiz yedek yapmaz. Asil yer varken yedek sunulmaz.
- **Yanıt geçmişi:** Plan turu 4/5 ek. Aşama 1 uygulaması asil yer varken yedek talebinin reddini ekledi.
- **Durum:** Geçerli

### Q-024 — Asil yer açılınca yedek

- **Aşama:** Aşama 4
- **Soru:** Bir asil ayrılır ve yedek varsa boş yer nasıl doldurulsun?
- **Geçerli yanıt:** Kaydı önce kesinleşmiş uygun yedeğe teklif edilir. Kabul ederse asile geçer.
- **Yanıt geçmişi:** Öneri otomatik geçişti. Kullanıcı teklif + kabul seçti.
- **Durum:** Geçerli

### Q-025 — Ayrılma kapandıktan sonra yeni kayıt

- **Aşama:** Aşama 4
- **Soru:** Son ayrılma saatinden sonra yeni asil veya yedek kayıtları nasıl işlensin?
- **Geçerli yanıt:** Ayrılma kapanır. Boş yer varsa yeni kayıtlar maç başlayana kadar alınır.
- **Yanıt geçmişi:** Plan turu 4/5 ek.
- **Durum:** Geçerli

### Q-026 — Teklif süresince yer

- **Aşama:** Aşama 4
- **Soru:** İlk yedek yanıt verene kadar açılan asil yer ne durumda olsun?
- **Geçerli yanıt:** Yer teklif süresince o yedek için tutulur. Genel katılıma açık sayılmaz.
- **Yanıt geçmişi:** Plan turu 4/5 teklif.
- **Durum:** Geçerli

### Q-027 — Teklif süresi

- **Aşama:** Aşama 4
- **Soru:** Yedek teklifi reddederse veya cevaplamazsa ne yapılsın?
- **Geçerli yanıt:** Sunucu saatine göre 15 dakika veya maç başlangıcı, hangisi önceyse. Ret veya süre dolumunda sıradaki uygun yedeğe geçilir.
- **Yanıt geçmişi:** Plan turu 4/5 teklif. Son kayıtta “en çok 15 dakika ve asla maç başlangıcından sonra değil” ifadesi “15 dakika veya maç başlangıcı, hangisi önceyse” olarak netleştirildi.
- **Durum:** Geçerli

### Q-028 — Teklif nerede görünür?

- **Aşama:** Aşama 4
- **Soru:** Push yokken oyuncu asil yer teklifini nerede görsün?
- **Geçerli yanıt:** Maç kartı ve detayda, yalnızca ilgili kişi. İlk teslimde ek bildirim kanalı yok.
- **Yanıt geçmişi:** Plan turu 4/5 teklif.
- **Durum:** Geçerli

---

## Plan turu — Aşama 5 Cihaz ve ilk pilot

### Q-029 — Gerçek kullanıcılara erişim

- **Aşama:** Aşama 5
- **Soru:** Yerel Android doğrulamasından sonra ilk gerçek kullanıcılara nasıl erişim verilsin?
- **Geçerli yanıt:** Şimdilik kendi Android cihazda deneme. Grup bulununca dış erişim yöntemi seçilir.
- **Yanıt geçmişi:** Plan turu 5/5.
- **Durum:** Geçerli. Dış erişim yöntemi hâlâ açık.

### Q-030 — Pilot başarı sinyali

- **Aşama:** Aşama 5
- **Soru:** Bir gerçek pilot maçta en önemli başarı sinyali hangisi olsun?
- **Geçerli yanıt:** Oyuncular yerlerini mesajla ayrıca teyit etmek zorunda kalmadan yer durumunu anlayabiliyor.
- **Yanıt geçmişi:** Plan turu 5/5. Yardım almadan yayımlama destekleyici gözlemdir.
- **Durum:** Geçerli

### Q-031 — Ne kadar pilot gözlemi?

- **Aşama:** Aşama 5
- **Soru:** Gerçek grup bulununca kapsamı yeniden değerlendirmeden önce ne kadar gözlem toplansın?
- **Geçerli yanıt:** İlk gerçek maçta gözlem ve kısa geri bildirim; sonra sonraki denemeye karar verilir.
- **Yanıt geçmişi:** Plan turu 5/5.
- **Durum:** Geçerli

---

## Aşama 1 uygulama turu — 27 Aralık 2026

Bu turda kullanıcı, önerilen varsayılanları kabul etti; aşağıdaki maddelerde ayrıca seçim yaptı. Varsayılan kabulü, seçilmeyen önerileri geçerli kılar. Açıkça farklı seçilenler yukarıdaki değişen yanıtlar tablosundadır.

### Q-032 — Arayüz dili

- **Aşama:** Aşama 1 / tüm ilk teslim
- **Soru:** İlk teslim arayüz dili nedir?
- **Geçerli yanıt:** Yalnızca Türkçe.
- **Durum:** Geçerli

### Q-033 — Hesap oluşturma

- **Aşama:** Aşama 1–2
- **Soru:** İlk teslimde hesaplar nasıl oluşur?
- **Geçerli yanıt:** Yalnızca önceden eklenmiş deneme hesapları. Uygulama içi kayıt yok.
- **Durum:** Geçerli

### Q-034 — Görünen adın kaynağı

- **Aşama:** Aşama 1–2
- **Soru:** Katılımcı listesindeki görünen ad nereden gelir?
- **Geçerli yanıt:** İlk girişte sorulur. Zorunlu, kırpılır, yalnızca boşluk olamaz, yinelenen ada izin verilir. İlk teslimde bir daha sorulmaz.
- **Yanıt geçmişi:** Öneri hesapta hazır addı. Kullanıcı ilk girişte sormayı seçti. Zorunluluk ve kırpma, kabul edilen varsayılanlardır.
- **Durum:** Geçerli

### Q-035 — Saat dilimi

- **Aşama:** Aşama 2–4
- **Soru:** Maç tarihi, saati, son ayrılma ve “maç başladı” nasıl yorumlansın?
- **Geçerli yanıt:** Cihazın yerel saati. Teklif süresi sunucu saatini kullanır.
- **Durum:** Geçerli

### Q-036 — Yayımlama doğrulaması

- **Aşama:** Aşama 3
- **Soru:** Yayımlamada hangi doğrulama uygulansın?
- **Geçerli yanıt:** Tarih, saat, salon ve son ayrılma zorunlu. Salon kırpılır; yalnızca boşluk reddedilir. Başlangıç gelecekte olmalı. Son ayrılma başlangıçtan önce olmalı. Başlangıç gelecekteyse geçmiş son ayrılma kabul edilir.
- **Durum:** Geçerli

### Q-037 — Yaklaşan liste

- **Aşama:** Aşama 4
- **Soru:** Yaklaşan maç listesinde neler dursun?
- **Geçerli yanıt:** Yayımlanmış, başlamamış, iptal edilmemiş maçlar; en yakın başlangıç önce. İptal edilmiş maç listede yok; doğrudan açılırsa iptal durumu gösterilir.
- **Durum:** Geçerli

### Q-038 — Katılımcı listesini kim görür?

- **Aşama:** Aşama 3
- **Soru:** Katılımcı listesini kim görür?
- **Geçerli yanıt:** Yalnızca maç sahibi.
- **Durum:** Geçerli

### Q-039 — Başlangıç değişince ayrılma ve teklif

- **Aşama:** Aşama 3–4
- **Soru:** Sahibi maç başlangıcını değiştirirse son ayrılma ve açık teklif ne olsun?
- **Geçerli yanıt:** Son ayrılma aynı miktarda kayar. Açık teklif süresi korunur; yeni başlangıç daha erkense teklif yeni başlangıca kısaltılır. Kaydırılan son ayrılma yeni başlangıçtan önce kalmazsa güncelleme reddedilir.
- **Yanıt geçmişi:** Öneri son ayrılmayı sabit tutmaktı. Kullanıcı kaydırmayı seçti.
- **Durum:** Geçerli

### Q-040 — Yedekte ayrılma sınırı

- **Aşama:** Aşama 4
- **Soru:** Son ayrılma saati yedekteki oyuncuya da uygulansın mı?
- **Geçerli yanıt:** Evet. Sınırdan sonra yedek ayrılamaz; teklifi kabul veya ret edebilir.
- **Durum:** Geçerli

### Q-041 — Başlamış maçta sahip işlemleri

- **Aşama:** Aşama 3
- **Soru:** Maç başladıktan sonra sahibi ne yapabilir?
- **Geçerli yanıt:** Düzenleyemez ve iptal edemez.
- **Yanıt geçmişi:** Öneri iptale izin vermekti. Kullanıcı ikisini de kapattı.
- **Durum:** Geçerli

### Q-042 — Aynı anda iki asil yer

- **Aşama:** Aşama 4
- **Soru:** Aynı anda iki asil yer açılırsa teklif nasıl işler?
- **Geçerli yanıt:** İlk iki uygun yedeğe aynı anda teklif edilir. Her oyuncu yalnızca kendi teklifini görür.
- **Durum:** Geçerli

### Q-043 — Ret veya süre dolumu sonrası yedek

- **Aşama:** Aşama 4
- **Soru:** Yedek teklifi reddeder veya süre dolarsa oyuncu ne olur?
- **Geçerli yanıt:** Yedekten çıkarılır. Yedek yeri boşsa sonra yeniden yazılabilir.
- **Durum:** Geçerli

### Q-044 — Android ve Expo Go

- **Aşama:** Aşama 2 / Aşama 5
- **Soru:** Fiziksel Android ve Expo Go hazır mı?
- **Geçerli yanıt:** Evet. Telefon elde ve Expo Go kurulu.
- **Durum:** Geçerli

### Q-045 — iPhone ve pilot grubu şimdi

- **Aşama:** Aşama 5
- **Soru:** iPhone ve gerçek pilot grubunun şu anki durumu nedir?
- **Geçerli yanıt:** iPhone daha sonra gelecek; şimdi Android ile devam. Gerçek pilot grubu hâlâ yok.
- **Durum:** Geçerli

### Kabul edilen Aşama 1 varsayılanları

Kullanıcı “önerilen varsayılanları kabul et” dedi. Bunlar da yanıttır:

- **Q-046** Giriş yokken giriş ekranı; liste ve detay giriş ister.
- **Q-047** Çıkış vardır; çıkıştan sonra korunan ekranlar yeniden giriş ister.
- **Q-048** Yanlış e-posta veya parola genel hata gösterir; yeniden denenebilir; kilit yok.
- **Q-049** Oturum, çıkışa kadar uygulama yeniden açılınca da sürer.
- **Q-050** Başarılı yayımlama yeni maç detayını açar. Aynı isteğin tekrarı ikinci maç açmaz. Aynı salon ve saatte birden fazla maç olabilir.
- **Q-051** İptal ayrı onay ister; onayı kapatmak bir şey yapmaz; iptal geri alınamaz. Mevcut kayıtlar sahibine görünür kalır.
- **Q-052** Ayrılan oyuncu, yer boşsa ve kayıt açıksa yeniden katılabilir veya yedek yazılabilir.
- **Q-053** Asil ve yedek birlikte doluysa `Dolu` gösterilir; `Katıl` ve `Yedek yazıl` gizlenir.
- **Q-054** Uygun yedek yoksa açılan asil yer hemen genel katılıma açılır.
- **Q-055** Teklif eylemleri `Kabul et` / `Reddet`. Ayrılma eylemi `Ayrıl`, onaylıdır. Sahibi kendi maçından ayrılabilir.
- **Q-056** Maç başladıktan sonra yeni katılım, yedek yazılma ve ayrılma kapanır.
- **Q-057** Son ayrılma saati, maç başlamadan, başlangıçtan önce olma kuralıyla düzenlenebilir.

---

## Aşama 2 ortam turu — 27 Aralık 2026

Kullanıcı bu oturumda aşamayı **Aşama 2** olarak doğruladı. Aşağıdaki ortam soruları yanıtlandı.

### Q-058 — Aynı yerel ağ

- **Aşama:** Aşama 2
- **Soru:** Android telefon ile bu geliştirici bilgisayarı aynı yerel ağda mı?
- **Geçerli yanıt:** Evet. Aynı yerel ağdalar.
- **Durum:** Geçerli

### Q-059 — Yerel PostgreSQL izni

- **Aşama:** Aşama 2
- **Soru:** Bu makinede yerel PostgreSQL kurulabilir mi?
- **Geçerli yanıt:** Evet. Yerel PostgreSQL kurulumuna izin verildi. Harcama kuralı duruyor; bu izin ücretli servis açmaz.
- **Durum:** Geçerli

### Q-060 — Manuel telefon kontrolleri

- **Aşama:** Aşama 2 / Aşama 5
- **Soru:** Fiziksel Android telefon kontrollerini kim yapacak?
- **Geçerli yanıt:** Kullanıcı yapacak.
- **Durum:** Geçerli

### Q-061 — Çıkış başarısız olursa

- **Aşama:** Aşama 2 / VP-003
- **Soru:** Karşılama ekranında Çıkış başarısız olursa (bağlantı yok veya sunucu isteği reddederse) ne olsun?
- **Geçerli yanıt:** Yine de çıkış yapılmış say ve giriş ekranını göster.
- **Yanıt geçmişi:** 27 Aralık 2026, kullanıcı form yanıtı `force-out`.
- **Durum:** Geçerli

### Q-062 — GoodRec ve Spond uyarlama yönü

- **Aşama:** Aşama 2 araştırması; Aşama 3–5’e devir.
- **Konu:** Rakip incelemesindeki hangi yaklaşım mevcut pilot işlerine referans olacak?
- **Kayıt:** Kullanıcı GoodRec’i arayüz referansı olarak istedi ve 28 Aralık 2026’da önerileri “Uyarlama önerilerin iyi görünüyor” diye karşıladı. GoodRec liste/detay düzeni, Spond sıradaki yedeğe kişisel teklif için referans olarak mevcut işlere bağlandı.
- **Durum:** Tasarım yönü kaydedildi. Bu geri bildirim yeni özellik veya ürün kuralı onayı değildir. Ayrıntı ve faz eşlemesi: [`PROJE_HAFIZASI.md`](PROJE_HAFIZASI.md#goodrec-ve-spond).

### Q-063 — Güncel Android açılış, giriş ve çıkış kontrolü

- **Aşama:** Aşama 2 / VP-001, VP-003 Çıkış.
- **Kayıt:** Kullanıcı 28 Aralık 2026’da fiziksel Android cihazda giriş sayfasının, açılış ekranının ve çıkış işleminin doğru çalıştığını doğruladı.
- **Durum:** Bildirilen akış geçti. Ağ kapalıyken çıkış, hatalı parola metni ve erişilebilirlik için ayrı cihaz sonucu bildirilmedi; bu kayıt Aşama 5 pilot kontrolü değildir.

---

## Aşama 4 öncesi turu — 29 Aralık 2026

Kullanıcı aşamayı **Aşama 4** olarak belirtti ve aşağıdaki soruları anket biçiminde yanıtladı.

### Q-064 — Aşama 3 açık doğrulaması (VP-007) ve VP-003 sırası

- **Aşama:** Aşama 3 / Aşama 4 geçişi
- **Soru:** Aşama 3 açık doğrulaması (VP-007) ve VP-003 oturum kalıcılığı sırası nasıl olsun?
- **Geçerli yanıt:** Önce VP-007 bağımsız doğrulaması kapatılır, sonra VP-005 ile Aşama 4’e geçilir; VP-003 oturum kalıcılığı ayrı sıraya bırakılır.
- **Durum:** Geçerli

### Q-065 — Yaklaşan maçlar ana ekranı eylemleri ve yenileme

- **Aşama:** Aşama 4 / VP-005
- **Soru:** Yaklaşan maçlar ana ekranında `Maç yayımla` ve `Çıkış` nasıl yerleşsin, liste nasıl yenilensin?
- **Geçerli yanıt:** Üst çubukta `Çıkış`, altta/sağ altta `Maç yayımla`; aşağı çekerek yenileme (pull-to-refresh) + detay/yayımlama ekranından dönünce otomatik yenileme.
- **Durum:** Geçerli

### Q-066 — Asil dolu, yedek açıkken kart metni

- **Aşama:** Aşama 4 / VP-005, VP-010
- **Soru:** Asil yerler dolup yedek yerleri açıkken (kayıtsız oyuncu için) maç kartında hangi yer durumu metni görünsün?
- **Geçerli yanıt:** `Asil dolu · N yedek yer açık` (örn. `Asil dolu · 2 yedek yer açık`).
- **Durum:** Geçerli

### Q-067 — Açık asil yer teklifi süre gösterimi

- **Aşama:** Aşama 4 / VP-011
- **Soru:** Açık asil yer teklifi (`Asil yer teklifi`) olan oyuncuya teklif süresi nasıl gösterilsin?
- **Geçerli yanıt:** Canlı kalan dakika sayacı (örn. `Kalan süre: 12 dk`).
- **Durum:** Geçerli

### Q-068 — Aktif teklif süresince yedek kontenjanı

- **Aşama:** Aşama 4 / VP-010, VP-011
- **Soru:** Bir yedek oyuncu asil yer teklifi aldığında (`offer`), boşalan yedek slotu hemen yeni bir oyuncunun `Yedek yazıl` yapmasına açılsın mı?
- **Geçerli yanıt:** Evet; 2 kişilik yedek limiti yalnızca bekleyen `reserve` kayıtlarını sayar (`offer` durumundaki oyuncu asil yeri tuttuğu için boşalan yedek slotu hemen yeni yedek kaydına açılır).
- **Durum:** Geçerli

### Q-069 — Son ayrılma saati geçince kayıtlı oyuncuda `Ayrıl` düğmesi

- **Aşama:** Aşama 4 / VP-009, VP-010
- **Soru:** Son ayrılma saati geçtikten sonra (maç başlamadan) zaten kayıtlı oyuncuda `Ayrıl` düğmesi nasıl görünsün?
- **Geçerli yanıt:** `Ayrıl` düğmesi pasif (`disabled`) gösterilir ve `Son ayrılma saati geçti` metni yazılır.
- **Durum:** Geçerli

### Q-070 — Son ayrılma saati geçtikten sonra yeni katılımda ek uyarı

- **Aşama:** Aşama 4 / VP-009, VP-010
- **Soru:** Son ayrılma saati geçtikten sonra kayıtsız bir oyuncu boş yere katılırken ek uyarı gösterilsin mi?
- **Geçerli yanıt:** Hayır; detaydaki `Son ayrılma` bilgi bloğu yeterli, ek uyarı gösterilmez.
- **Durum:** Geçerli

### Q-071 — Teklif kabulünde kesinleşme saati (`confirmedAt`)

- **Aşama:** Aşama 4 / VP-008, VP-011
- **Soru:** Yedek oyuncu teklifi kabul edip asile geçince maç sahibinin `Asil` listesinde görünen kesinleşme saati (`confirmedAt`) ne olsun?
- **Geçerli yanıt:** Teklifi kabul ettiği an (asil yerin kesinleşme saati) yazılır.
- **Durum:** Geçerli

### Q-072 — Görünen adı olmayan hesabın doğrudan API ile katılımı

- **Aşama:** Aşama 4 / VP-008, VP-009
- **Soru:** Görünen adı henüz kaydedilmemiş bir hesap doğrudan API ile katılmaya veya yedek yazılmaya çalışırsa sunucu ne yapsın?
- **Geçerli yanıt:** Sunucu reddeder (`409` ve `display_name_required`); sahip listesinde boş ad oluşmaz.
- **Durum:** Geçerli

### Q-073 — Soru sorma biçimi

- **Aşama:** Tüm aşamalar / çalışma kuralı
- **Soru:** Ajan kullanıcıya soruları hangi biçimde sormalı?
- **Geçerli yanıt:** Kullanıcıya sorulan tüm sorular anket (`ask_question`) biçiminde, olası yanıtlar seçenek olarak sunularak sorulur (önerilen seçenek ilk sırada).
- **Durum:** Geçerli

### Q-075 — Android karşılama listesi hatası ve yerel tarayıcı kontrolü

- **Aşama:** Aşama 4 / VP-005
- **Kayıt:** Kullanıcı 29 Aralık 2026’da fiziksel Android Expo Go’da girişin sorunsuz olduğunu, karşılama ekranında `Maçlar yüklenemedi. Yeniden deneyin.` gördüğünü bildirdi ve iki maç oluşturduğunu söyledi. Geliştirme veritabanında üç maç kayıtlı: `Oruç Reis` (28 Aralık), `Bizim salon` ve `Tarihi Salon` (29 Aralık). Hepsi `oyuncu1@vplan.local` hesabına ait, iptal edilmemiş, başlangıçları 30–31 Aralık 2026. Ajan yerel tarayıcıda listeyi denedi.
- **Durum:** Android liste sonucu başarısız olarak kaydedildi. Tarayıcı kontrolü CORS düzeltmesinden sonra geçti. Kullanıcının Android’de listeyi yeniden denemesi açık.

### Q-077 — Son ayrılma saati tam anında ayrılma

- **Aşama:** Aşama 4 / VP-009
- **Soru:** Sunucu veya cihaz saati son ayrılma saatine tam eşit olduğunda, kayıtlı asil oyuncu hâlâ ayrılabilir mi?
- **Geçerli yanıt:** Evet. Tam o anda ayrılma açık kalır; yalnızca saat geçince kapanır.
- **Yanıt geçmişi:** 29 Aralık 2026, anket yanıtı `open-at-instant`.
- **Durum:** Geçerli

### Q-078 — İptal edilmiş maçtan ayrılma

- **Aşama:** Aşama 4 / VP-009
- **Soru:** Kayıtlı oyuncu iptal edilmiş bir maçı açarsa ayrılıp kaydını silebilir mi?
- **Geçerli yanıt:** Hayır. Ayrılma reddedilir; kayıtlar sahibine görünür kalır; `Ayrıl` gösterilmez.
- **Yanıt geçmişi:** 29 Aralık 2026, anket yanıtı `no-leave-cancelled`.
- **Durum:** Geçerli

### Q-079 — Kaydı olmayan hesabın ayrılma isteği

- **Aşama:** Aşama 4 / VP-009
- **Soru:** Hesabın o maçta kaydı yokken ayrılma istenirse ne olsun? Bu, başarılı ayrılmadan sonra yanıtı kaybolan tekrar isteğini de kapsar.
- **Geçerli yanıt:** Zaten ayrılmış sayılır. Kayıt oluşturulmaz veya geri getirilmez; oyuncu kayıtsız kalır.
- **Yanıt geçmişi:** 29 Aralık 2026, anket yanıtı `already-left`.
- **Durum:** Geçerli

### Q-076 — Yeni oturum aşama teyidi (29 Aralık 2026 akşam)

- **Aşama:** Aşama 4 / VP-009
- **Soru:** Bu oturumda hangi aşamada devam edelim?
- **Geçerli yanıt:** Aşama 4 — VP-009 ile devam (kayıtlı sıradaki iş). Kullanıcı önce `Aşama 5` yazmıştı; anket yanıtı Aşama 4 oldu. Aşama 5, VP-009–VP-011 kanıtı olmadan başlatılmaz.
- **Yanıt geçmişi:** 29 Aralık 2026, kullanıcı mesajı “proceed to Aşama 5”; aynı oturumda anket yanıtı `stage-4`.
- **Durum:** Geçerli

### Q-074 — `master-js` saf JavaScript dönüşümü

- **Aşama:** Aşama 4 (kapsam dışı teknik geçiş)
- **Soru:** `master` dalından açılan `master-js` dalında TypeScript → JavaScript dönüşümü nasıl yapılsın?
- **Geçerli yanıt:** JSX içeren dosyalar `.jsx`, diğerleri `.js` olsun; tüm TypeScript tipleri/arayüzleri temizlenerek saf JavaScript’e dönüştürülsün (JSDoc yok). `typescript`, `tsx`, `@types/*`, `tsconfig.json` ve `typedRoutes` kaldırılsın, `jsconfig.json` eklensin, sunucu ve veritabanı betikleri doğrudan `node` ile çalıştırılsın. `.tdd-rerun-backup/` bu dalda silinsin ve proje/teslim belgeleri JavaScript kurulumuna göre güncellensin.
- **Durum:** Geçerli (`master-js` dalı için)

---

## Hâlâ açık sorular

Bunlar yanıtlanmadı. Ajan bunları uydurmaz; ilgili iş gelince sahibine sorar.

| Kimlik     | Soru                                                                | Sahip                       | Neyi bekletir                                             |
| ---------- | ------------------------------------------------------------------- | --------------------------- | --------------------------------------------------------- |
| Q-OPEN-001 | Gerçek pilot grubu ve organizatör kim?                              | Product Manager + kullanıcı | Gerçek pilot ve dış erişim. Yerel geliştirmeyi bekletmez. |
| Q-OPEN-002 | Grup bulununca dış erişim yöntemi ne olacak?                        | Product Manager + kullanıcı | Aşama 5 gerçek pilot.                                     |
| Q-OPEN-007 | Kart sağlayıcısı, tahsilatın kimin adına yapılacağı, iade kuralları | Product Manager + kullanıcı | Ödeme teslimi. İlk iki teslimi bekletmez.                 |

---

## Ek — Rol becerisi soruları

Bunlar ürün kuralı değildir. Ajan kurulumu sırasında yanıtlandı; ürün davranışını değiştirmez.

- Rol sırası: Product Manager → Product Owner → Project Manager.
- Product Manager: yalnızca pilot ve MVP; önemli kararı kullanıcıya onaylatır; her yeni özellik talebinde kısa değerlendirme; eksik kanıtta tek tur soru; ayrı PRD yok, kaynak `PROJE_HAFIZASI.md`. Taslak kabul edildi.
- Product Owner: açık çağrı veya onaylı kapsamın backlog/spec’e dönüşmesi; `BACKLOG.md` + `specs/`; en küçük uçtan uca akış; eksik kural yalnızca ilgili işi bekletir; TDD öncesi tek davranışlı spec. Taslak kabul edildi.
- Project Manager: teslim işlerinde devreye girer; `TESLIM_PLANI.md`; kapasite yoksa tarihsiz kilometre taşı; onaylı kapsamda hazır işi yeniden sıralayabilir; ilk hazır olma = geçen test + eldeki tek fiziksel cihaz. Cihaz sonucunun plana yazılması netleştirildi ve yeniden denendi.

Yeni ürün veya ortam yanıtı gelince bu dosyaya yeni kimlikle ekle; değişen yanıtı geçmişte bırak.
