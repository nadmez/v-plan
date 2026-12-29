# v-plan backlog

Kaynak kararlar: [`PROJE_HAFIZASI.md`](PROJE_HAFIZASI.md). Yanıtlanmış sorular ve değişen yanıtlar: [`SORU_CEVAP_HAFIZASI.md`](SORU_CEVAP_HAFIZASI.md). Bu dosya onaylı ürün kararlarını kopyalamaz; işleri kimlik, değer, teslim, öncelik, durum ve bağımlılık ile sıralar.

Durumlar: **Hazır** = gözlenebilir davranış kararlı, `spec-writer`’a verilebilir. **Taslak** = kapsam içi ama henüz tek davranışa indirilmemiş veya sonraki teslim. **Bloke** = sonucu değiştiren ürün kuralı eksik.

Oturum, test çalıştırıcı ve yerel sunucu için [Aşama 2 çıkış kanıtı](TESLIM_PLANI.md#aşama-2--çalışan-yerel-temel) tamamlandı. Hazır ürün maddeleri kendi bağımlılıklarına göre TDD’ye alınabilir.

İlk teslim: ücretsiz voleybol, Türkçe arayüz, önceden eklenmiş deneme hesapları, `12 asil + 2 yedek`. Tarih taahhüdü yok.

## Sıra

İlk uçtan uca akış: deneme hesabıyla giriş → ilk girişte görünen ad → maç yayımlama → liste/detay → asil katılım/ayrılma. Güncelleme, iptal, katılımcı listesi, yedek ve teklif aynı teslimin devamıdır.

Önerilen ilk spec: `specs/phase-1/sign-in.md`. Görünen ad ayrı sonraki maddedir.

---

## İlk teslim — giriş ve hesap

### VP-001 — Deneme hesabıyla giriş

- **Kullanıcı / amaç:** Önceden eklenmiş deneme hesabı olan kişi, e-posta ve parola ile giriş yaparak uygulamaya girmek ister. Değer: ilk pilot denemesi kayıt olmadan başlar; yanlış hesap korunan ekranlara geçemez.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P0
- **Durum:** Hazır
- **Bağımlılık:** Ürün kuralı yok. TDD için Aşama 2: sentetik deneme hesapları, e-posta/parola oturumu, yerel sunucu ve `pnpm test` kanıtı.
- **Spec:** [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md). Aşama 2 sunucu oturumu: [`specs/phase-2/session-sign-in.md`](specs/phase-2/session-sign-in.md). Aşama 2 PostgreSQL eşzamanlı bağlantı: [`specs/phase-2/postgres-concurrency.md`](specs/phase-2/postgres-concurrency.md). Aşama 2 Expo Go girişi: [`specs/phase-2/expo-go-sign-in.md`](specs/phase-2/expo-go-sign-in.md)
- **Gözlenebilir davranış:** Geçerli deneme hesabı e-posta ve parola ile giriş yapar. Yanlış e-posta veya parola genel hata gösterir; yeniden denenebilir; kilit yoktur. Uygulama içi kayıt bu maddede yoktur. Görünen ad VP-002’dedir.
- **Doğrulama:** Giriş davranışı Vitest’te, giriş ekranının temel görünümü [Expo mobil testinde](specs/phase-2/native-test.md) geçti. Fiziksel Android’de açılış ve giriş kullanıcı tarafından doğrulandı (Q-063).

### VP-002 — İlk girişte görünen ad

- **Kullanıcı / amaç:** İlk kez giriş yapan kişi, maçlarda görünecek adı vermek ister. Değer: katılımcı listesi ve yer durumu e-posta yerine görünen adla okunur.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P0
- **Durum:** Hazır
- **Bağımlılık:** VP-001. TDD için Aşama 2 oturum kanıtı.
- **Spec:** [`specs/phase-1/display-name.md`](specs/phase-1/display-name.md)
- **Doğrulama:** Uygulandı; `tests/display-name-api.test.ts` ve `tests/display-name-screen.test.ts` geçti.
- **Gözlenebilir davranış:** İlk girişte görünen ad zorunludur; başı ve sonu kırpılır; yalnızca boşluk kabul edilmez; yinelenen adlara izin verilir. İlk teslimde ad bir daha sorulmaz. Kurallar: `PROJE_HAFIZASI.md`.

### VP-003 — Oturumun sürmesi, çıkış ve korunan ekranlar

- **Kullanıcı / amaç:** Giriş yapan kişi uygulamayı kapatıp açınca oturumunun sürmesini, çıkış yapınca korunan ekranların yeniden giriş istemesini ister. Değer: her açılışta yeniden parola yazılmaz; çıkış sonrası maç listesi görünmez.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P0
- **Durum:** Hazır
- **Bağımlılık:** VP-001. Liste/detay koruması VP-005 ile birlikte doğrulanır. TDD için Aşama 2 oturum kanıtı.
- **Spec:** [`specs/phase-1/sign-out.md`](specs/phase-1/sign-out.md). Oturumun sürmesi ve korunan ekranlar için önerilen yollar hâlâ `specs/phase-1/session-persist.md` ve `specs/phase-1/auth-gate.md`.
- **Gözlenebilir davranış:** Giriş yapmamış kullanıcı giriş ekranını görür. Maç listesi ve detayı giriş ister. Oturum, çıkış yapılana kadar uygulama yeniden açılınca da sürer. Çıkış vardır; çıkıştan sonra korunan ekranlar yeniden giriş ister.
- **Doğrulama:** Çıkış Vitest’te geçti ve normal çıkış fiziksel Android’de kullanıcı tarafından doğrulandı (Q-063). Bu kanıt, yeniden açılışta oturumun sürmesini veya henüz yapılmamış maç ekranlarının korunmasını kapsamaz.

---

## İlk teslim — maç yayımlama, liste ve detay

### VP-004 — Maç yayımlama

- **Kullanıcı / amaç:** Giriş yapan her hesap, ayrı organizatör onayı olmadan ücretsiz voleybol maçı yayımlamak ister. Değer: pilot hipotezinin ilk yarısı; grup mesajıyla “maç açıldı mı?” teyidi gerekmez.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P0
- **Durum:** Hazır
- **Bağımlılık:** VP-001, VP-002. Paylaşılan maç veri sözleşmesi bu işle birlikte netleşir. TDD için Aşama 2 oturum ve sunucu kanıtı.
- **Spec:** [`specs/phase-1/publish-match.md`](specs/phase-1/publish-match.md), [`specs/phase-1/publish-match-form.md`](specs/phase-1/publish-match-form.md)
- **Doğrulama:** Uygulandı; sunucu, form ve detay testleri geçti. Fiziksel cihaz kontrolü yapılmadı.
- **Gözlenebilir davranış:** Tarih, saat, salon ve son ayrılma saati tek formda zorunludur. Kapasite `12+2` olarak gösterilir ve değiştirilemez. Başarılı yayımlama yeni maç detayını açar. Aynı yayımlama isteğinin tekrarı ikinci maç oluşturmaz. Yayımlama otomatik yer ayırmaz. Ayrıntılı kurallar: `PROJE_HAFIZASI.md`. Eski organizatör yetkisi sorusu kapanmıştır.
- **Aşama 3 tasarım notu:** Dört alan ve `Maçı yayımla` tek ekranda kalır; araya grup, rol veya davet adımı girmez. [Tasarım yönü](PROJE_HAFIZASI.md#goodrec-ve-spond).

### VP-005 — Yaklaşan maç listesi ve maç detayı

- **Kullanıcı / amaç:** Giriş yapan oyuncu, yaklaşan maçları görüp bir maçın detayını açmak ister. Değer: yer durumunu mesajla sormadan hangi maçın uygun olduğunu anlar.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P0
- **Durum:** Hazır
- **Bağımlılık:** VP-001, VP-003, VP-004 (yayımlanmış maç verisi). TDD için Aşama 2 kanıtı.
- **Spec:** [`specs/phase-1/upcoming-match-list.md`](specs/phase-1/upcoming-match-list.md), [`specs/phase-1/match-detail.md`](specs/phase-1/match-detail.md)
- **Doğrulama:** Uygulandı; 29 Aralık 2026’da iki alt spec de bağımsız doğrulayıcıdan **PASS** aldı (`pnpm test` 22/22 dosya, 393/393; `pnpm test:native` 1/1; `pnpm exec tsc --noEmit` temiz; SHA-256 test bütünlüğü doğrulandı). Aynı gün kullanıcı Android’de girişi doğruladı, listede `Maçlar yüklenemedi` gördü. Veritabanındaki üç maç kayıtlı. Yerel tarayıcıda CORS sonrası liste ve detay geçti (`pnpm test` 398/398). Android liste yeniden denemesi açık.
- **Gözlenebilir davranış:** Liste yayımlanmış, henüz başlamamış ve iptal edilmemiş maçları en yakın başlangıç önce gösterir. Kartta tarih, saat, salon ve yer durumu görünür. Kart tam ekran detayı açar. İptal edilmiş maç listede yoktur; doğrudan açılırsa iptal durumu gösterilir. Yükleme, boş liste ve bağlantı hatası ayrı durumlardır. Arayüz kararları: `PROJE_HAFIZASI.md`.
- **Aşama 4 tasarım notu:** GoodRec referansıyla kartları tarihe göre grupla; salonu, saati ve yazılı yer durumunu kolay taranır yap. Detayda tarih, saat, salon ve son ayrılma saatini ayrı bilgi bloklarında göster. [Tasarım yönü](PROJE_HAFIZASI.md#goodrec-ve-spond).

---

## İlk teslim — güncelleme, iptal ve katılımcı listesi

### VP-006 — Maç güncelleme

- **Kullanıcı / amaç:** Maç sahibi, katılımcı varken de tarih, saat, salon ve son ayrılma saatini düzenlemek ister. Değer: salon veya saat değişince mevcut kayıtlar korunur; oyuncu yerini kaybetmez.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P1
- **Durum:** Hazır
- **Bağımlılık:** VP-004. Katılımcı varken kayıtların korunması VP-009 ile birlikte uçtan uca doğrulanır. TDD için Aşama 2 kanıtı.
- **Spec:** [`specs/phase-1/update-match.md`](specs/phase-1/update-match.md)
- **Doğrulama:** Uygulandı; bağımsız doğrulayıcı geçti. Fiziksel cihaz kontrolü yapılmadı.
- **Gözlenebilir davranış:** Yalnızca sahibi düzenleyebilir. Tarih, saat veya salon değişince mevcut kayıtlar korunur; değişiklik uygulamada gösterilir. Başlangıç değişince son ayrılma saati aynı miktarda kayar. Açık teklif süresi korunur; yeni başlangıç daha erkense teklif yeni başlangıca kısaltılır. Kaydırılan son ayrılma saati yeni başlangıçtan önce kalmazsa güncelleme reddedilir. Maç başladıktan sonra sahibi düzenleyemez. Kurallar: `PROJE_HAFIZASI.md`. Eski “katılımcı varken düzenleme” sorusu kapanmıştır.

### VP-007 — Maç iptali

- **Kullanıcı / amaç:** Maç sahibi, ayrı onayla maçı iptal etmek ister. Değer: iptal edilen maça yeni katılım durur; mevcut kayıtlar sahibine görünür kalır.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P1
- **Durum:** Hazır
- **Bağımlılık:** VP-004. İptal sonrası katılım reddi VP-005 ve VP-009 ile doğrulanır. TDD için Aşama 2 kanıtı.
- **Spec:** [`specs/phase-1/cancel-match.md`](specs/phase-1/cancel-match.md)
- **Doğrulama:** Uygulandı; 29 Aralık 2026’da bağımsız doğrulayıcı geçti (`pnpm test` 18 dosya / 333/333, `tests/cancel-match-api.test.ts` 15/15, `tests/cancel-match-screen.test.ts` 15/15, `pnpm test:native` 1/1, `pnpm exec tsc --noEmit` temiz, test bütünlüğü doğrulandı). Fiziksel cihaz kontrolü açık.
- **Gözlenebilir davranış:** Yalnızca sahibi iptal edebilir. İptal ayrı onay ister; onayı kapatmak bir şey yapmaz; iptal geri alınamaz. Maç başladıktan sonra sahibi iptal edemez. İptal edilmiş maçta yeni katılım ve teklif kabulü reddedilir. İlk pilotta duyuru, varsa mevcut grup kanalından organizatörün işidir.

### VP-008 — Sahibinin katılımcı listesi

- **Kullanıcı / amaç:** Maç sahibi, kimlerin asil, yedek veya bekleyen teklifte olduğunu görmek ister. Değer: doluluk için ayrı mesaj turu gerekmez.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P1
- **Durum:** Hazır
- **Bağımlılık:** VP-004. Asil, yedek ve teklif grupları VP-009, VP-010 ve VP-011 kayıtları oluşunca dolar. TDD için Aşama 2 kanıtı.
- **Spec:** [`specs/phase-1/owner-participant-list.md`](specs/phase-1/owner-participant-list.md)
- **Doğrulama:** Uygulandı; bağımsız doğrulayıcı geçti. Fiziksel cihaz kontrolü yapılmadı.
- **Gözlenebilir davranış:** Liste yalnızca maç sahibine görünür. Görünen ad ve kaydın kesinleştiği saat gösterilir. Asil, yedek ve bekleyen teklif ayrı gruplanır. E-posta veya telefon paylaşılmaz. İptal edilmiş maçta mevcut asil, yedek ve teklif kayıtları sahibine görünür kalır.

**Aşama 3 tasarım notu (VP-006–VP-008):** Güncellenmiş bilgiyi veya iptal durumunu maç detayında metinle göster; maç sahibinin listesinde katılımcı grupları yazıyla ayrışsın. [Tasarım yönü](PROJE_HAFIZASI.md#goodrec-ve-spond).

---

## İlk teslim — asil katılım, yedek ve teklif

### VP-009 — Asil yere katılma ve ayrılma

- **Kullanıcı / amaç:** Uygun oyuncu boş asil yere katılmak ve gerekirse onayla ayrılmak ister. Maç sahibi de aynı `Katıl` / `Ayrıl` kuralını kullanır. Değer: yerin kesinleştiği uygulama içinde görünür.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P0
- **Durum:** Hazır
- **Bağımlılık:** VP-003, VP-004, VP-005. TDD ve eşzamanlılık kanıtı için Aşama 2 test PostgreSQL’i gerekir; bu ürün kuralı blokesi değildir.
- **Spec:** [`specs/phase-1/join-main-spot.md`](specs/phase-1/join-main-spot.md), [`specs/phase-1/leave-match.md`](specs/phase-1/leave-match.md), [`specs/phase-1/last-main-spot-race.md`](specs/phase-1/last-main-spot-race.md)
- **Doğrulama:** Asil katılım, ayrılma ve son asil yer yarışı 29 Aralık 2026’da bağımsız doğrulayıcıdan **PASS** aldı (`pnpm test` 29 dosya / 499/499, iki çalıştırma; `pnpm test:native` 2/2). Fiziksel cihaz kontrolü açık.
- **Gözlenebilir davranış:** Asil yer varken `Katıl` sunulur; `Yedek yazıl` sunulmaz. Kayıt sunucuda kesinleşir. Aynı hesap aynı maçta en fazla bir aktif durumda olur; ağ tekrarı ikinci kayıt açmaz. Son boş asil yere iki geçerli talep yarışınca yalnızca biri o yeri alır; kaybeden izinsiz yedeğe yazılmaz. `Ayrıl` ayrı onay ister. Son ayrılma saati, başlamış maç, yeniden katılma ve kapasite kuralları: `PROJE_HAFIZASI.md`.

### VP-010 — Yedek yazılma ve yedekten ayrılma

- **Kullanıcı / amaç:** Asil yer kalmayan oyuncu, yedek yeri varsa yedek yazılmak veya yedekten ayrılmak ister. Değer: dolu maçta sıranın uygulama içinde görünmesi.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P1
- **Durum:** Hazır
- **Bağımlılık:** VP-009. TDD için Aşama 2 kanıtı. Asil katılımı bekletmez; yedek uçları asil akışından sonra gelir.
- **Spec:** henüz yok; önerilen yol `specs/phase-1/join-waitlist.md`
- **Gözlenebilir davranış:** Asil yer yoksa ve yedek yeri varsa ayrı `Yedek yazıl` sunulur. Asil yer boşken gelen yedek talebini sunucu reddeder. Asil ve yedek birlikte doluysa `Dolu` gösterilir; `Katıl` ve `Yedek yazıl` gizlenir. Son boş yedek yer yarışında yalnızca biri o yeri alır. Yedekteki oyuncu ayrılma sınırından sonra ayrılamaz. Eski yedek uç soruları kapanmıştır; kurallar: `PROJE_HAFIZASI.md`.

### VP-011 — Yedek teklifini kabul, ret ve süre dolumu

- **Kullanıcı / amaç:** Asil yer açılınca sıradaki uygun yedek, teklifi kabul veya ret etmek ister; süre dolunca yerin sonraki kişiye veya genel katılıma geçmesini bekler. Değer: boşalan asil yer mesajla pazarlık edilmeden kapanır.
- **Hedef teslim:** İlk teslim
- **Öncelik:** P1
- **Durum:** Hazır
- **Bağımlılık:** VP-009, VP-010. Teklif süresi sunucu saatini kullanır. TDD için Aşama 2 kanıtı.
- **Spec:** henüz yok; önerilen yollar `specs/phase-1/offer-accept.md`, `specs/phase-1/offer-decline.md`, `specs/phase-1/offer-timeout.md`
- **Gözlenebilir davranış:** Bir asil yer açıldığında kaydı önce kesinleşmiş uygun yedeğe teklif edilir. Aynı anda iki asil yer açılırsa ilk iki uygun yedeğe aynı anda teklif edilir; her oyuncu yalnızca kendi teklifini görür. Yer, sunucu saatine göre 15 dakika veya maç başlangıcına kadar tutulur. Eylemler `Kabul et` ve `Reddet`. Kabulde oyuncu asile geçer. Ret veya süre dolumunda oyuncu yedekten çıkarılır. Uygun yedek yoksa yer hemen genel katılıma açılır. Teklif kartta ve detayda yalnızca ilgili kişiye görünür. İlk teslimde teklif için push veya e-posta yoktur. İptal edilmiş veya başlamış maçta teklif kabulü yeni kayıt doğurmaz. Kurallar: `PROJE_HAFIZASI.md`.

**Aşama 4 tasarım notu (VP-009–VP-011):** Yer kesinleştikten sonra oyuncu durumunu kartta ve detayda okuyabilsin. Uygun ana eylem (katılma, yedek yazılma veya teklifi yanıtlama) detayın altına yakın olsun. Spond’un kişisel teklif yaklaşımı referans; mevcut v-plan sıra, süre ve görünürlük kuralları değişmez. [Tasarım yönü](PROJE_HAFIZASI.md#goodrec-ve-spond).

---

## Sonraki teslimler — ilk teslim Hazır işi değildir

Bu maddeler onaylı sonraki teslimlerdir. İlk teslim Ready çalışmasına alınmaz.

### VP-012 — Organizatörü takip etme

- **Kullanıcı / amaç:** Oyuncu bir organizatörü takip ederek yeni maçlarından haberdar olmak ister.
- **Hedef teslim:** İkinci teslim (takip ve bildirim). İlk teslim dışı.
- **Öncelik:** P2
- **Durum:** Taslak
- **Bağımlılık:** İlk teslim çekirdek akışı. Bildirim izni, oyuncu ilk kez bir organizatörü takip ettiğinde istenir.
- **Spec:** yok

### VP-013 — Gerçek push bildirimi

- **Kullanıcı / amaç:** Bildirim izni vermiş takipçi, yeni maç yayımlandığında cihazda push almak ve bildirimin aynı maç detayını açmasını ister. Bildirim kendi başına yer ayırmaz.
- **Hedef teslim:** İkinci teslim. İlk teslim dışı. Expo Go uzaktan push doğrulaması için yeterli değildir; development build gerekir.
- **Öncelik:** P2
- **Durum:** Taslak
- **Bağımlılık:** VP-012. Gerçek push kabul kriterleri development build ve fiziksel cihaz kanıtı netleşmeden Hazır sayılmaz.
- **Spec:** yok

### VP-014 — Kartla ücretli katılım

- **Kullanıcı / amaç:** İleride ücretli fiziksel maça kredi kartıyla katılmak.
- **Hedef teslim:** Daha sonra. İlk iki teslimin kapsamı dışındadır. Pilot ücretsizdir.
- **Öncelik:** P2
- **Durum:** Taslak
- **Bağımlılık:** Sağlayıcı, tahsilatın kimin adına yapılacağı ve iade kuralları seçilmedi. Bu seçimler Product Manager ve kullanıcıya aittir; ilk teslimi bloke etmez.
- **Spec:** yok

---

## Onaylı kapsam dışı (ilk teslim)

Ayrıntı: `PROJE_HAFIZASI.md`.

- Uygulama içi kayıt; ayrı organizatör rolü, davet veya onay
- Takip, gerçek push, kart ödemesi
- Sınırsız bekleme listesi, sohbet, takım dengeleme, çoklu spor
- Alt sekmeler, fotoğraflar, ayrıntılı filtreler
- İngilizce veya ikinci dil arayüz
- İlk teslimde görünen adı yeniden sorma veya düzenleme
- Teklif için push veya e-posta
- Kapasiteyi `12+2` dışında değiştirme
- iPhone’un ilk Android denemesini bekletmesi (iPhone doğrulaması kapsamda kalır; ayrı fiziksel kanıt ister)

## Kalan blokeler ve sahipler

Ürün kuralı blokesi olan ilk teslim maddesi yoktur. Organizatör yetkisi ve yedek uçları `PROJE_HAFIZASI.md` içinde yanıtlanmıştır.

| Konu                                                                                                           | Sahip                       | İlk teslim / Aşama 1 etkisi                                                            |
| -------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------- |
| Gerçek pilot grubu henüz yok; grup bulununca dış erişim seçilecek                                              | Product Manager + kullanıcı | Aşama 1’i ve yerel backlog/spec işini bloke etmez                                      |
| Aşama 2 ortamı yanıtlandı: aynı yerel ağ evet; yerel PostgreSQL izni var; manuel kontrolleri kullanıcı yapacak | Kullanıcı                   | Aşama 1’i bloke etmez. Cihaz kanıtı henüz yok                                          |
| Teknik temel seçildi: Expo SDK 58, Hono, Better Auth, Embedded Postgres, Vitest. Cihaz oturumu henüz yok       | Uygulayan model + kullanıcı | Ürün maddesini Hazır olmaktan çıkarmaz. VP-001 TDD, Aşama 2 cihaz kanıtını bekler      |
| iPhone henüz yok                                                                                               | Project Manager             | Android ilk denemesini bloke etmez; iki platform tamamlanması iki fiziksel kanıt ister |
| Harcama                                                                                                        | Kullanıcı onayı             | Önceden onay yoksa harcama yapılmaz; Aşama 1’i bloke etmez                             |

## Spec-writer’a ilk devir

1. Madde: **VP-001**
2. Spec yolu: `specs/phase-1/sign-in.md`
3. Tek davranış: önceden eklenmiş deneme hesabı e-posta ve parola ile giriş yapar.
4. Bu spec’e görünen ad, çıkış, maç yayımlama veya liste alınmaz.
5. Spec yazıldıktan sonra TDD, Aşama 2 oturum ve test kanıtı oluşana kadar bekler.
