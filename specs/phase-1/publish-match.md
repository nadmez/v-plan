# Maç yayımlama: sunucu ve maç verisi sözleşmesi

## Summary

Giriş yapan her hesap sunucuda ücretsiz bir voleybol maçı yayımlayabilir ve yayımlanan maç kimliğiyle okunabilir. Aynı yayımlama isteğinin tekrarı ikinci maç oluşturmaz.

## Scope

VP-004’ün sunucu bölümüdür: maç oluşturma, tek maçı okuma ve sonraki spec’lerin paylaştığı `match` veri biçimi. Form ve detay ekranı `specs/phase-1/publish-match-form.md` içindedir.

## Acceptance criteria

### Yayımlama

- `POST /api/matches`, geçerli `requestId`, `venue`, `startsAt` ve `leaveDeadline` ile `201` ve `{ "match": ... }` döndürmelidir.
- Dönen `match` şu alanları taşımalıdır: `id`, `venue`, `startsAt`, `leaveDeadline`, `mainCapacity`, `reserveCapacity`, `canceledAt`, `isOwner`.
- Yeni maçta `mainCapacity` `12`, `reserveCapacity` `2` olmalıdır.
- Yeni maçta `canceledAt` `null`, yayımlayan için `isOwner` `true` olmalıdır.
- `venue` başı ve sonu kırpılmış olarak dönmelidir.
- `startsAt` ve `leaveDeadline`, gönderilen değerlerle aynı anı gösteren ISO-8601 metinleri olmalıdır.
- Ek bir rol veya onay olmadan, giriş yapan herhangi bir hesap yayımlayabilmelidir.
- Yayımlama yer ayırmamalıdır; yanıt yayımlayanı katılımcı olarak göstermemelidir.
- Aynı hesap, aynı salon ve başlangıç için farklı `requestId` değerleriyle iki ayrı maç yayımlayabilmelidir.

### Tekrarlanan istek

- Aynı hesap aynı `requestId` ile yeniden istek gönderirse yanıt `200` ve ilk maç olmalıdır.
- Tekrarlanan istekte diğer alanlar farklı olsa bile ilk maç değişmemelidir.
- Tekrarlanan istek ikinci maç satırı oluşturmamalıdır.
- Aynı hesabın aynı `requestId` ile eşzamanlı isteklerinin tümü aynı maç kimliğini döndürmelidir.
- Aynı hesabın aynı `requestId` ile eşzamanlı isteklerinden sonra veritabanında tek maç bulunmalıdır.
- Başka bir hesabın aynı `requestId` ile isteği `201` ve ayrı bir maç döndürmelidir.

### Okuma

- `GET /api/matches/:id`, giriş yapan sahibine `200` ve `isOwner: true` ile maçı döndürmelidir.
- `GET /api/matches/:id`, giriş yapan başka bir hesaba `200` ve `isOwner: false` ile aynı maçı döndürmelidir.
- `POST` ve `GET` yanıtları maç sahibinin e-postasını içermemelidir.

## Edge cases and error handling

- Oturum yoksa `POST /api/matches` `401` döndürmelidir.
- Oturum yoksa `GET /api/matches/:id` `401` döndürmelidir.
- `requestId` eksikse veya UUID değilse `400` ve `request_id_invalid` dönmelidir.
- `venue` eksikse, metin değilse, boşsa veya yalnızca boşluksa `400` ve `venue_required` dönmelidir.
- `startsAt` eksikse veya geçerli bir zaman değilse `400` ve `starts_at_invalid` dönmelidir.
- `startsAt` saat dilimi içermiyorsa (`2027-01-05T19:30:00`) `400` ve `starts_at_invalid` dönmelidir.
- `startsAt` sunucu saatine göre gelecekte değilse `400` ve `starts_at_not_future` dönmelidir.
- `leaveDeadline` eksikse veya geçerli bir zaman değilse `400` ve `leave_deadline_invalid` dönmelidir.
- `leaveDeadline` saat dilimi içermiyorsa `400` ve `leave_deadline_invalid` dönmelidir.
- `leaveDeadline` başlangıçtan sonraysa `400` ve `leave_deadline_not_before_start` dönmelidir.
- `leaveDeadline` başlangıca eşitse `400` ve `leave_deadline_not_before_start` dönmelidir.
- Başlangıç gelecekteyse geçmiş bir `leaveDeadline` kabul edilmelidir.
- `Z` ile ve açık farkla (`+03:00`) yazılmış zamanlar kabul edilmelidir.
- Reddedilen istek maç oluşturmamalıdır.
- Gövdede farklı kapasite değerleri gönderilse bile maç `12` asil ve `2` yedek kapasiteyle oluşmalıdır.
- Bilinmeyen maç kimliği `404` ve `match_not_found` döndürmelidir.
- UUID biçiminde olmayan maç kimliği `404` ve `match_not_found` döndürmelidir.

## Out of scope

- Yayımlama formu ve detay ekranı
- Maç listesi, katılım, yedek ve teklif (Aşama 4)
- Katılımcı listesi, güncelleme ve iptal uç noktaları
- Salon için uzunluk kuralı
- Takip, bildirim ve ödeme

## Context / notes

- Backlog: VP-004. Kaynak kararlar: Q-003, Q-008, Q-009, Q-019, Q-022, Q-035, Q-036, Q-050.
- Ortak `match` biçimi: `{ id: string, venue: string, startsAt: string, leaveDeadline: string, mainCapacity: 12, reserveCapacity: 2, canceledAt: string | null, isOwner: boolean }`.
- **Q-035’in uygulanışı:** Cihaz, kullanıcının seçtiği yerel tarih ve saatten bir an üretir, bunu saat dilimiyle gönderir ve yerel saatle gösterir. Sunucu anı saklar ve karşılaştırır. “Gelecekte” ve “başladı” için sunucu kendi saatini kullanır; `şimdi >= startsAt` ise maç başlamıştır.
- Oturum, `Authorization` başlığı, hata gövdesi ve migrasyon düzeni `specs/phase-1/display-name.md` içindedir. Hata gövdesi `{ "error": "<kod>" }` biçimindedir; `401` için testler yalnızca durum koduna bakar.
- `server/db/schema.sql` içine eklenecek tablo: `match(id uuid PRIMARY KEY, owner_id, request_id uuid, venue, starts_at timestamptz, leave_deadline timestamptz, canceled_at timestamptz NULL, created_at, UNIQUE(owner_id, request_id))`. `owner_id`, `"user"(id)` değerini gösterir.
- Her hata testi tek bir geçersiz alan kullanır. Birden çok alan geçersizken hangi kodun döneceği sabitlenmedi.
- Testler `pnpm test` ile gerçek `vplan_test` veritabanında çalışır, kendi hesaplarını benzersiz e-postayla `lib/auth-seed.ts` üzerinden oluşturur ve yalnızca kendi maçlarını sayar. Eşzamanlı bağlantı örneği `tests/postgres-concurrency.test.ts` içindedir.
