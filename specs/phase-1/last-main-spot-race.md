# Son asil yer yarışı

## Summary

Son boş asil yere iki geçerli katılım isteği yarışınca sunucu yeri yalnızca bir oyuncuya verir. Kaybeden oyuncu asil olmaz ve habersiz yedeğe yazılmaz; kapasite aşılmaz.

## Scope

VP-009’un son asil yer yarışı bölümüdür: iki farklı hesabın aynı son asil yer için eşzamanlı `POST /api/matches/:id/join` istekleri ve bu yarışın gözlenebilir sonucu. Tek hesaplı katılım ve tekrar `specs/phase-1/join-main-spot.md`, ayrılma `specs/phase-1/leave-match.md` içindedir. Son yedek yer yarışı VP-010’dadır.

## Acceptance criteria

### Sunucu

- Maçta tam bir asil yer açıkken (`mainAvailable === 1`) iki farklı uygun hesap eşzamanlı `POST /api/matches/:id/join` gönderirse tam olarak bir yanıt `201` olmalıdır.
- Aynı yarışta diğer yanıt `409` ve `{ "error": "main_full" }` olmalıdır.
- Yarıştan sonra `201` alan hesabın `GET /api/matches/:id/availability` yanıtında `myStatus` `"main"` olmalıdır.
- Yarıştan sonra `main_full` alan hesabın `GET /api/matches/:id/availability` yanıtında `myStatus` `null` olmalıdır.
- Yarıştan sonra maçtaki aktif `main` kayıt sayısı `12` olmalıdır.
- Yarıştan sonra `mainAvailable` `0` olmalıdır.
- Yarıştan sonra kaybeden hesap için `reserve` kaydı oluşmamalıdır.
- Yarıştan sonra kaybeden hesap için `offer` kaydı oluşmamalıdır.
- Yarıştan sonra kaybeden hesap o maçta hiç aktif kayıt taşımamalıdır.
- Yarış, yedek yerleri boş olsa bile kaybedeni yedeğe yazmamalıdır.
- Yarıştan sonra `GET /api/matches/:id/availability` kazanan için `myStatus` `"main"`, kaybeden için `myStatus` `null` döndürmelidir.
- Yarıştan sonra `GET /api/matches` sözleşmesi `specs/phase-1/upcoming-match-list.md` alanlarını korumalıdır.
- Yarıştan sonra `GET /api/matches/:id` yanıt biçimi değişmemelidir.
- Kazanan, isteğin sunucuda kaydının kesinleştiği hesaptır; telefon dokunma zamanı sonucu belirlememelidir.
- İsteklerin sunucuya varış sırası, testin kazanan hesabı önceden bilmesini gerektirmemelidir.
- Yarış yanıtları e-posta, telefon veya görünen ad içermemelidir.
- Hata gövdesi `{ "error": "<kod>" }` biçiminde olmalıdır.

### Ekran

- Kaybeden oyuncunun detayı, `main_full` sonrasında `Asil yerin kesinleşti` göstermemelidir.
- Kaybeden oyuncunun detayı, `main_full` sonrasında `Asil yer kalmadı.` göstermelidir.
- Kaybeden oyuncunun yer durumu, `main_full` sonrasında sunucudan yeniden yüklenmelidir.
- Yeniden yüklemeden sonra kaybeden oyuncu, yedek yeri açıksa `Asil dolu · <N> yedek yer açık` görmelidir.
- Yeniden yüklemeden sonra kaybeden oyuncu, asil ve yedek birlikte doluysa `Dolu` görmelidir.
- Yeniden yüklemeden sonra kaybeden oyuncuda `Katıl` görünmemelidir.
- Yeniden yüklemeden sonra kaybeden oyuncuda `Yedek yazıl` görünmemelidir.
- Kazanan oyuncunun detayı `Asil yerin kesinleşti` göstermelidir.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.

## Edge cases and error handling

### Sunucu

- Yarışan hesaplardan birinin oturumu yoksa o istek `401` almalıdır; diğer uygun istek boş yeri alabilmelidir.
- Yarışan hesaplardan birinin görünen adı yoksa o istek `409` ve `{ "error": "display_name_required" }` almalıdır; diğer uygun istek boş yeri alabilmelidir.
- Yarış sırasında maç iptal edilirse iptal edilmiş maça giden katılım `409` ve `{ "error": "match_canceled" }` almalıdır; yeni asil kayıt oluşmamalıdır.
- Yarış sırasında maç başlarsa başlamış maça giden katılım `409` ve `{ "error": "match_started" }` almalıdır; yeni asil kayıt oluşmamalıdır.
- Son yer yarışından sonra üçüncü bir uygun hesabın katılımı `409` ve `{ "error": "main_full" }` almalıdır.
- Son yer yarışından sonra `main_full` alan hesap yedek veya teklif kaydı almamalıdır.
- Aynı hesabın eşzamanlı tekrarları bu spec’in konusu değildir; tek hesap kuralı `specs/phase-1/join-main-spot.md` içindedir.
- Bilinmeyen veya UUID biçiminde olmayan maç kimliği `404` ve `{ "error": "match_not_found" }` döndürmelidir.

### Ekran

- `main_full` sonrasında kaybeden oyuncu yedek listesine yazılmış gibi `Yedek listesindesin` görmemelidir.
- `main_full` yanıtı `401` değilse istemci oturumu kapatmamalıdır.
- Kazanan oyuncunun listesine dönülünce ilgili kartta `Asil yerin kesinleşti` görünmelidir.
- Kaybeden oyuncunun listesine dönülünce ilgili kartta `Asil yerin kesinleşti` görünmemelidir.

## Out of scope

- Tek oyuncunun asil katılımı, tekrar isteği ve `Katıl` yerleşimi (`specs/phase-1/join-main-spot.md`)
- `Ayrıl` ve son ayrılma saati (`specs/phase-1/leave-match.md`)
- Son boş yedek yer yarışı (VP-010)
- `Yedek yazıl` eyleminin sunulması (VP-010)
- Asil yer teklifi, yer tutma ve teklif kabulü (VP-011)
- İstemci tarafında kilit, kuyruk veya iyimser yer ayırma
- Takip, push bildirimi ve ödeme

## Context / notes

- Backlog: VP-009. Kaynak kararlar: Q-002, Q-023, Q-032, Q-053, Q-054, Q-066.
- **Uç nokta sözleşmesi:** Yarış testleri iki farklı oturumla eşzamanlı `POST /api/matches/:id/join` gönderir. Yol ve hata kodları `specs/phase-1/join-main-spot.md` ile aynıdır. Kazanan `201` ve `myStatus: "main"` alır; kaybeden `409` ve `{ "error": "main_full" }` alır.
- **Sıra:** Q-002 gereği yer, uygun olan ve sunucuda kaydı ilk kesinleşen oyuncuya verilir. Organizatör onayı yoktur. Test, hangi hesabın kazanacağını önceden sabitlemez; yalnızca tek kazanan, tek kayıt ve kaybedenin yedeğe yazılmadığını doğrular.
- **Uygunluk:** Yarıştaki her iki hesap da görünen adı olan, o maçta kaydı olmayan, başlamamış ve iptal edilmemiş maça katılan hesaplardır. Son yer, örneğin 11 asil kayıtla hazırlanabilir; kayıt hazırlığı `tests/helpers/registrations.js` ile yapılabilir.
- **Kanıt:** Aşama 4 çıkış kanıtı, son asil yer yarışında kapasitenin aşılmamasını gerçek test PostgreSQL’i ve ayrı bağlantılarla ister. Bu spec kilit komutu veya tablo tasarımını kabul ölçütü yapmaz; gözlenen kayıt sayısı, durum kodları ve `myStatus` yeterlidir.
- **Yedek:** Kaybeden, yedek yeri açık olsa bile VP-009’da `Yedek yazıl` görmez. Ayrı yedek yazılma VP-010’dadır.
- **Testler:** `tests/**/*.test.js`. Komut `pnpm test`. `pnpm test` öncesi `pnpm db:start` `PostgreSQL ready` yazmış olmalıdır. Eşzamanlı bağlantı örneği mevcut PostgreSQL testlerindedir. Proje `master-js` üzerindedir; TypeScript veya `.ts` test varsayılmaz.
- **Fiziksel cihaz kontrolü:** İki deneme hesabıyla son asil yerin tek oyuncuda kalması, kaybedenin `Asil yerin kesinleşti` görmemesi ve kapasitenin aşılmaması fiziksel Android’de manuel denenebilir; otomatik kabul Vitest iledir.
