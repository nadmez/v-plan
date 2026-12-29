# Maçtan ayrılma

## Summary

Asil kaydı olan oyuncu, son ayrılma saatine kadar ayrı bir onayla `Ayrıl` diyerek yerini bırakır. Onayı kapatmak bir şey yapmaz; başarılı ayrılmadan sonra oyuncu kayıtsız kalır ve yer açıksa yeniden katılabilir.

## Scope

VP-009’un ayrılma bölümüdür: `POST /api/matches/:id/leave`, detaydaki `Ayrıl` eylemi ve onay penceresi, son ayrılma saati, başlamış ve iptal edilmiş maç, kaydı olmayan hesabın tekrar isteği. Asil katılım `specs/phase-1/join-main-spot.md` içindedir. Yedekten ayrılma ve teklif yanıtları bu spec’in dışındadır.

## Acceptance criteria

### Sunucu — ayrılma

- `POST /api/matches/:id/leave`, o maçta `main` kaydı olan hesap için, maç iptal edilmemiş, başlamamış ve sunucu saati `leaveDeadline` değerinden sonra değilken `200` döndürmelidir.
- Başarılı ayrılma yanıt gövdesi `GET /api/matches/:id/availability` ile aynı alanları taşımalıdır: `mainAvailable`, `reserveAvailable`, `myStatus`, `offerExpiresAt`, `serverTime`.
- Başarılı ayrılmadan sonra yanıtta `myStatus` `null` olmalıdır.
- Başarılı ayrılmadan sonra yanıtta `offerExpiresAt` `null` olmalıdır.
- Başarılı ayrılmadan sonra aynı hesabın `GET /api/matches/:id/availability` yanıtında `myStatus` `null` olmalıdır.
- Başarılı ayrılmadan sonra o hesabın o maçta aktif kaydı kalmamalıdır.
- Maçta yedek ve aktif teklif yokken başarılı ayrılmadan sonra `mainAvailable`, ayrılmadan önceki değerden `1` fazla olmalıdır.
- Sunucu saati `leaveDeadline` değerine tam eşitken asil oyuncunun ayrılması kabul edilmelidir.
- Maç sahibi kendi maçındaki asil kaydından ayrılabilmelidir.
- Ayrılmadan sonra `GET /api/matches` ve `GET /api/matches/:id/availability` sözleşmeleri `specs/phase-1/upcoming-match-list.md` ve `specs/phase-1/match-detail.md` içindeki alanları korumalıdır.
- Ayrılmadan sonra `GET /api/matches/:id` yanıt biçimi değişmemelidir.
- Ayrılma yanıtı e-posta, telefon veya görünen ad içermemelidir.
- Ayrılma, aynı maçtaki başka hesapların kayıtlarını silmemeli veya durumlarını değiştirmemelidir.

### Sunucu — kaydı olmayan hesap

- O maçta aktif kaydı olmayan hesabın `POST /api/matches/:id/leave` isteği `200` döndürmelidir.
- Kaydı olmayan hesabın ayrılma isteğinden sonra yanıtta `myStatus` `null` olmalıdır.
- Kaydı olmayan hesabın ayrılma isteği yeni kayıt oluşturmamalıdır.
- Kaydı olmayan hesabın ayrılma isteği önceki bir kaydı geri getirmemelidir.
- Başarılı ayrılmadan sonra yanıtı kaybolmuş tekrar `POST /api/matches/:id/leave` isteği `200` döndürmeli ve oyuncu kayıtsız kalmalıdır.
- Kaydı olmayan hesabın ayrılma isteği, maç iptal edilmiş olsa da `200` döndürmeli ve kayıt oluşturmamalıdır.
- Kaydı olmayan hesabın ayrılma isteği, son ayrılma saati geçmiş olsa da `200` döndürmeli ve kayıt oluşturmamalıdır.
- Kaydı olmayan hesabın ayrılma isteği, maç başlamış olsa da `200` döndürmeli ve kayıt oluşturmamalıdır.

### Ekran — `Ayrıl` ve onay

- Başlamamış, iptal edilmemiş, `myStatus === "main"` olan ve sunucu saati `leaveDeadline` değerinden sonra olmayan oyuncu detayda `Ayrıl` görmelidir.
- `Ayrıl`, maç detayında ekranın altına yakın durmalıdır.
- `Ayrıl` bir onay penceresi açmalı ve bu aşamada ayrılma isteği göndermemelidir.
- Onay penceresi `Maçtan ayrılınsın mı?` başlığını göstermelidir.
- Onay penceresi `Vazgeç` eylemini sunmalıdır.
- Onay penceresi `Evet, ayrıl` eylemini sunmalıdır.
- `Evet, ayrıl` başarılı olunca detayda `Asil yerin kesinleşti` görünmemelidir.
- `Evet, ayrıl` başarılı olunca, asil yer açıksa ve maç başlamamışsa `Katıl` görünmelidir.
- `Evet, ayrıl` başarılı olduktan sonra `Yaklaşan maçlar` listesine dönülünce ilgili kartta `Asil yerin kesinleşti` görünmemelidir.
- Maç sahibi kendi asil kaydı için `Ayrıl` görebilmelidir.
- Son ayrılma saati geçmiş, maç başlamamış ve `myStatus === "main"` iken `Ayrıl` görünür ama pasif (`disabled`) olmalıdır.
- Son ayrılma saati geçmiş ve `myStatus === "main"` iken `Son ayrılma saati geçti` metni görünmelidir.
- Son ayrılma saatine tam eşit anda `Ayrıl` etkin kalmalıdır.
- Son ayrılma saatine tam eşit anda `Son ayrılma saati geçti` görünmemelidir.
- `Ayrıl`, `Vazgeç` ve `Evet, ayrıl` dokunma hedefleri en az 48 × 48 dp olmalıdır.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.
- Maç sahibi ayrıldıktan sonra `Katılımcılar` bölümündeki `Asil` grubunda o oyuncunun görünen adı kalmamalıdır.

## Edge cases and error handling

### Sunucu

- Oturum yoksa `POST /api/matches/:id/leave` `401` döndürmelidir.
- Bilinmeyen maç kimliği `404` ve `{ "error": "match_not_found" }` döndürmelidir.
- UUID biçiminde olmayan maç kimliği `404` ve `{ "error": "match_not_found" }` döndürmelidir.
- İptal edilmiş maçta `main` kaydı olan hesabın ayrılması `409` ve `{ "error": "match_canceled" }` döndürmelidir.
- `match_canceled` yanıtından sonra mevcut kayıt durmalıdır.
- İptal edilmiş maçta `main` kaydı dururken sahip listesi aynı kaydı döndürmeye devam etmelidir.
- Sunucu saati `leaveDeadline` değerinden sonraysa ve maç başlamamışsa asil oyuncunun ayrılması `409` ve `{ "error": "leave_deadline_passed" }` döndürmelidir.
- `leave_deadline_passed` yanıtından sonra asil kayıt durmalıdır.
- Maç sunucu saatine göre başladıysa asil oyuncunun ayrılması `409` ve `{ "error": "match_started" }` döndürmelidir.
- Başlangıç anına tam eşit anda ayrılma `409` ve `{ "error": "match_started" }` döndürmelidir.
- `match_started` yanıtından sonra asil kayıt durmalıdır.
- Hata gövdesi `{ "error": "<kod>" }` biçiminde olmalıdır.
- Reddedilen ayrılma `GET /api/matches/:id/availability` sözleşmesini bozmamalıdır.

### Ekran

- `Vazgeç` pencereyi kapatmalı, istek göndermemeli ve kaydı değiştirmemelidir.
- Pencere dışına dokunarak veya pencereyi kapatarak çıkmak istek göndermemeli ve kaydı değiştirmemelidir.
- `myStatus === null` iken `Ayrıl` görünmemelidir.
- Maç iptal edilmişse `Ayrıl` görünmemelidir.
- Maç iptal edilmişse detay `Maç iptal edildi` göstermeye devam etmelidir.
- Maç iptal edilmiş ve izleyen hesap sahibiyse mevcut `Katılımcılar` kayıtları görünür kalmalıdır.
- Maç başlamışsa `Ayrıl` görünmemelidir.
- Maç başlamışsa detay `Maç başladı` göstermelidir.
- Pasif `Ayrıl` dokunuşu onay penceresi açmamalı ve ayrılma isteği göndermemelidir.
- Ayrılma isteği sürerken ikinci bir ayrılma isteği gönderilememelidir.
- Ayrılma sırasında bağlantı kurulamazsa `Bağlantı kurulamadı. Yeniden deneyin.` görünmelidir.
- Bağlantı hatasından sonra oyuncu kayıtlı görünmeye devam etmelidir.
- Bağlantı hatasından sonra ayrılma yeniden denenebilmelidir.
- Sunucu `leave_deadline_passed` döndürürse `Son ayrılma saati geçti` görünmelidir.
- `leave_deadline_passed` sonrasında `Asil yerin kesinleşti` görünmeye devam etmelidir.
- Sunucu `match_canceled` döndürürse `Maç iptal edildi` görünmelidir.
- Sunucu `match_started` döndürürse `Maç başladı` görünmelidir.
- Sunucu ayrılmayı başka bir nedenle reddederse `Maçtan ayrılınamadı. Yeniden deneyin.` görünmelidir.
- Başarısız ayrılmadan sonra kayıt durmalıdır.
- `POST /api/matches/:id/leave` `401` döndürürse istemci oturum belirtecini bırakmalı ve `/` adresine yönlendirilmelidir.

## Out of scope

- Asil yere `Katıl` ve katılım tekrarı (`specs/phase-1/join-main-spot.md`)
- Son boş asil yer yarışı (`specs/phase-1/last-main-spot-race.md`)
- Yedek kayıttan ayrılma ve yedek için `Ayrıl` (VP-010)
- Teklif sahibinin `Kabul et` / `Reddet` eylemleri (VP-011)
- Asil yer açılınca yedeğe teklif verilmesi, yerin tutulması ve teklif süresi (VP-011)
- İptali geri alma
- Takip, push bildirimi ve ödeme

## Context / notes

- Backlog: VP-009. Kaynak kararlar: Q-020, Q-025, Q-032, Q-035, Q-040, Q-051, Q-052, Q-055, Q-056, Q-069, Q-077, Q-078, Q-079.
- **Uç nokta sözleşmesi:** Testler `POST /api/matches/:id/leave` kullanır. Gövde gerekmez. Başarılı ayrılma ve kaydı olmayan hesabın isteği `200` döner (Q-079). Başarı gövdesi yer durumu alanlarını taşır. Hata gövdesi `{ "error": "<kod>" }` biçimindedir; `401` için testler yalnızca durum koduna bakar.
- **Hata kodları:** `match_not_found` (`404`), `match_canceled` (`409`), `leave_deadline_passed` (`409`), `match_started` (`409`).
- **Son ayrılma anı:** Q-077 gereği `şimdi == leaveDeadline` iken ayrılma açıktır; kapanış yalnızca `şimdi > leaveDeadline` olduğunda başlar. Q-069 gereği sınır geçtikten ve maç başlamadan önce kayıtlı asil oyuncu pasif `Ayrıl` ve `Son ayrılma saati geçti` görür.
- **İptal:** Q-078 gereği iptal edilmiş maçtan ayrılma reddedilir, kayıtlar sahibine görünür kalır, `Ayrıl` gösterilmez, detay `Maç iptal edildi` gösterir.
- **Onay penceresi:** Mevcut iptal penceresi gibi React Native Paper kullanır. Başlık `Maçtan ayrılınsın mı?`, kapatma `Vazgeç`, onay `Evet, ayrıl` olur. Ayrılma geri alınabilir olduğu için iptaldeki `Bu işlem geri alınamaz.` metni kullanılmaz. Testler `Vazgeç` ile kapanınca istek gitmediğini ve `Evet, ayrıl` sonrasında kaydın kalktığını doğrular.
- **Kaydı olmayan tekrar:** Q-079, aktif kayıt yokken gelen ayrılmayı zaten ayrılmış sayar. Bu kural iptal, başlamış maç ve son ayrılma sınırından sonra gelen kayıtsız tekrar için de geçerlidir; Q-078 yalnızca kayıtlı oyuncunun iptal edilmiş maçtan ayrılmasını reddeder.
- **Yedek ve teklif:** Q-040 yedekte ayrılma sınırını tanımlar; yedekten ayrılma VP-010’dadır. Bu spec asil kayıttan ayrılmayı kapsar. Yedek kaydı varken asil ayrılırsa açılan yerin teklifle tutulması VP-011’dedir; VP-009 kabulü, yedek ve aktif teklif yokken boşalan asil yerin yeniden katılıma açılmasıdır (Q-054).
- **Saat:** Ayrılma sınırı ve “maç başladı” sunucu saatine göredir. `şimdi >= startsAt` ise maç başlamıştır; başlamış maçta ayrılma kapalıdır (Q-056).
- **Mevcut ekran:** `src/screens/match-detail-screen.jsx`. İptal onayı `Vazgeç` kullanır. İstemci `src/lib/matches.js`, sunucu `server/matches.js`.
- **Testler:** `tests/**/*.test.js` ve `tests/**/*.test.jsx`. Komut `pnpm test`. `pnpm test` öncesi `pnpm db:start` gerekir. Proje `master-js` üzerindedir.
- **Fiziksel cihaz kontrolü:** Android’de Expo Go ile `Ayrıl` onayı, `Vazgeç` ile kaydın durması, son ayrılma anında ayrılabilme, sınır geçince pasif `Ayrıl` ve `Son ayrılma saati geçti`, iptal edilmiş maçta `Ayrıl` gizlenmesi, 48 × 48 dp ve TalkBack manuel doğrulanır.
