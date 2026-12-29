# v-plan — Proje hafızası

Son güncelleme: 28 Aralık 2026

Durum: Aşama 2 tamamlandı · Aşama 3 özellikleri uygulandı, VP-007 bağımsız doğrulaması açık · Vitest 333/333, mobil test 1/1 geçti · Aşama 3 cihaz kontrolü yapılmadı · Sırada Aşama 4 · Gerçek pilot topluluğu henüz yok
Soru-cevap kaydı: [`SORU_CEVAP_HAFIZASI.md`](SORU_CEVAP_HAFIZASI.md) — daha önce yanıtlanan ürün, teslim ve ortam soruları. Değişen yanıtlar orada geçmiş olarak durur. Ajan aynı soruyu yeniden sormadan önce bu dosyaya bakar.

## Yeni oturum

Bu kural her aşama ve her yeni oturum içindir. Bir aşama birden fazla oturum sürebilir. Ayrıntılı akış aşağıdaki **Uygulamayı devralacak model için** bölümündedir.

1. Sırayla oku: bu dosya, [`SORU_CEVAP_HAFIZASI.md`](SORU_CEVAP_HAFIZASI.md), [`BACKLOG.md`](BACKLOG.md), [`TESLIM_PLANI.md`](TESLIM_PLANI.md), ilgili `specs/` dosyası, sonra işe uygun rol becerisi.
2. Dosyalardaki kayıtlı durumu özetle. Sonra kullanıcıya **hangi aşamada olduğumuzu** sor. Kullanıcı aşamayı söylemeden uygulama, spec veya TDD başlatma.
3. Kullanıcının söylediği aşamaya göre devam et. Planı yeniden üretme. Kayıtlı durum ile kullanıcının söylediği aşama farklıysa kullanıcı yanıtını esas al ve farkı `TESLIM_PLANI.md` içine yaz.
4. Daha önce yanıtlanmış ürün, teslim veya ortam sorusunu yeniden sorma. Geçerli yanıt `SORU_CEVAP_HAFIZASI.md` içindedir. Değişen yanıtta yenisini uygula, eskisini geçmişte bırak. Aşama sorusu bu yasağın dışındadır; her yeni oturumda sorulur.
5. Ürün kuralı değişecekse Product Manager ve kullanıcıya götür. Açık soru yalnızca ona bağlı işi bekletsin.
6. O aşamada kaydet:
   - Yeni veya değişen yanıt → `SORU_CEVAP_HAFIZASI.md` ve bu dosya
   - Backlog durumu ve spec bağlantısı → `BACKLOG.md`
   - Tamamlanan iş, risk, test ve cihaz kanıtı → `TESLIM_PLANI.md`
   - Spec → `specs/`
   - Teknik seçim (sunucu, kimlik kütüphanesi, Expo SDK, test yolu) → bu dosyadaki açık sorular / karar günlüğü
7. TDD, commit yasağı, harcama onayı ve manuel cihaz kontrolü aşağıdaki devir maddelerindedir. Kanıt yoksa işi tamamlandı sayma.
8. Manuel denemeden önce proje kökünde sırayla `pnpm db:start` ve `pnpm server` süreçlerini çalışır durumda tut. Ayrıntı: [`AGENTS.md`](AGENTS.md#manual-testing) → **Manual testing**.
9. Otomatik Vitest testlerinden (`pnpm test`) önce `pnpm db:start` sürecini çalışır durumda tut. Ayrıntı: [`AGENTS.md`](AGENTS.md#automated-testing) → **Automated testing**.

## Ürün çerçevesi

**v-plan**, “voleybol” ve “plan” kelimelerinden geliyor; İngilizce “we plan” ifadesini de çağrıştırıyor. Amaç, organizatörlerin maç düzenleyebildiği ve oyuncuların yer bulup katılabildiği bir mobil ürün oluşturmak.

- **Tek hesap, iki kullanım biçimi:** Giriş yapan herkes voleybol maçı yayımlayabilir ve uygun maçlara oyuncu olarak katılabilir. Organizatör olmak için ayrı rol ataması, davet veya onay gerekmez. Maçı yalnızca sahibi düzenleyebilir veya iptal edebilir; sahibi isterse kendi maçına da `Katıl` ile yer alır, yayımlama otomatik yer ayırmaz.
- **Maç görünürlüğü:** Giriş yapmamış kullanıcı giriş ekranını görür. Maç listesi ve detayı giriş ister. Giriş yapan herkes yayımlanan maçları görebilir. Maç koşulları ve kontenjan uygunsa katılabilir. Takip özelliği sonraki teslimdedir.
- **Dil ve hesaplar:** İlk teslim arayüzü yalnızca Türkçedir. Yalnızca önceden eklenmiş deneme hesaplarıyla giriş yapılır; uygulama içi kayıt yoktur. İlk girişte görünen ad istenir: zorunludur, başı ve sonu kırpılır, yalnızca boşluk olamaz, yinelenen adlara izin verilir. İlk teslimde görünen ad bir daha sorulmaz. Çıkış vardır; çıkıştan sonra korunan ekranlar yeniden giriş ister. Yanlış e-posta veya parola genel bir hata gösterir; yeniden denenebilir, kilit yoktur. Oturum, çıkış yapılana kadar uygulama yeniden açılınca da sürer.
- **Tasarım ilkesi:** Kullanım kolaylığı en yüksek öncelik. Uygulama ağırlıklı olarak telefonda, dik kullanım için tasarlanacak. Eldeki fiziksel Android telefonda Expo Go kurulu; ilk tasarım ve cihaz denemeleri Android’de başlar. iPhone daha sonra gelecek; doğrulaması kapsamda kalır.
- **Hedef bildirim akışı:** Push, ürün deneyiminin merkezinde. Organizatör maçı yayımladığında, bildirim izni vermiş takipçilerinin cihazlarına push gönderimi denenir. Bildirim maç listesindekiyle aynı detay ekranını açar; kendi başına yer ayırmaz. Oyuncu detayda `Katıl` düğmesine basar, kayıt sunucuda kesinleşir. Bildirim izni ilk açılışta değil, oyuncu ilk kez bir organizatörü takip ettiğinde, ne kazanacağı açıklanarak istenir.
- **Uzun vadeli hedef:** Ücretli fiziksel maçlara kredi kartıyla katılım. Sağlayıcı, tahsilatın kimin adına yapılacağı ve iade kuralları henüz seçilmedi.
- **Teknik gereksinimler:** React Native ve Expo ile başlanacak; temel akışlar fiziksel cihazda Expo Go ile denenebilecek. Kapasite ve katılım kayıtları sunucuda atomik biçimde güncellenecek. Voleybol öncelikli aday; futbol, plaj voleybolu ve basketbol gelecekte eklenebilir.

## MVP kapsamı

**Önce sınanacak hipotez:** Mevcut bir spor grubunda organizatör maç açabiliyor ve oyuncular, kimin yer bulduğunu mesajla teyit etmek zorunda kalmadan katılabiliyor.

1. **Çekirdek pilot — ilk teslim:** Ücretsiz, yalnızca voleybol, arayüz yalnızca Türkçe. Sabit **12 asil oyuncu + en fazla 2 yedek**. Organizatör maç yayımlar, oyuncuları görür, katılımcı varken de tarih/saat/salonu düzenleyebilir ve maçı iptal edebilir. Oyuncu yaklaşan maçları görür, asil yere katılır, yer yoksa ayrıca yedek yazılabilir veya ayrılabilir. İlk deneme yerelde, fiziksel Android cihazda Expo Go ve önceden eklenmiş deneme hesaplarıyla yapılır; uygulama içi kayıt yoktur. iPhone doğrulaması ayrı açık kalır.
2. **Takip ve bildirim — ikinci teslim:** Organizatörü takip et veya takibi bırak → yeni maç bildirimi al → maç detayını aç → varsa boş yere katıl. Gerçek push, aynı Expo projesinin development build’iyle fiziksel cihazda doğrulanır.
3. **Ücretli katılım — daha sonra:** Pilot ücretsiz; ilk iki teslimin kapsamına kart entegrasyonu dahil değil. Kart entegrasyonu gündeme gelince zaman sınırlı yer rezervasyonu, başarısız ödeme, iptal ve iade birlikte tasarlanır.

**Pilotun ana sinyali:** Oyuncu ayrıca mesajla teyit istemeden asil, yedek veya teklif durumunu anlayabiliyor mu? Yardım almadan maç yayımlama ve doluluk destekleyici gözlemler. Gerçek grup bulununca ilk maçta gözlem ve kısa geri bildirim toplanıp sonraki denemeye karar verilir. Sınırsız bekleme listesi, sohbet, takım dengeleme, çoklu spor, takip, gerçek push ve ödeme ilk teslimin dışında.

## Onaylı arayüz kararları

- **Temel bileşenler:** React Native Paper ana arayüz kütüphanesi; Expo Router ekran geçişlerini ve maç detayının bağlantıyla açılmasını yönetir. Maç listesi için React Native `FlatList` kullanılır. Yerel tarih/saat seçici gibi Paper’ın karşılamadığı kontrollerde, hedef Expo SDK ile uyumlu `@expo/ui` seçenekleri değerlendirilir.
- **Oyuncu akışı:** Giriş yapmamış kullanıcı giriş ekranını görür. Girişten sonra açılış, yaklaşan maçların dikey listesidir: yayımlanmış, henüz başlamamış ve iptal edilmemiş maçlar, en yakın başlangıç önce. Sade kartlarda tarih, saat, salon ve yer durumu görünür. Kart tam ekran maç detayını açar; ana eylem ekranın altına yakın, etiketi açık bir `Katıl` düğmesidir. Asil yer varken `Yedek yazıl` sunulmaz. Asil yer yoksa ve yedek yeri varsa ayrı `Yedek yazıl` eylemi sunulur. Asil yerler ve yedek birlikte doluysa `Dolu` gösterilir; `Katıl` ve `Yedek yazıl` gizlenir. Asil, yedek, teklif ve dolu durumları metinle gösterilir. Teklif eylemleri `Kabul et` ve `Reddet`. Ayrılma eylemi `Ayrıl`; ayrı onay ister. İptal edilmiş maç listede yoktur; doğrudan açılırsa iptal durumu gösterilir. İlk pilotta alt sekmeler, fotoğraflar ve ayrıntılı filtreler eklenmez.
- **Organizatör akışı:** Tarih, saat, salon ve son ayrılma saati tek bir formda toplanır. Dördü de zorunludur. Salon kırpılır; yalnızca boşluk reddedilir. Başlangıç gelecekte olmalıdır. Son ayrılma saati başlangıçtan önce olmalıdır; başlangıç hâlâ gelecekteyse geçmiş bir son ayrılma saati kabul edilir. Kapasite düzenlenmez; `12 asil + 2 yedek` olarak gösterilir ve `12+2` dışında değiştirilemez. Tarih ve saat için yerel seçici, sonunda `Maçı yayımla` eylemi. Başarılı yayımlama yeni maç detayını açar. Aynı yayımlama isteğinin çift dokunuşu veya tekrarı ikinci maç oluşturmaz. Aynı salon ve aynı başlangıç saatinde birden fazla maç olabilir. Maçı iptal etmek için ayrı onay kullanılır; onayı kapatmak bir şey yapmaz; iptal geri alınamaz. Katılımcı listesi yalnızca maç sahibine görünür; görünen ad ve kaydın kesinleştiği saat gösterilir; asil, yedek ve bekleyen teklif ayrı gruplanır. E-posta veya telefon paylaşılmaz. Sahibi kendi maçından da `Ayrıl` ile ayrılabilir.
- **Geri bildirim ve erişilebilirlik:** Yükleme, boş liste ve bağlantı hatası farklı durumlar olarak gösterilir. Katılım sonucu ekranda kalır; durum bilgisi yalnızca renkle verilmez. Android’de dokunma hedefi en az 48 × 48 dp; büyük sistem yazısı ve TalkBack ile manuel kontrol yapılır.
- **İlk kullanılabilirlik denemesi:** Kullanıcı yönlendirme almadan uygun maçı bulabiliyor mu, yerinin kesinleştiğini anlayabiliyor mu ve organizatör maç yayımlayabiliyor mu? Temel akış Android’de Expo Go ile denenir. Gerçek push, sonraki teslimde development build gerektirir.

## GoodRec ve Spond

28 Aralık 2026: Kullanıcı uyarlama önerilerini olumlu karşıladı ([Q-062](SORU_CEVAP_HAFIZASI.md#q-062--goodrec-ve-spond-uyarlama-yönü)). Bunlar mevcut pilot işleri için tasarım referansıdır; yeni özellik veya ürün kuralı onayı değildir.

- **Aşama 3 — VP-004, VP-006–VP-008:** Tek formlu maç yayımlamayı ve ayrı iptal onayını koru. Maç değiştiğinde güncel tarih, saat ve salonu; iptalde `Maç iptal edildi` durumunu mevcut detay ekranında anlaşılır göster. Asil, yedek ve bekleyen teklifi yalnız maç sahibinin listesinde ayrı, metinli başlıklarla göster. Spond’un grup, rol, davet veya silme adımlarını ekleme.
- **Aşama 4 — VP-005, VP-009–VP-011:** [GoodRec’in](https://www.goodrec.com/) günlere ayrılan liste düzenini referans al: salon solda, saat ve metinle yer durumu sağda. Detayda tarih, saat, salon ve son ayrılma saatini kolay taranan bilgi bloklarında göster; ilgili ana eylem ekranın altına yakın olsun. Kayıt sunucuda kesinleşince durum listede ve detayda kalıcı biçimde görülsün. Örnek metinler: `2 asil yer açık`, `Asil yerin kesinleşti`, `Yedek listesindesin`, `Asil yer teklifi`, `Dolu`.
- **Yedek teklifi — VP-010/VP-011:** [Spond’un](https://help.spond.com/app/en/articles/129730-features-in-events) sıradaki yedeğe kişisel teklif vermesi, mevcut v-plan akışı için davranış referansıdır. `12 asil + en fazla 2 yedek`, `Kabul et`/`Reddet`, 15 dakika veya maç başlangıcı sınırı ve teklif gizliliği korunur. GoodRec’in maç içi rotasyonu ve herkese açık boş yer bildirimi alınmaz.
- **Aşama 5 — Manuel doğrulama:** Fiziksel Android’de Expo Go ve deneme hesaplarıyla bir kişinin yardım almadan maç yayımlayabildiğini, diğerinin maçı bulup katılabildiğini ve listeye döndüğünde asil, yedek, teklif veya dolu durumunu yardım almadan ayırt edebildiğini gözlemle. Yanlış eylemi, tereddüt edilen adımı ve ayrıca mesajla teyit ihtiyacını kaydet. Kontrast, büyük yazı, 48 × 48 dp dokunma hedefi ve TalkBack kontrolleri devam eder.

Aşama 2’nin giriş/çıkış cihaz kontrolleri bu araştırmadan bağımsızdır. Türkçe, React Native Paper ve alt sekmesiz/fotoğrafsız ilk pilot korunur. Sohbet, ayrıntılı filtreler, ödeme ve gerçek push bu uyarlama kapsamında ilk teslime eklenmez.

## Teknik sınırlar ve kabul ölçütleri

- **Altyapı:** Yerel sunucu ve yerel PostgreSQL; e-posta ve parola ile giriş. Yönetilen sağlayıcı, sunucu framework’ü ve dış erişim yöntemi seçilmedi. Ücretsiz katman veya yerel ortam tercih edilir; harcama önceden onaylanır.
- **Saat:** Maç tarihi, saati, son ayrılma saati ve maçın başlamış sayılması cihazın yerel saatine göredir. Teklif süresi, daha önce onaylandığı gibi sunucu saatini kullanır.
- **Kapasite ve sıra:** Sunucu, uygunluk kontrolü ile kayıt değişikliğini atomik yapar. Son boş asil veya yedek yerine iki geçerli talep yarıştığında yalnızca biri o yeri alır. Asil yerde kaybeden kişi izinsiz yedeğe yazılmaz. Asil yer varken yedek kaydı sunulmaz; asil yer boşken gelen yedek talebini sunucu reddeder. Telefon dokunma zamanı veya sunucuya geliş sırası garanti edilmez. Bir hesap aynı maçta en fazla bir aktif katılım durumunda olabilir; ağ tekrarı ikinci kayıt açmaz. Aynı yayımlama isteğinin tekrarı ikinci maç oluşturmaz.
- **Ayrılma ve güncelleme:** Organizatör maç başına son ayrılma saatini seçer. Son ayrılma saati, maç başlamadan önce sahibi tarafından, yine başlangıçtan önce olma kuralıyla düzenlenebilir. Ayrılma kapandıktan sonra açık asil ve yedek yerlerine maç başlayana kadar yeni kayıt alınabilir. Yedekteki oyuncu da ayrılma sınırından sonra ayrılamaz; teklif alıp kabul veya ret edebilir. Maç başladıktan sonra yeni asil katılım, yedek yazılma ve ayrılma kapanır; sahibi düzenleyemez ve iptal edemez. Ayrılan oyuncu, yer boşsa ve kayıt hâlâ açıksa yeniden katılabilir veya yedek yazılabilir. Tarih, saat veya salon değişince mevcut kayıtlar korunur; değişiklik ve iptal uygulamada gösterilir. Sahibi maç başlangıcını değiştirirse son ayrılma saati aynı miktarda kayar. Açık teklif süresi korunur; yeni başlangıç daha erkense teklif yeni başlangıca kısaltılır. Kaydırılan son ayrılma saati yeni başlangıçtan önce kalmazsa güncelleme reddedilir. İlk teslimde organizatör bunları varsa mevcut grup kanalından duyurur.
- **Yedek teklifi:** Bir asil yer açıldığında, sunucuda kaydı önce kesinleşmiş uygun yedeğe teklif edilir. Aynı anda iki asil yer açılırsa ilk iki uygun yedeğe aynı anda teklif edilir; her oyuncu yalnızca kendi teklifini görür. Uygun yedek yoksa yer hemen genel katılıma açılır. Yer, sunucu saatine göre 15 dakika veya maç başlangıcına kadar, hangisi önce gelirse, o yedek için tutulur. Kabul sunucuda kesinleştiğinde oyuncu asile geçer. Ret veya süre dolumunda oyuncu yedekten çıkarılır; yedek yeri boşsa daha sonra yeniden yedek yazılabilir. Sıradaki uygun yedeğe teklif edilir. Teklif maç kartında ve detayda yalnızca ilgili kişiye görünür; ilk teslimde push veya e-posta gönderilmez. İptal edilmiş maçta mevcut asil, yedek ve teklif kayıtları sahibine görünür kalır; yeni katılım ve teklif kabulü reddedilir.
- **Bildirim:** Bildirim yalnızca maç başarıyla yayımlandıktan sonra gönderilir. İzin yoksa veya bildirim ulaşmazsa oyuncu yine maç listesi üzerinden katılabilir. [Expo push dokümantasyonu](https://docs.expo.dev/push-notifications/what-you-need-to-know/), uzaktan push testi için development build gerektiğini belirtiyor.
- **Ödeme:** Veritabanı geri alımı yalnızca veritabanındaki değişiklikleri geri alır; ödeme sağlayıcısının yaptığı tahsilatı geri almaz. Sağlayıcı olaylarını tekrar işleyince çift tahsilat veya çift kayıt oluşmaması, ödeme durumunun sağlayıcıyla mutabakatı ve gerekiyorsa iade işlemi ayrı gereksinimlerdir. Kart bilgisi uygulama sunucusunda saklanmaz.

İlk PO kabul testi adayları: son asil ve son yedek yer için eşzamanlı istek, tekrar isteğinde tek kayıt, yayımlama tekrarında tek maç, yetkisiz maç düzenleme ve iptal reddi, saat/salon değişikliğinde kayıtların korunması, başlangıç değişince son ayrılma saatinin kayması, ayrılma sınırı ve yedekte ayrılma, teklif tutma ve kabul/ret/süre dolumu, aynı anda iki asil yer açılınca iki eşzamanlı teklif, iptal edilmiş veya başlamış maça yeni kayıt ve teklif kabulünün reddedilmesi.

## Karar günlüğü

- **27 Aralık 2026:** Önce maç açma ve katılım; takip ve gerçek push sonraki teslimde.
- **27 Aralık 2026:** Boş yere uygun oyuncu otomatik katılır; kayıt kesinleşme sırası esas alınır.
- **27 Aralık 2026:** Pilot maçlar ücretsiz.
- **27 Aralık 2026:** Fiziksel cihaz doğrulaması Android ve iPhone’u kapsar. Şu an fiziksel olarak Android cihaz mevcut; ilk deneme Android’de yapılır.
- **27 Aralık 2026 — Teslim kontrolü:** Bağımsız test doğrulaması ve eldeki tek fiziksel cihazda Expo Go ile çekirdek akışın manuel doğrulanması ilk hazır olma kontrolü için yeterli. İkinci platform açık risk olarak izlenir; iPhone ve Android doğrulamasının tamamlanması için iki ayrı fiziksel kontrol sonucu gerekir.
- **27 Aralık 2026 — Arayüz:** React Native Paper ve sade liste → maç detayı akışı onaylandı. Bildirim, aynı maç detayına giriş yöntemidir. Push’un teslim sırası değişmedi.
- **27 Aralık 2026 — MVP plan görüşmesi:** Voleybol, 12 asil + 2 yedek, kullanıcı onaylı asil yer teklifi ve yerel PostgreSQL ile başlanır. Organizatör daveti için ilk formda verilen yanıt daha sonraki açık kararla değiştirildi: giriş yapan her hesap maç oluşturabilir; davet mekanizması yapılmaz.
- **27 Aralık 2026 — Dil ve hesaplar:** İlk teslim arayüzü yalnızca Türkçe. Yalnızca önceden eklenmiş deneme hesapları; uygulama içi kayıt yok. İlk girişte görünen ad zorunlu, kırpılır, yalnızca boşluk olamaz, yinelenen adlara izin verilir; ilk teslimde bir daha sorulmaz. Giriş yapmamış kullanıcı giriş ekranını görür; liste ve detay giriş ister. Çıkış vardır. Yanlış e-posta veya parola genel hata gösterir; yeniden denenebilir, kilit yoktur. Oturum çıkışa kadar uygulama yeniden açılınca da sürer.
- **27 Aralık 2026 — Saat ve yayımlama:** Maç tarihi, saati, son ayrılma saati ve maçın başlamış sayılması cihazın yerel saatine göredir. Teklif süresi sunucu saatini kullanır. Yayımlamada tarih, saat, salon ve son ayrılma saati zorunludur. Salon kırpılır; yalnızca boşluk reddedilir. Başlangıç gelecekte olmalıdır. Son ayrılma saati başlangıçtan önce olmalıdır; başlangıç hâlâ gelecekteyse geçmiş bir son ayrılma saati kabul edilir. Kapasite `12+2` dışında değiştirilemez. Başarılı yayımlama yeni maç detayını açar. Aynı yayımlama isteğinin tekrarı ikinci maç oluşturmaz. Aynı salon ve aynı başlangıç saatinde birden fazla maç olabilir.
- **27 Aralık 2026 — Liste, detay ve katılımcılar:** Yaklaşan liste yayımlanmış, henüz başlamamış ve iptal edilmemiş maçları en yakın başlangıç önce gösterir. İptal edilmiş maç listede yoktur; doğrudan açılırsa iptal durumu gösterilir. Katılımcı listesi yalnızca maç sahibine görünür; asil, yedek ve bekleyen teklif ayrı gruplanır. Maç başladıktan sonra yeni asil katılım, yedek yazılma ve ayrılma kapanır.
- **27 Aralık 2026 — Güncelleme, iptal ve başlamış maç:** Başlangıç değişince son ayrılma saati aynı miktarda kayar. Açık teklif süresi korunur; yeni başlangıç daha erkense teklif yeni başlangıca kısaltılır. Kaydırılan son ayrılma saati yeni başlangıçtan önce kalmazsa güncelleme reddedilir. Son ayrılma saati maç başlamadan, başlangıçtan önce olma kuralıyla düzenlenebilir. Maç başladıktan sonra sahibi düzenleyemez ve iptal edemez. İptal ayrı onay ister; onayı kapatmak bir şey yapmaz; iptal geri alınamaz. Mevcut asil, yedek ve teklif kayıtları sahibine görünür kalır; yeni katılım ve teklif kabulü reddedilir.
- **27 Aralık 2026 — Katılım, yedek ve teklif:** Ayrılan oyuncu, yer boşsa ve kayıt hâlâ açıksa yeniden katılabilir veya yedek yazılabilir. Asil yer varken yedek sunulmaz; sunucu asil yer boşken yedek talebini reddeder. Asil ve yedek birlikte doluysa `Dolu` gösterilir; `Katıl` ve `Yedek yazıl` gizlenir. Ayrılma sınırı yedekteki oyuncuya da uygulanır; sınırdan sonra ayrılamaz, teklifi kabul veya ret edebilir. Aynı anda iki asil yer açılırsa ilk iki uygun yedeğe aynı anda teklif edilir; her oyuncu yalnızca kendi teklifini görür. Ret veya süre dolumunda oyuncu yedekten çıkarılır; yedek yeri boşsa daha sonra yeniden yazılabilir. Uygun yedek yoksa açılan asil yer hemen genel katılıma açılır. Teklif eylemleri `Kabul et` / `Reddet`. Ayrılma eylemi `Ayrıl`, onaylıdır. Sahibi kendi maçından ayrılabilir.
- **27 Aralık 2026 — Ortam notları:** Fiziksel Android telefonda Expo Go kurulu; iPhone daha sonra gelecek, şimdi Android ile devam edilir. Aynı yerel ağ, yerel PostgreSQL kurulum izni ve manuel telefon kontrollerini kimin yapacağı bu turda onaylanmadı; bunlar Aşama 2 maddeleridir, Aşama 1’i bloke etmez. Harcama önceden onaylanır kuralı duruyor. Gerçek pilot grubu hâlâ yok.
- **27 Aralık 2026 — Aşama 2 ortamı:** Kullanıcı aşamayı Aşama 2 olarak doğruladı. Telefon ile bu bilgisayar aynı yerel ağda. Yerel PostgreSQL kurulumuna izin verildi. Manuel Android kontrollerini kullanıcı yapacak. Bu makinede Homebrew, Docker ve sistem `psql` yok; yerel PostgreSQL buna göre kurulacak.
- **27 Aralık 2026 — Aşama 2 teknik seçimler:** Expo SDK 58 (`expo@58.1.5`, Expo Go’nun güncel SDK’sı), Expo Router, React Native Paper. Yerel sunucu Hono + `@hono/node-server`, `0.0.0.0:3000`. Kimlik: Better Auth e-posta/parola, uygulama içi kayıt kapalı. Veritabanı: `embedded-postgres` ile proje içi PostgreSQL 19, port 54329, veri `data/db`. Test koşucusu Vitest olarak kaldı. Vitest, React Native Flow kaynağını (`react-native/index.js`) ayrıştıramadı; mobil birim testi çalışmadı. Aday çözüm `jest-expo`; koşucu değiştirilmedi.
- **27 Aralık 2026 — UI/UX becerileri:** Kullanıcı `frontend-design` ve `ui-ux-pro-max` kurulumunu istedi. İkisi de proje `.agents/skills/` altına kopyalandı. Her UI/UX işinde okunmaları `.cursor/rules/ui-ux-skills.mdc` ile zorunlu. Onaylı Paper, Türkçe arayüz ve MVP kapsamı bu becerilerin varsayılanlarının üstündedir.
- **27 Aralık 2026 — Çıkış hatası:** Karşılama ekranında Çıkış başarısız olsa bile kullanıcı çıkış yapılmış sayılır ve giriş ekranı gösterilir (`SORU_CEVAP_HAFIZASI.md` Q-061).
- **28 Aralık 2026 — Görsel ve davranış referansları:** [GoodRec ve Spond](#goodrec-ve-spond) önerileri mevcut Aşama 3–5 işlerine bağlandı. Ürün kapsamı ve teslim sırası değişmedi.
- **28 Aralık 2026 — Aşama 2 kapanışı:** Kullanıcı fiziksel Android’de açılış, giriş ve çıkışı doğruladı (Q-063). `pnpm test` Vitest olarak kaldı; kendi yerel API’sini `vplan_test` üzerinde açıp kapatıyor. Gerçek React Native ekranını yükleyen temsili test için ayrı `pnpm test:native` (`jest-expo`) eklendi. PostgreSQL kapatma ve API sağlık uç noktası düzeltildi; migrasyon CLI sürümü `auth@1.7.32` olarak sabitlendi. Sonuçlar [`TESLIM_PLANI.md`](TESLIM_PLANI.md#aşama-2--çalışan-yerel-temel) içinde.

- **28 Aralık 2026 — Aşama 3:** Kullanıcı Aşama 3’e `/tdd-pipeline` ile alt ajanlar kullanarak geçilmesini istedi. Görünen ad, maç yayımlama, sahip katılımcı listesi, güncelleme ve onaylı iptal uygulandı. Maç verisi `match`, katılımcı kayıtları `match_registration` tablosundadır; uygulama tabloları yeniden çalıştırılabilir `server/db/schema.sql` ile oluşturulur. Kanıtlar [`TESLIM_PLANI.md`](TESLIM_PLANI.md#aşama-3--organizatörün-maçı-yönetmesi) içinde.

## Açık sorular

Yanıtlanmış soruların tam listesi ve değişen yanıtlar: [`SORU_CEVAP_HAFIZASI.md`](SORU_CEVAP_HAFIZASI.md). Aşağıdakiler hâlâ açıktır.

- **Gerçek pilot — Product Manager + kullanıcı:** Pilot grubu henüz yok. Grup ve organizatör bulunduğunda dış erişim yöntemi ve ortamı seçilecek. Bu karar yerel geliştirmeyi veya Android cihaz doğrulamasını bekletmez.

## MVP uygulama planı

Planın sahibi **Project Manager**. Sıra bağımlılıkları gösterir; kapasite ve gerçek pilot tarihi bilinmediği için tarih taahhüdü yok. Bir işi ancak çıkış kanıtı varsa tamamlandı say. Güncel aşama durumu [`TESLIM_PLANI.md`](TESLIM_PLANI.md) içindedir.

### Aşama 1 — Pilot kapsamı ve işe hazırlık

- **Sorumlu:** Product Manager kararları korur; Product Owner işlere böler; Project Manager bağımlılıkları izler.
- **İş sırası:** Yukarıdaki onaylı kararları girdiler olarak kullan. `BACKLOG.md` içinde giriş/çıkış, maç yayımlama, maç güncelleme/iptal ve katılımcı listesi, liste/detay, asil katılım/ayrılma, yedek kayıt ve teklif işlerini ayır. Her maddeyi hazır, taslak veya bloke olarak işaretle. İlk spec’te tek bir gözlenebilir davranış seç; açık ürün kuralı gerektirmeyen işleri bekletme.
- **Çıkış kanıtı:** İlk hazır iş ve test edilebilir spec, onaylı kapsam dışı maddeler ve kimin çözeceği yazılmış blokeler. Gerçek pilot grubu bulunmamış olması bu kapıyı kapatmaya engel değil.

### Aşama 2 — Çalışan yerel temel

- **Sorumlu:** Uygulayan model ile TDD ajanları; Project Manager ortam ve cihaz kanıtını izler.
- **İş sırası:** Android’de mevcut Expo Go ile uyumlu Expo SDK’yı seç. Expo Router ve React Native Paper ile açılabilir iskeleti doğrula. Yerel sunucu ve yeniden kurulabilir PostgreSQL ortamı/migrasyonları, sentetik deneme hesapları ve e-posta/parola oturumu için bakımlı bir kimlik doğrulama çözümü kur. Sunucu tarafı oturum ve sahiplik kontrollerini tanımla. Android telefonun yerel sunucuya erişimini doğrula; telefondaki `localhost`’un geliştirici bilgisayarı olmadığını göz önünde bulundur. Dış ağ erişimi veya yayınlama bu aşamanın şartı değil.
- **Test altyapısı:** `pnpm test` ile Vitest iş mantığı ve sunucu testlerini, `pnpm test:native` ile [Expo’nun `jest-expo` yolu](https://docs.expo.dev/develop/unit-testing/) üzerinden temsili React Native ekran testini çalıştır. Yerel test PostgreSQL’ine ayrı bağlantılarla eşzamanlı istek koşturulabildiğini ayrıca doğrula.
- **Çıkış kanıtı:** Fiziksel Android’de Expo Go ile açılış ve deneme hesabıyla oturum; sunucu/veritabanını ve ilgili testleri yeniden çalıştırma komutları; bağımsız test doğrulaması. Test koşucusunun eksik olması TDD’de kırmızı test kanıtı değildir.

### Aşama 3 — Organizatörün maçı yönetmesi

- **Sorumlu:** Product Owner ve `spec-writer` → TDD test yazarı, kod yazarı ve doğrulayıcı.
- **İş sırası:** Önce giriş yapmış kullanıcının tek formla ücretsiz voleybol maçı yayımlamasını ve paylaşılan maç verisi sözleşmesini tamamla. Sonra sahiplik kontrolleri ile katılımcı listesini, tarih/saat/salon güncellemelerini ve onaylı iptali ayrı spec’lerde ilerlet. Organizatör daveti veya yönetim ekranı açma. Uygulama durumu günceller; iptal ve önemli değişikliklerin ilk pilotta grup kanalından duyurulması organizatörün işidir.
- **Tasarım referansı:** [GoodRec ve Spond](#goodrec-ve-spond) → tek form, değişiklik/iptal durumu ve maç sahibinin katılımcı listesi.
- **Bağımlılık ve çıkış kanıtı:** Çalışan oturum ve test altyapısı gerekir. Form doğrulaması, başka hesabın düzenleme/iptal yapamaması ve güncellemede mevcut kayıtların korunması bağımsız test raporunda yer alır. Sahiplik kuralları ve veri sözleşmesi netleşince oyuncu liste/detayı paralel ilerleyebilir. Katılımcı davranışına bağlı senaryolar iki aşama birleşince ayrıca doğrulanır.

### Aşama 4 — Oyuncu, atomik kontenjan ve yedek teklifi

- **Sorumlu:** Product Owner kural uçlarını netleştirir; mobil/sunucu TDD ajanları uygular ve doğrular.
- **İş sırası:** Önce liste ve aynı maç için tek detay ekranı; ardından asile katılma, aynı ağ isteğinin güvenli tekrarı ve son ayrılma saati. Organizatörün kendi maçı da aynı katılım kuralını kullanır. Sonra ayrı yedek kaydı, sıra, yer tutma ve teklif kabulü/ret/süre dolumunu ekle. Bir teklif sürerken tutulan yer genel katılıma açık sayılmaz. Sunucu saati esas alınır; iptal edilmiş/başlamış maçta teklif yeni bir kayıt doğurmaz.
- **Tasarım referansı:** [GoodRec ve Spond](#goodrec-ve-spond) → liste/detay düzeni, yazılı yer durumları ve kişisel yedek teklifi.
- **Bağımlılık ve çıkış kanıtı:** Maç sözleşmesi ve gerçek test PostgreSQL’i gerekir. Ayrı bağlantılarla son asil/son yedek yer yarışında kapasite aşılmaz; tekrar ağ isteği ikinci kayıt açmaz. Ayrılma, doğrudan katılım, teklif kabulü, süre dolumu ve iptal arasındaki yarışlarda yalnızca geçerli sonuç kalır. İlgili kişinin kartında/detayında teklif görünür; başka hesaba görünmez. Bu kanıt mock’a dayandırılmaz. Yedek uç durumları, liste/detay veya doğrudan asil katılımını bekletmez.

### Aşama 5 — Android hazır olma, iPhone ve gerçek pilot

- **Sorumlu:** Bağımsız doğrulayıcı test kanıtı; Project Manager fiziksel cihaz kanıtı; Product Manager gerçek pilot gözlemi.
- **İlk hazır olma kapısı:** Tam test paketi ve PostgreSQL entegrasyon raporu geçer. Deneme hesaplarıyla fiziksel Android’de Expo Go üzerinden maç açma ve katılım manuel doğrulanır: asil, yedek, teklif, ayrılma, güncelleme/iptal ve dolu/hata durumları. Klavye, büyük yazı ve TalkBack kontrollerini gerçekleştir. Başarılı ve başarısız sonuçları, cihaz ve kapsamla birlikte kaydet. Bu kontrolün geçmesi, gerçek pilot tamamlandı anlamına gelmez.
- **Kullanılabilirlik gözlemi:** [GoodRec ve Spond](#goodrec-ve-spond) bölümündeki manuel senaryoyu çekirdek Android kontrolünde uygula.
- **iPhone kapısı:** Cihaz bulununca aynı çekirdek manuel akış doğrulanır ve sonuç ayrı kaydedilir. Bu sırada Android hazır olabilir; iki platform ancak iki fiziksel cihazın da kanıtı varsa tamamlanmış sayılır.
- **Gerçek pilot:** Grup bulununca dış erişim yöntemi kararlaştırılır; ardından ilk gerçek maç denenir. Yer durumunun ayrı mesajla teyit edilmesi gerekip gerekmediğini gözlemle, kısa geri bildirim al ve bir sonraki denemeye karar ver. Grup veya erişim olmadan sadece yerel hazır olma raporlanır. Takip ve gerçek push bu MVP planından sonraki teslimdir; kart ödemesi daha sonra.

## Ajan ekibi ve çalışma akışı

- **Product Manager:** [`product-manager`](.agents/skills/product-manager/SKILL.md) pilot kitlesi, ürün hipotezi, MVP sınırı ve başarı ölçütlerine odaklanır. Her yeni özellik talebini ürün açısından kısaca değerlendirir. Önemli değişiklikleri kullanıcı kararı olmadan kesinleştirmez. Onaylı kararlar ve PO’ya devir için tek kaynak bu proje hafızasıdır. Yanıtlanmış soruların soru-cevap kaydı [`SORU_CEVAP_HAFIZASI.md`](SORU_CEVAP_HAFIZASI.md) dosyasındadır.
- **Product Owner:** [`product-owner`](.agents/skills/product-owner/SKILL.md) onaylı akışları `BACKLOG.md` içindeki hikâyelere ve `specs/` altındaki ölçülebilir kabul kriterlerine dönüştürür. Açık ürün kuralı yalnızca ona bağlı işi bekletir; hazır davranış `spec-writer` ve TDD akışına devredilebilir.
- **Project Manager:** [`project-manager`](.agents/skills/project-manager/SKILL.md) teslim sırası, bağımlılıklar, riskler ve cihaz doğrulamasını yönetir. Bu MVP’nin aşama planı kullanıcının isteğiyle bu dosyadadır. Uygulama sırasında `TESLIM_PLANI.md` açılırsa kaynak planı kopyalamadan tamamlanan işler, riskler ve doğrulama sonucu takip edilir.
- **TDD ajanları:** [`spec-writer`](.agents/skills/spec-writer/SKILL.md) davranış spec’ini yazar; [`tdd-pipeline`](.agents/skills/tdd-pipeline/SKILL.md) test yazarı, kod yazarı ve bağımsız doğrulayıcı devirlerini yönetir.

### Uygulamayı devralacak model için

1. Kullanıcı uygulamayı başlatınca projeyi kök klasöründen aç. Önce bu dosyayı, sonra [`SORU_CEVAP_HAFIZASI.md`](SORU_CEVAP_HAFIZASI.md) dosyasını, ardından yukarıdaki rol becerilerini ve varsa `BACKLOG.md`, `specs/` ve teslim kanıtlarını oku. Daha önce yanıtlanmış soruyu yeniden sorma; değişen yanıtta geçerli olanı kullan, eski yanıtı yok sayma. Planı yeniden üretme. Her yeni oturumda kullanıcıya hangi aşamada olduğumuzu sor; yanıt gelmeden devam etme. Ürün kuralı değişecekse Product Manager ve kullanıcıya götür; çözümsüz kural sadece ona bağlı işi bekletsin.
2. PO ile bir işi hazırla; `spec-writer` ile tek davranışı ve gözlenebilir kabul kriterlerini yaz. Her spec için birbirinden bağımsız, taze ajanlar kullan: **test yazarı** Vitest testini yazıp doğru nedenle başarısız olduğunu gösterir; **kod yazarı** bu testi değiştirmeden en küçük uygulamayı yazar; **doğrulayıcı** tam test paketini çalıştırır ve testin korunup korunmadığını kontrol eder. Ayrı ajan kullanılamıyorsa bunu bildir; tek ajanla yapılan işi rol ayrımlı TDD olarak raporlama.
3. Kod yazarı her seferinde proje içindeki [`karpathy-guidelines`](.agents/skills/karpathy-guidelines/SKILL.md) ile sade ve kapsamı sınırlı çözüm üretir. [`clean-code`](.agents/skills/clean-code/SKILL.md) okunabilirlik için kullanılır. React Native istemci işinde [`vercel-react-native-skills`](.agents/skills/vercel-react-native-skills/SKILL.md), Expo ekranı/yerleşim/navigasyon veya yerel kontrol işinde ayrıca [`expo-native-ui`](.agents/skills/expo-native-ui/SKILL.md) uygulanır. Her UI veya UX işinde ayrıca [`ui-ux-pro-max`](.agents/skills/ui-ux-pro-max/SKILL.md) ve [`frontend-design`](.agents/skills/frontend-design/SKILL.md) okunur; `ui-ux-pro-max` araması `python3 .agents/skills/ui-ux-pro-max/scripts/search.py` ile yapılır. Sadece sunucu ya da saf iş mantığı için bu görsel rehberler yüklenmez. Kütüphane ve SDK kararlarını proje içindeki [`find-docs`](.agents/skills/find-docs/SKILL.md) ile güncel belgelerden doğrula; rehberler onaylı Paper ve `FlatList` tercihlerinin yerine geçmez.
4. Her devirde spec ve test yollarını, kırmızı/yeşil komutu ve sonucunu, değişen dosyaları, açık engelleri ve yapılmamış cihaz kontrollerini kaydet. Test dosyalarını gevşetme; otomatik uçtan uca test ekleme veya çalıştırma. Fiziksel cihaz kontrolü manueldir. Commit/push veya harcama yapma; kullanıcı aksini açıkça istemedikçe uygulama işlerini yerel tut.

Aşama 1 ve 2 çıkış kanıtları [`TESLIM_PLANI.md`](TESLIM_PLANI.md) içindedir. Sıradaki teslim işi, VP-007’nin bağımsız doğrulamasından sonra Aşama 4’te VP-005 maç listesi ve detayıdır. Deneme hesapları kullanmak gerçek pilotun yapıldığı anlamına gelmez.

## İnternette doğrulanan React Native / Expo ajan becerileri

27 Aralık 2026 itibarıyla [skills.sh](https://skills.sh/) üzerindeki yaklaşık kurulum sayıları. Kaynaklar resmî Vercel ve Expo depoları. İlk iki beceri Cursor ve Antigravity için proje düzeyinde kuruldu; diğerleri aday. Güncel kurulumlar ve React Doctor durumu [beceri ve eklenti envanterinde](skills-and-plugins-inventory.md).

- **Başlangıç:** [vercel-react-native-skills](https://www.skills.sh/vercel-labs/agent-skills/vercel-react-native-skills) — ~324 bin; React Native performansı, listeler, animasyonlar ve platform pratikleri. `npx skills add vercel-labs/agent-skills --skill vercel-react-native-skills`
- **Başlangıç:** [expo-native-ui](https://www.skills.sh/expo/skills/expo-native-ui) — ~49 bin; Expo ekran düzeni, stiller ve platforma özgü arayüz. [building-native-ui](https://www.skills.sh/expo/skills/building-native-ui) (~58 bin) benzer kapsamda daha geniş bir alternatif; ikisini birden eklemek gerekmiyor. `npx skills add expo/skills --skill expo-native-ui`
- **İlk ekran akışında:** [expo-router](https://www.skills.sh/expo/skills/expo-router) — ~43 bin; maç listesi, maç detayı ve bağlantıyla açılan ilgili ekran. `npx skills add expo/skills --skill expo-router`
- **Sunucu bağlantısında:** [expo-data-fetching](https://www.skills.sh/expo/skills/expo-data-fetching) — ~43 bin; API istekleri, ağ kesintileri ve önbellek. `npx skills add expo/skills --skill expo-data-fetching`
- **Gerçek push aşamasında:** [expo-dev-client](https://www.skills.sh/expo/skills/expo-dev-client) — ~85 bin; fiziksel cihazda özel Expo development build’i oluşturma ve çalıştırma. `npx skills add expo/skills --skill expo-dev-client`
