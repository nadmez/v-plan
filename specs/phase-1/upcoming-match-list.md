# Yaklaşan maç listesi

## Summary

Giriş yapan kullanıcı, yayımlanmış, henüz başlamamış ve iptal edilmemiş maçları günlere ayrılmış dikey listede en yakın başlangıç önce görür. Kartta salon solda, saat ve metinle yer durumu sağda gösterilir; dokununca maç detayı açılır.

## Scope

VP-005’in liste ve giriş sonrası ana ekran bölümüdür: `GET /api/matches` sunucu uç noktası, oturum sonrası geçici `Giriş yapıldı` ekranının yerini alan `Yaklaşan maçlar` ekranı, yer durumu metinleri ve listeye dönüşte yenileme davranışı. Tek maçın detay ekranı ve `GET /api/matches/:id/availability` sözleşmesi `specs/phase-1/match-detail.md` içindedir.

## Acceptance criteria

### Sunucu

- `GET /api/matches`, giriş yapan hesaba `200` ve `{ "matches": [...], "serverTime": "<ISO-8601>" }` döndürmelidir.
- `matches` yalnızca sunucu saatine göre henüz başlamamış (`startsAt > serverTime`) ve iptal edilmemiş (`canceledAt === null`) maçları içermelidir.
- `matches` en yakın başlangıç önce (`startsAt` artan) sıralanmalıdır.
- Aynı başlangıç anına sahip iki maç birlikte listede yer almalıdır.
- Her maç öğesi şu alanları taşımalıdır: `id`, `venue`, `startsAt`, `leaveDeadline`, `mainCapacity`, `reserveCapacity`, `canceledAt`, `isOwner`, `mainAvailable`, `reserveAvailable`, `myStatus`, `offerExpiresAt`.
- `mainCapacity` `12`, `reserveCapacity` `2`, `canceledAt` `null` olmalıdır.
- `mainAvailable`, `max(0, 12 - asilSayısı - aktifTeklifSayısı)` değerine eşit olmalıdır; burada `aktifTeklifSayısı` yalnızca `status = 'offer'` ve `offer_expires_at > serverTime` olan kayıtları sayar.
- `reserveAvailable`, `max(0, 2 - yedekSayısı)` değerine eşit olmalıdır; burada `yedekSayısı` yalnızca `status = 'reserve'` olan kayıtları sayar (`offer` kayıtları yedek yer sayısına dahil edilmez).
- `myStatus`, oturum sahibi hesabın o maçtaki aktif durumunu döndürmelidir: `main`, `reserve`, süresi dolmamış `offer` veya kayıt yoksa `null`.
- `offerExpiresAt`, yalnızca `myStatus === "offer"` iken ISO-8601 metni olmalı; diğer tüm durumlarda `null` olmalıdır.
- Başka bir oyuncunun aktif teklifi, diğer oyuncuların yanıtında `myStatus` veya `offerExpiresAt` alanında sızdırılmamalıdır.
- Yanıt maç sahibinin veya diğer oyuncuların e-posta, telefon ya da görünen ad bilgisini içermemelidir.
- Maç sahibinin kendi maçında kaydı yoksa `isOwner` `true`, `myStatus` `null` olmalıdır.

### Ekran — geçiş ve yerleşim

- Görünen adı kayıtlı kullanıcı giriş yaptığında `Giriş yapıldı` yerine `Yaklaşan maçlar` ekranını görmelidir.
- İlk girişte görünen adını henüz kaydetmemiş kullanıcı, adını kaydedince `Yaklaşan maçlar` ekranını görmelidir.
- Üst çubukta `Çıkış` eylemi görünmelidir.
- `Çıkış` kullanıldığında (bağlantı veya sunucu hatasında bile) kullanıcı çıkış yapılmış sayılmalı ve giriş ekranı gösterilmelidir.
- Ekranın altında veya sağ altında `Maç yayımla` eylemi görünmelidir.
- `Maç yayımla` kullanıcıyı `/matches/new` adresine götürmelidir.
- `Çıkış`, `Maç yayımla`, `Yeniden dene` ve her maç kartının dokunma hedefi en az 48 × 48 dp olmalıdır.
- Alt sekme çubuğu, fotoğraf veya filtre kontrolü bulunmamalıdır.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.

### Ekran — liste, gruplama ve yer durumu

- Maçlar cihazın yerel takvim gününe göre gruplanmalı ve her günün başlığı Türkçe ay adıyla gösterilmelidir (örn. `5 Ocak 2027`).
- Aynı yerel gündeki maçlar tek gün başlığı altında en yakın başlangıç önce sıralanmalıdır.
- Her maç kartı salon adını solda, başlangıç saatini 24 saat düzeninde (`19:30`) ve yer durumu metnini sağda göstermelidir.
- Karttaki yer durumu metni şu öncelik sırasıyla metin olarak gösterilmeli, yalnızca renkle ayrılmamalıdır:
  - `myStatus === "offer"`: `Asil yer teklifi` ve `Kalan süre: <N> dk`.
  - `myStatus === "main"`: `Asil yerin kesinleşti`.
  - `myStatus === "reserve"`: `Yedek listesindesin`.
  - `myStatus === null` ve `mainAvailable > 0`: `<mainAvailable> asil yer açık` (örn. `12 asil yer açık`).
  - `myStatus === null`, `mainAvailable === 0` ve `reserveAvailable > 0`: `Asil dolu · <reserveAvailable> yedek yer açık` (örn. `Asil dolu · 2 yedek yer açık`).
  - `myStatus === null`, `mainAvailable === 0` ve `reserveAvailable === 0`: `Dolu`.
- Aktif teklifteki kalan dakika sayacı sunucu saatine göre (`offerExpiresAt` ile `serverTime` farkından hesaplanan başlangıç farkıyla) canlı güncellenmeli ve kalan süre pozitif olduğu sürece yukarı yuvarlanmalıdır (örn. 30 saniye kala `Kalan süre: 1 dk`).
- Bir maç kartına dokunmak kullanıcıyı `/matches/<id>` adresine götürmelidir.
- Aşağı çekerek yenileme (pull-to-refresh) `GET /api/matches` isteğini yeniden göndermelidir.
- Detay veya yayımlama ekranından `Yaklaşan maçlar` ekranına dönüldüğünde liste kendiliğinden yeniden yüklenmelidir.

## Edge cases and error handling

### Sunucu

- Oturum yoksa `GET /api/matches` `401` döndürmelidir.
- Hiç yaklaşan maç yoksa `200` ve `{ "matches": [], "serverTime": "<ISO-8601>" }` dönmelidir.
- İptal edilmiş maçlar (`canceledAt !== null`) yanıtta yer almamalıdır.
- Başlamış maçlar (`startsAt <= serverTime`) yanıtta yer almamalıdır.
- Süresi dolmuş bir teklif (`status = 'offer'` ve `offer_expires_at <= serverTime`) okuma sırasında aktif teklif sayılmamalıdır; asil yer `mainAvailable` hesabında tutulmuş görünmemeli ve teklif sahibinin `myStatus` alanı `null`, `offerExpiresAt` alanı `null` dönmelidir.
- `GET /api/matches` veritabanında satır silmemeli, güncellememeli veya sıradaki yedeğe teklif açmamalıdır (süre dolumu ve terfi yan etkileri VP-011 kapsamındadır).
- `offer_expires_at` alanı `NULL` olan bir `offer` satırı aktif teklif sayılmamalıdır.
- Bekleyen kayıt sayısı kapasiteyi aşan tutarsız bir test verisi olsa bile `mainAvailable` ve `reserveAvailable` `0` değerinin altına düşmemelidir.

### Ekran

- İlk yükleme sürerken `Yükleniyor` görünmelidir.
- İlk yüklemede boş liste döndüğünde `Yaklaşan maç yok` görünmelidir; yükleniyor veya hata metni görünmemelidir.
- İlk yüklemede bağlantı kurulamazsa `Bağlantı kurulamadı. Yeniden deneyin.` ve `Yeniden dene` görünmelidir; `Yaklaşan maç yok` görünmemelidir.
- İlk yüklemede sunucu isteği `401` dışındaki bir nedenle reddederse `Maçlar yüklenemedi. Yeniden deneyin.` ve `Yeniden dene` görünmelidir.
- `Yeniden dene` başarılı olunca maç listesi (veya boş liste metni) görünmelidir.
- Liste zaten yüklüyken yenileme başarısız olursa mevcut maçlar ekranda kalmalı, hata metni ve `Yeniden dene` görünmelidir; `Yaklaşan maç yok` görünmemelidir.
- `GET /api/matches` isteği `401` döndürürse istemci oturum belirtecini bırakmalı ve giriş ekranını göstermelidir.
- Aktif teklifin kalan süresi ekran açıkken sıfıra ulaşırsa `Kalan süre: 0 dk` veya negatif değer gösterilmemeli ve liste sunucudan yeniden yüklenmelidir.

## Out of scope

- Tek maç detay ekranı ve `GET /api/matches/:id/availability` (`specs/phase-1/match-detail.md`)
- `Katıl`, `Yedek yazıl`, `Ayrıl`, `Kabul et` ve `Reddet` eylemleri veya mutasyon uç noktaları (VP-009, VP-010, VP-011)
- Süresi dolmuş teklifin veritabanından silinmesi ve sıradaki yedeğe teklif verilmesi (VP-011)
- Oturumun uygulama yeniden açılınca sürmesi (VP-003)
- Alt sekmeler, fotoğraflar, arama veya ayrıntılı filtreler
- Takip, push bildirimi ve ödeme

## Context / notes

- Backlog: VP-005. Kaynak kararlar: Q-007, Q-008, Q-027, Q-028, Q-032, Q-035, Q-037, Q-042, Q-046, Q-047, Q-053, Q-061, Q-062, Q-064, Q-065, Q-066, Q-067, Q-068.
- **Mevcut `match` sözleşmesiyle uyum:** `POST /api/matches`, `PATCH /api/matches/:id`, `POST /api/matches/:id/cancel` ve `GET /api/matches/:id` yanıtlarındaki `match` biçimi değişmez (`specs/phase-1/publish-match.md`). Liste uç noktası `GET /api/matches` bu spec ile eklenir; detay yer durumu ayrı `GET /api/matches/:id/availability` uç noktasındadır (`specs/phase-1/match-detail.md`).
- **Süre dolmuş teklif notu:** Okuma tarafında `offer_expires_at > serverTime` koşulu, Q-027 gereği süresi dolmuş teklifin yer tutmuş gibi görünmemesini sağlar ve `GET` isteğini yan etkisiz bırakır. VP-011 geldiğinde süre dolumunda kaydı çıkarma ve sıradaki yedeğe teklif verme kuralları yazma işlemlerinde ve/veya süre dolum akışında uygulanır.
- **Giriş sonrası ekran değişimi:** Q-065 gereği geçici `Giriş yapıldı` karşılama metninin yerini `Yaklaşan maçlar` alır. Mevcut `tests/sign-out.test.ts`, `tests/display-name-screen.test.ts` ve `tests/publish-match-screen.test.ts` dosyaları şu an `Giriş yapıldı` metnini aradığı için bu değişiklikle birlikte güncellenmeleri gerekecektir.
- **İstemci ve bileşenler:** Onaylı `PROJE_HAFIZASI.md` kararına göre liste React Native `FlatList` ile kurulur; tarih/saat biçimleme `src/lib/local-time.ts` (`formatDate`, `formatTime`), API istekleri `src/lib/matches.ts` ve ekran `src/screens/upcoming-matches-screen.tsx` (giriş sonrası `src/screens/sign-in-screen.tsx` tarafından gösterilen) üzerinden yürür.
- **Eşzamanlı yenileme notu:** `useFocusEffect` ile dönüşte otomatik yenileme yapılırken ekrandaki testlerde `expo-router` taklidi `useFocusEffect`’i ilk render’da ve bağımlılık değişiminde çağırır.
- **Fiziksel cihaz kontrolü:** Android’de Expo Go üzerinde aşağı çekerek yenileme, kaydırma, büyük yazı, 48 × 48 dp dokunma hedefi ve TalkBack okuma sırası manuel olarak doğrulanır.
