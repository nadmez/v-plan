# Asil yere katılma

## Summary

Giriş yapan ve görünen adı olan oyuncu, başlamamış ve iptal edilmemiş bir maçta boş asil yer varken `Katıl` ile asil kaydını kesinleştirir. Aynı hesabın tekrarı ikinci kayıt açmaz; kayıt sonrası durum listede ve detayda `Asil yerin kesinleşti` olarak kalır.

## Scope

VP-009’un asil katılım bölümüdür: `POST /api/matches/:id/join`, maç detayındaki `Katıl` eylemi, güvenli tekrar, sahip katılımı, son ayrılma saatinden sonra yeni kayıt ve kayıt sonrası yer durumu. Ayrılma `specs/phase-1/leave-match.md`, son asil yer yarışı `specs/phase-1/last-main-spot-race.md` içindedir. Yedek yazılma ve teklif bu spec’in dışındadır.

## Acceptance criteria

### Sunucu — katılım

- `POST /api/matches/:id/join`, görünen adı olan, o maçta aktif kaydı olmayan, başlamamış ve iptal edilmemiş maçta `mainAvailable > 0` iken `201` döndürmelidir.
- İlk başarılı katılımın yanıt gövdesi `GET /api/matches/:id/availability` ile aynı alanları taşımalıdır: `mainAvailable`, `reserveAvailable`, `myStatus`, `offerExpiresAt`, `serverTime`.
- İlk başarılı katılımdan sonra yanıtta `myStatus` `"main"` olmalıdır.
- İlk başarılı katılımdan sonra yanıtta `offerExpiresAt` `null` olmalıdır.
- İlk başarılı katılımdan sonra aynı hesabın `GET /api/matches/:id/availability` yanıtında `myStatus` `"main"` olmalıdır.
- İlk başarılı katılımdan sonra `mainAvailable`, katılımdan önceki değerden `1` eksik olmalıdır.
- İlk başarılı katılım o hesap için o maçta tam bir aktif `main` kaydı oluşturmalıdır.
- İlk başarılı katılımın kesinleşme anı, sonraki sahip listesinde `confirmedAt` olarak görünmelidir.
- Maç sahibi kendi maçına `POST /api/matches/:id/join` ile katılabilmelidir.
- Yayımlama, sahibe otomatik asil kayıt açmamalıdır; sahip katılmadan `GET /api/matches/:id/availability` içinde `myStatus` `null` kalmalıdır.
- Son ayrılma saati geçmiş, maç başlamamış ve asil yer açıkken yeni katılım kabul edilmelidir.
- Son ayrılma saatine tam eşit anda yeni katılım kabul edilmelidir.
- Aktif teklifin tuttuğu asil yer `mainAvailable` hesabına dahil edilmeye devam etmelidir; `mainAvailable === 0` iken katılım asil kayıt oluşturmamalıdır.
- Katılım, aynı maçtaki mevcut yedek veya teklif kayıtlarını silmemeli veya durumlarını değiştirmemelidir.
- Katılımdan sonra `GET /api/matches` ve `GET /api/matches/:id/availability` sözleşmeleri `specs/phase-1/upcoming-match-list.md` ve `specs/phase-1/match-detail.md` içindeki alanları korumalıdır.
- Katılımdan sonra `GET /api/matches/:id` yanıt biçimi `specs/phase-1/publish-match.md` içindeki `match` biçimini değiştirmemelidir.
- Katılım yanıtı e-posta, telefon veya görünen ad içermemelidir.

### Sunucu — güvenli tekrar

- Aynı hesap zaten o maçta `main` kaydı varken `POST /api/matches/:id/join` `200` döndürmelidir.
- Zaten `main` olan hesabın tekrar isteği ikinci kayıt oluşturmamalıdır.
- Zaten `main` olan hesabın tekrar isteğinden sonra `myStatus` `"main"` kalmalıdır.
- Zaten `main` olan hesabın tekrar isteği, ilk kaydın kesinleşme anını değiştirmemelidir.
- Aynı hesabın aynı maça eşzamanlı iki katılım isteğinden sonra o hesap için tek aktif kayıt bulunmalıdır.
- Aynı hesabın eşzamanlı katılım isteklerinin hiçbiri ikinci bir `main`, `reserve` veya `offer` satırı oluşturmamalıdır.

### Ekran — `Katıl`

- Başlamamış, iptal edilmemiş, yer durumu yüklenmiş, `myStatus === null` ve `mainAvailable > 0` olan maç detayında `Katıl` görünmelidir.
- `Katıl`, maç detayında ana eylem olarak ekranın altına yakın durmalıdır.
- Asil yer açıkken (`mainAvailable > 0`) `Yedek yazıl` görünmemelidir.
- `myStatus === null`, `mainAvailable === 0` ve `reserveAvailable > 0` iken `Katıl` görünmemelidir.
- `myStatus === null`, `mainAvailable === 0` ve `reserveAvailable > 0` iken `Yedek yazıl` görünmemelidir.
- `myStatus === null`, `mainAvailable === 0` ve `reserveAvailable === 0` iken durum metni `Dolu` olmalıdır.
- `Dolu` durumunda `Katıl` görünmemelidir.
- `Dolu` durumunda `Yedek yazıl` görünmemelidir.
- Maç sahibi, kendi başlamamış ve iptal edilmemiş maçında asil yer açıkken `Katıl` görmelidir.
- Son ayrılma saati geçmiş, maç başlamamış, oyuncu kayıtsız ve asil yer açıkken `Katıl` görünmelidir.
- Son ayrılma saati geçmiş yeni katılımda, detaydaki `Son ayrılma` bilgi bloğunun dışında ek bir uyarı metni görünmemelidir.
- `Katıl` başarılı olunca detayda `Asil yerin kesinleşti` görünmelidir.
- `Katıl` başarılı olunca `Katıl` görünmemelidir.
- `Katıl` başarılı olduktan sonra `Yaklaşan maçlar` listesine dönülünce ilgili kartta `Asil yerin kesinleşti` görünmelidir.
- `Katıl` başarılı olduktan sonra `GET /api/matches` içinde o maç için `myStatus` `"main"` olmalıdır.
- Ayrılmış oyuncu, asil yer açıksa ve maç başlamamışsa yeniden `Katıl` görebilmelidir.
- Ayrılmış oyuncunun yeniden başarılı katılımından sonra detayda `Asil yerin kesinleşti` görünmelidir.
- `Katıl` dokunma hedefi en az 48 × 48 dp olmalıdır.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.
- Maç sahibi katıldıktan sonra `Katılımcılar` bölümünde kendi görünen adı `Asil` grubunda görünmelidir.

## Edge cases and error handling

### Sunucu

- Oturum yoksa `POST /api/matches/:id/join` `401` döndürmelidir.
- Bilinmeyen maç kimliği `404` ve `{ "error": "match_not_found" }` döndürmelidir.
- UUID biçiminde olmayan maç kimliği `404` ve `{ "error": "match_not_found" }` döndürmelidir.
- Görünen adı olmayan hesap `409` ve `{ "error": "display_name_required" }` almalıdır.
- `display_name_required` yanıtından sonra o hesap için kayıt oluşmamalıdır.
- İptal edilmiş maça katılım `409` ve `{ "error": "match_canceled" }` döndürmelidir.
- `match_canceled` yanıtından sonra yeni kayıt oluşmamalıdır.
- İptal edilmiş maçta mevcut kayıtlar durmalıdır.
- Maç sunucu saatine göre başladıysa (`startsAt <= serverTime`) katılım `409` ve `{ "error": "match_started" }` döndürmelidir.
- Başlangıç anına tam eşit anda katılım `409` ve `{ "error": "match_started" }` döndürmelidir.
- `match_started` yanıtından sonra yeni kayıt oluşmamalıdır.
- `mainAvailable === 0` iken katılım `409` ve `{ "error": "main_full" }` döndürmelidir.
- `main_full` yanıtından sonra istek sahibi asil, yedek veya teklif kaydı almamalıdır.
- Asil yer dolu ve yedek yeri açıkken gelen katılım da `409` ve `{ "error": "main_full" }` döndürmelidir; oyuncu yedeğe yazılmamalıdır.
- Hesap o maçta `reserve` kaydı varken katılım `409` ve `{ "error": "already_registered" }` döndürmelidir.
- Hesap o maçta süresi dolmamış `offer` kaydı varken katılım `409` ve `{ "error": "already_registered" }` döndürmelidir.
- `already_registered` yanıtından sonra mevcut kayıt durumu değişmemelidir.
- Reddedilen katılım isteği `GET /api/matches/:id/availability` sözleşmesini bozmamalıdır.
- Hata gövdesi `{ "error": "<kod>" }` biçiminde olmalıdır.

### Ekran

- Maç iptal edilmişse `Katıl` görünmemelidir.
- Maç iptal edilmişse detay `Maç iptal edildi` göstermeye devam etmelidir.
- Maç başlamışsa `Katıl` görünmemelidir.
- Maç başlamışsa detay `Maç başladı` göstermelidir.
- `myStatus === "main"` iken `Katıl` görünmemelidir.
- `myStatus === "reserve"` iken `Katıl` görünmemelidir.
- `myStatus === "offer"` iken `Katıl` görünmemelidir.
- Yer durumu yüklenirken `Katıl` görünmemelidir.
- Yer durumu yüklenemezken `Katıl` görünmemelidir.
- `Katıl` isteği sürerken ikinci bir katılım isteği gönderilememelidir.
- Katılım sırasında bağlantı kurulamazsa `Bağlantı kurulamadı. Yeniden deneyin.` görünmelidir.
- Bağlantı hatasından sonra `Asil yerin kesinleşti` görünmemelidir.
- Bağlantı hatasından sonra katılım yeniden denenebilmelidir.
- Sunucu `main_full` döndürürse `Asil yer kalmadı.` görünmelidir.
- `main_full` sonrasında detay `Asil yerin kesinleşti` göstermemelidir.
- `main_full` sonrasında yer durumu sunucudan yeniden yüklenmelidir.
- Sunucu `match_canceled` döndürürse `Maç iptal edildi` görünmelidir.
- Sunucu `match_started` döndürürse `Maç başladı` görünmelidir.
- Sunucu `display_name_required` döndürürse `Görünen ad gerekli.` görünmelidir.
- Sunucu katılımı başka bir nedenle reddederse `Maça katılınamadı. Yeniden deneyin.` görünmelidir.
- Başarısız katılımdan sonra oyuncu kayıtsız kalmalıdır.
- `POST /api/matches/:id/join` `401` döndürürse istemci oturum belirtecini bırakmalı ve `/` adresine yönlendirilmelidir.
- Oturum yokken `/matches/<id>` açıldığında `Katıl` gösterilmemeli ve kullanıcı `/` adresine yönlendirilmelidir.

## Out of scope

- `Ayrıl`, ayrılma onayı ve son ayrılma saati sonrası ayrılma (`specs/phase-1/leave-match.md`)
- Son boş asil yer için eşzamanlı iki farklı hesabın yarışı (`specs/phase-1/last-main-spot-race.md`)
- `Yedek yazıl` eylemi, yedek kaydı ve yedekten ayrılma (VP-010)
- Asil yer teklifi, `Kabul et` / `Reddet`, teklif süresi ve yedekten asile geçiş (VP-011)
- Asil yer açılınca yedeğe teklif verilmesi ve yerin teklif süresince tutulması (VP-011)
- `GET /api/matches` ve `GET /api/matches/:id/availability` sözleşmelerinin yeniden tanımlanması
- Maç yayımlama, güncelleme, iptal ve sahip katılımcı listesi davranışlarının yeniden tanımlanması
- Takip, push bildirimi ve ödeme

## Context / notes

- Backlog: VP-009. Kaynak kararlar: Q-002, Q-008, Q-010, Q-022, Q-023, Q-025, Q-032, Q-035, Q-036, Q-037, Q-052, Q-053, Q-054, Q-056, Q-062, Q-066, Q-070, Q-072, Q-074.
- **Uç nokta sözleşmesi:** Testler `POST /api/matches/:id/join` kullanır. Gövde gerekmez. İlk kayıt `201`, aynı hesabın zaten `main` olduğu tekrar `200` döner. Başarı gövdesi yer durumu alanlarını taşır. Hata gövdesi `{ "error": "<kod>" }` biçimindedir; `401` için testler yalnızca durum koduna bakar.
- **Hata kodları:** `match_not_found` (`404`), `display_name_required` (`409`), `match_canceled` (`409`), `match_started` (`409`), `main_full` (`409`), `already_registered` (`409`).
- **Saat:** “Başladı”, son ayrılma ve kayıt kabulü sunucu saatine göredir. `şimdi >= startsAt` ise maç başlamıştır. Son ayrılma saati geçmiş olsa da maç başlamadıysa yeni katılım açıktır (Q-025, Q-070). Cihaz yerel saati gösterim içindir.
- **Kapasite:** `mainAvailable`, mevcut `GET /api/matches/:id/availability` kuralıyla hesaplanır: `max(0, 12 - asilSayısı - aktifTeklifSayısı)`. Asil yer varken yedek sunulmaz (Q-023). Asil dolu ve yedek açıkken VP-009 `Yedek yazıl` göstermez; bu eylem VP-010’dadır.
- **Mevcut ekran:** `src/screens/match-detail-screen.jsx` bilgi blokları, yer durumu, sahip düzenleme/iptal ve katılımcı listesini gösterir. `Katıl` ve `Ayrıl` henüz yoktur. İptal onayı Paper penceresinde `Vazgeç` kullanır. İstemci istekleri `src/lib/matches.js`, sunucu `server/matches.js` içindedir.
- **Testler:** Vitest dosyaları `tests/**/*.test.js` ve `tests/**/*.test.jsx` konumundadır. Komut `pnpm test`; tek dosya `pnpm exec vitest run tests/<file>.test.js`. `pnpm test` öncesi `pnpm db:start` `PostgreSQL ready` yazmış olmalıdır. Kayıt hazırlığı için `tests/helpers/registrations.js` kullanılabilir. Proje `master-js` üzerindedir; `.js` / `.jsx` dosyaları kullanılır.
- **Ayrılma sonrası yeniden katılım:** Q-052. Ayrılma davranışı `specs/phase-1/leave-match.md` içindedir; bu spec yalnızca yer açık ve maç başlamamışken yeniden `Katıl` görülebildiğini ister.
- **Fiziksel cihaz kontrolü:** Android’de Expo Go ile boş asil yere `Katıl`, durumun `Asil yerin kesinleşti` kalması, sahip katılımı, son ayrılma sonrası ek uyarısız katılım, `Dolu` durumunda `Katıl` gizlenmesi, 48 × 48 dp ve TalkBack manuel doğrulanır.
