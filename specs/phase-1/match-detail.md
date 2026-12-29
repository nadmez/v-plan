# Maç detayı ve yer durumu

## Summary

Giriş yapan oyuncu, listeden veya doğrudan bağlantıyla açtığı maç detay ekranında tarih, saat, salon, son ayrılma saati, kapasite ve kendi yer durumunu tek bakışta görür. İptal edilmiş, başlamış veya bulunamayan maçlar açık Türkçe metinle gösterilir; oturumsuz erişim giriş ekranına yönlendirilir.

## Scope

VP-005’in detay ve yer durumu bölümüdür: `GET /api/matches/:id/availability` okuma uç noktası, mevcut `src/screens/match-detail-screen.tsx` üzerine oyuncu yönlü yer durumu bloğu, aktif teklif kalan dakika sayacı, doğrudan bağlantı/oturum koruması ve iptal/başlamış durumları. Maç yayımlama, güncelleme, iptal, sahip katılımcı listesi ve katılım/yedek/teklif mutasyon uç noktaları bu spec’in dışındadır.

## Acceptance criteria

### Sunucu — yer durumu okuma

- `GET /api/matches/:id/availability`, giriş yapan hesaba `200` ve `{ "mainAvailable": <number>, "reserveAvailable": <number>, "myStatus": "main" | "reserve" | "offer" | null, "offerExpiresAt": "<ISO-8601>" | null, "serverTime": "<ISO-8601>" }` döndürmelidir.
- `mainAvailable`, `max(0, 12 - asilSayısı - aktifTeklifSayısı)` değerine eşit olmalıdır; `aktifTeklifSayısı` yalnızca `status = 'offer'` ve `offer_expires_at > serverTime` olan kayıtları sayar.
- `reserveAvailable`, `max(0, 2 - yedekSayısı)` değerine eşit olmalıdır; yalnızca `status = 'reserve'` olan kayıtları sayar (`offer` kayıtları yedek yer sayısına dahil edilmez).
- `myStatus`, oturum sahibi hesabın o maçtaki aktif durumunu döndürmelidir: `main`, `reserve`, süresi dolmamış `offer` veya kayıt yoksa `null`.
- `offerExpiresAt`, yalnızca `myStatus === "offer"` iken ISO-8601 metni olmalı; diğer tüm durumlarda `null` olmalıdır.
- Başka bir oyuncunun aktif teklifi, diğer oyuncuların yanıtında `myStatus` veya `offerExpiresAt` alanında sızdırılmamalıdır.
- Yanıt başka bir maçın kayıtlarını hesaba katmamalıdır.
- Yanıt e-posta, telefon veya görünen ad içermemelidir.
- Mevcut `GET /api/matches/:id` uç noktası `specs/phase-1/publish-match.md` biçimini değiştirmeden korumalıdır.

### Ekran — bilgi blokları ve yer durumu

- Detay ekranı tarih, saat, salon, son ayrılma saati ve kapasite (`12 asil + 2 yedek`) bilgilerini ayrı ve etiketli bilgi bloklarında göstermelidir.
- Detay ekranı yer durumu için ayrı bir metinli durum bloğu göstermeli; durum bilgisi yalnızca renkle ayrılmamalıdır.
- Maç iptal edilmişse (`canceledAt !== null`) durum bloğu `Maç iptal edildi` göstermeli; açık yer sayısı, `Dolu` veya `Asil yer teklifi` göstermemelidir.
- Maç iptal edilmemiş ama başlamışsa (`startsAt <= serverTime` veya yüklenen maç verisine göre başlamışsa) durum bloğu `Maç başladı` göstermeli; açık yer sayısı, `Dolu` veya `Asil yer teklifi` göstermemelidir.
- Maç iptal edilmemiş ve başlamamışsa durum metni şu öncelik sırasıyla gösterilmelidir:
  - `myStatus === "offer"`: `Asil yer teklifi` ve `Kalan süre: <N> dk`.
  - `myStatus === "main"`: `Asil yerin kesinleşti`.
  - `myStatus === "reserve"`: `Yedek listesindesin`.
  - `myStatus === null` ve `mainAvailable > 0`: `<mainAvailable> asil yer açık` (örn. `2 asil yer açık`).
  - `myStatus === null`, `mainAvailable === 0` ve `reserveAvailable > 0`: `Asil dolu · <reserveAvailable> yedek yer açık` (örn. `Asil dolu · 2 yedek yer açık`).
  - `myStatus === null`, `mainAvailable === 0` ve `reserveAvailable === 0`: `Dolu`.
- Aktif teklifteki kalan dakika sayacı sunucu saatine göre canlı güncellenmeli ve kalan süre pozitif olduğu sürece yukarı yuvarlanmalıdır (örn. 30 saniye kala `Kalan süre: 1 dk`).
- Maç sahibi kendi maçını açtığında hem yer durumu bloğunu hem de mevcut `Katılımcılar` bölümünü görmelidir.
- Maç sahibi olmayan hesap detayı açtığında `Katılımcılar` başlığını veya katılımcı adlarını görmemeli ve `/participants` isteği göndermemelidir.
- Maç sahibi olmayan hesap detayda `Düzenle` veya `Maçı iptal et` eylemini görmemelidir.
- Maç sahibi iptal edilmiş maçı açtığında `Maç iptal edildi` metnini ve mevcut `Katılımcılar` bölümünü görmeye devam etmelidir.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.
- `Yeniden dene` dokunma hedefi en az 48 × 48 dp olmalıdır.

### Ekran — doğrudan bağlantı ve oturum koruması

- Oturum yokken `/matches/<id>` doğrudan açıldığında maç bilgisi veya yer durumu gösterilmemeli ve kullanıcı `/` adresine yönlendirilmelidir.
- `GET /api/matches/:id` `401` döndürürse istemci oturum belirtecini bırakmalı ve `/` adresine yönlendirilmelidir.
- `GET /api/matches/:id/availability` `401` döndürürse istemci oturum belirtecini bırakmalı ve `/` adresine yönlendirilmelidir.

## Edge cases and error handling

### Sunucu

- Oturum yoksa `GET /api/matches/:id/availability` `401` döndürmelidir.
- Bilinmeyen maç kimliği `404` ve `match_not_found` döndürmelidir.
- UUID biçiminde olmayan maç kimliği `404` ve `match_not_found` döndürmelidir.
- Süresi dolmuş bir teklif (`status = 'offer'` ve `offer_expires_at <= serverTime`) okuma sırasında aktif teklif sayılmamalıdır; asil yer `mainAvailable` hesabında tutulmuş görünmemeli ve teklif sahibinin `myStatus` alanı `null`, `offerExpiresAt` alanı `null` dönmelidir.
- `GET /api/matches/:id/availability` veritabanında satır silmemeli, güncellememeli veya sıradaki yedeğe teklif açmamalıdır (süre dolumu ve terfi yan etkileri VP-011 kapsamındadır).
- `offer_expires_at` alanı `NULL` olan bir `offer` satırı aktif teklif sayılmamalıdır.
- İptal edilmiş maç için de `GET /api/matches/:id/availability` `200` döndürür; `mainAvailable`, `reserveAvailable`, `myStatus`, `offerExpiresAt` ve `serverTime` alanlarını taşır.
- Bekleyen kayıt sayısı kapasiteyi aşan tutarsız bir test verisi olsa bile `mainAvailable` ve `reserveAvailable` `0` değerinin altına düşmemelidir.

### Ekran

- Maç yüklenirken `Yükleniyor` görünmelidir.
- Maç bulunamazsa (`404`) `Maç bulunamadı` görünmelidir; bağlantı hatası metni veya yer durumu isteği çalıştırılmamalıdır.
- Maç yüklenemezse bağlantı hatasında `Bağlantı kurulamadı. Yeniden deneyin.` ve `Yeniden dene` görünmelidir.
- Yer durumu yüklenirken maçın `Tarih`, `Saat`, `Salon`, `Son ayrılma` ve `Kapasite` bilgi blokları görünür kalmalıdır.
- Yer durumu bağlantı hatasıyla yüklenemezse maçın bilgi blokları görünür kalmalı ve durum alanında `Bağlantı kurulamadı. Yeniden deneyin.` ile `Yeniden dene` görünmelidir.
- Sunucu yer durumu isteğini `401` dışındaki bir nedenle reddederse maçın bilgi blokları görünür kalmalı ve durum alanında `Yer durumu yüklenemedi. Yeniden deneyin.` ile `Yeniden dene` görünmelidir.
- Yer durumu yüklenemezken `Dolu` veya `0 asil yer açık` gibi yanıltıcı bir durum metni görünmemelidir.
- `Yeniden dene` başarılı olunca güncel yer durumu metni görünmelidir.
- İptal edilmiş maç için ekran açıkken `Maç iptal edildi` metni gösterilmeli ve yer durumu hata/teklif metinleri bu metni gölgelememelidir.
- Aktif teklifin kalan süresi ekran açıkken sıfıra ulaşırsa `Kalan süre: 0 dk` veya negatif değer gösterilmemeli ve yer durumu sunucudan yeniden yüklenmelidir.

## Out of scope

- Yaklaşan maç listesi ekranı ve `GET /api/matches` (`specs/phase-1/upcoming-match-list.md`)
- `Katıl`, `Yedek yazıl`, `Ayrıl`, `Kabul et` ve `Reddet` düğmeleri veya mutasyon uç noktaları (VP-009, VP-010, VP-011)
- Süresi dolmuş teklifin veritabanından silinmesi ve sıradaki yedeğe teklif verilmesi (VP-011)
- Maç güncelleme (`specs/phase-1/update-match.md`), maç iptali (`specs/phase-1/cancel-match.md`) ve sahip katılımcı listesi (`specs/phase-1/owner-participant-list.md`) davranışlarının yeniden tanımlanması
- Oturumun uygulama yeniden açılınca sürmesi (VP-003)
- Takip, push bildirimi ve ödeme

## Context / notes

- Backlog: VP-005. Kaynak kararlar: Q-007, Q-008, Q-010, Q-022, Q-027, Q-028, Q-032, Q-035, Q-037, Q-042, Q-046, Q-051, Q-053, Q-056, Q-062, Q-066, Q-067, Q-068.
- **Mevcut `GET /api/matches/:id` ile uyum:** Mevcut `tests/publish-match-api.test.ts`, `tests/update-match-api.test.ts` ve `tests/cancel-match-api.test.ts` testleri `GET /api/matches/:id` yanıtını `{ match }` biçiminde birebir karşılaştırdığı için yer durumu verisi ayrı `GET /api/matches/:id/availability` uç noktasından okunur (`GET /api/matches/:id/participants` düzeniyle aynı).
- **Dosyalar:** `src/app/matches/[id].tsx` → `src/screens/match-detail-screen.tsx`; API istemcisi `src/lib/matches.ts`; sunucu `server/matches.ts`.
- **Süre dolmuş teklif notu:** Okuma tarafında `offer_expires_at > serverTime` koşulu, süresi dolmuş teklifin yer tutmuş gibi görünmemesini sağlar ve `GET` isteğini yan etkisiz bırakır. VP-011 geldiğinde süre dolumunda kaydı çıkarma ve sıradaki yedeğe teklif verme kuralları yazma/süre dolum akışında uygulanır.
- **Tarih/saat gösterimi:** `src/lib/local-time.ts` içindeki `formatDate` ve `formatTime` cihazın yerel saatini kullanır (`5 Ocak 2027`, `19:30`). `InfoBlock` bileşenleri mevcut bilgi bloklarının etiket ayrımını korur (`tests/match-detail-screen.test.ts`).
- **İptal güncellemesi:** `subscribeToMatchUpdates` üzerinden iptal veya düzenleme olayı geldiğinde `MatchInfo` mevcut `match` nesnesini günceller; iptalden sonra `Maç iptal edildi` öncelikli görünür.
- **Fiziksel cihaz kontrolü:** Android’de Expo Go üzerinde bağlantıyla maç detayı açma, büyük yazı, 48 × 48 dp dokunma hedefi ve TalkBack okuma sırası manuel olarak doğrulanır.
