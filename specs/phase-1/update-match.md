# Maç güncelleme

## Summary

Maç sahibi, maç başlamadan tarih, saat, salon ve son ayrılma zamanını değiştirebilir. Mevcut kayıtlar korunur ve yeni bilgi maç detayında görünür.

## Scope

VP-006’nın tek davranışıdır: sahibinin yayımlanmış maçı güncellemesi. Sunucu uç noktası ve düzenleme ekranı birlikte ele alınır.

## Acceptance criteria

### Sunucu

- `PATCH /api/matches/:id`, sahibin geçerli `venue` ve `startsAt` değerleriyle `200` ve güncel `{ "match": ... }` döndürmelidir.
- Güncellemeden sonra `GET /api/matches/:id` yeni değerleri döndürmelidir.
- `venue` başı ve sonu kırpılmış olarak kaydedilmelidir.
- `leaveDeadline` gönderilmezse son ayrılma zamanı, başlangıçla aynı miktarda ve aynı yönde kaymalıdır.
- `leaveDeadline` gönderilmez ve başlangıç değişmezse son ayrılma zamanı değişmemelidir.
- `leaveDeadline` gönderilirse kaydırma uygulanmadan verilen değer kaydedilmelidir.
- Güncelleme kayıtların sayısını, sahibini, durumunu ve `confirmed_at` değerini değiştirmemelidir.
- Açık teklifin bitişi yeni başlangıçtan sonraysa teklif bitişi yeni başlangıca eşitlenmelidir.
- Açık teklifin bitişi yeni başlangıçtan önceyse teklif bitişi değişmemelidir.
- Başlangıcın ileri alınması teklif bitişini uzatmamalıdır.
- Gövdede kapasite gönderilse bile maç `12` asil ve `2` yedek kapasitede kalmalıdır.

### Ekran

- Başlamamış ve iptal edilmemiş maçın sahibi detayda `Düzenle` eylemini görmelidir.
- `Düzenle`, `/matches/<id>/edit` adresine götürmelidir.
- Düzenleme formu `Tarih`, `Saat`, `Salon`, `Son ayrılma tarihi` ve `Son ayrılma saati` alanlarını maçın mevcut yerel değerleriyle dolu göstermelidir.
- Düzenleme formu `12 asil + 2 yedek` metnini göstermeli, kapasite alanı sunmamalıdır.
- Düzenleme formunun gönderme düğmesi `Değişiklikleri kaydet` olmalıdır.
- Maç tarihi veya saati değişince formda görünen son ayrılma zamanı aynı miktarda kaymalıdır.
- Kullanıcı kaymış son ayrılma zamanını kaydetmeden önce değiştirebilmelidir.
- Kaydedilen son ayrılma zamanı, formda en son görünen değer olmalıdır.
- Başarılı kayıttan sonra kullanıcı maç detayına dönmelidir.
- Detay, başarılı kayıttan sonra yeni tarih, saat, salon ve son ayrılma zamanını göstermelidir.
- `Düzenle` ve `Değişiklikleri kaydet` dokunma hedefleri en az 48 × 48 dp olmalıdır.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.

## Edge cases and error handling

### Sunucu

Reddedilen hiçbir güncelleme maçı veya kayıtlarını değiştirmemelidir.

- Oturum yoksa `401` dönmelidir.
- Maç sahibi olmayan hesap `403` ve `not_match_owner` almalıdır.
- Maçta kaydı olan ama sahibi olmayan hesap da `403` ve `not_match_owner` almalıdır.
- Bilinmeyen veya UUID biçiminde olmayan maç kimliği `404` ve `match_not_found` döndürmelidir.
- Maç sunucu saatine göre başladıysa `409` ve `match_started` dönmelidir.
- Maç iptal edildiyse `409` ve `match_canceled` dönmelidir.
- `venue` eksikse, metin değilse, boşsa veya yalnızca boşluksa `400` ve `venue_required` dönmelidir.
- `startsAt` eksikse, geçersizse veya saat dilimi içermiyorsa `400` ve `starts_at_invalid` dönmelidir.
- Yeni başlangıç gelecekte değilse `400` ve `starts_at_not_future` dönmelidir.
- Gönderilen `leaveDeadline` geçersizse veya saat dilimi içermiyorsa `400` ve `leave_deadline_invalid` dönmelidir.
- Son ayrılma zamanı yeni başlangıca eşit veya ondan sonra olacaksa `400` ve `leave_deadline_not_before_start` dönmelidir.
- Başlangıç gelecekteyken geçmiş bir son ayrılma zamanı kabul edilmelidir.

### Ekran

- Maç sahibi olmayan hesap `Düzenle` eylemini görmemelidir.
- Başlamış maçta `Düzenle` görünmemelidir.
- İptal edilmiş maçta `Düzenle` görünmemelidir.
- Boş veya geçersiz alanlar yayımlama formundaki Türkçe mesajları göstermeli ve istek göndermemelidir.
- İstek sürerken `Değişiklikleri kaydet` devre dışı olmalıdır.
- Bağlantı kurulamazsa `Bağlantı kurulamadı. Yeniden deneyin.` görünmelidir.
- Bağlantı hatasından sonra girilen değerler korunmalı ve kayıt yeniden denenebilmelidir.
- Sunucu isteği reddederse nedeni Türkçe görünmeli ve girilen değerler korunmalıdır.
- Düzenleme ekranında maç yüklenemezse `Bağlantı kurulamadı. Yeniden deneyin.` ve `Yeniden dene` görünmelidir.
- Düzenleme ekranında maç yoksa `Maç bulunamadı` görünmelidir.
- Oturum belirteci yokken düzenleme ekranı formu göstermemeli ve `/` adresine yönlendirmelidir.

## Out of scope

- Kapasite değiştirme
- Maç iptali (`specs/phase-1/cancel-match.md`)
- Teklif oluşturma, kabul, ret ve süre dolumu (Aşama 4)
- Değişiklik geçmişi ve oyunculara bildirim; organizatör grup kanalından haber verir
- İki cihazdan eşzamanlı düzenlemede çakışma uyarısı

## Context / notes

- Backlog: VP-006. Kaynak kararlar: Q-015, Q-018, Q-019, Q-021, Q-035, Q-036, Q-039, Q-041, Q-057, Q-062.
- Bağımlılık: `specs/phase-1/publish-match.md`, `specs/phase-1/publish-match-form.md` ve `match_registration` tablosu için `specs/phase-1/owner-participant-list.md`. Oturum ve hata gövdesi `specs/phase-1/display-name.md` içindedir. `401` için testler yalnızca durum koduna bakar.
- İstek gövdesi: `{ venue, startsAt, leaveDeadline? }`. Maç ve teklif bitişi birlikte güncellenir; ikisi de uygulanır veya hiçbiri uygulanmaz.
- Açık teklif, `status = 'offer'` olan kayıttır. Testler kayıtları, teklif bitişini ve başlamış veya iptal edilmiş maçı SQL ile hazırlar.
- Her hata testi tek bir neden kullanır; nedenler birleştiğinde hangi kodun döneceği sabitlenmedi.
- Rota: `/matches/[id]/edit` → `src/screens/edit-match-screen.tsx` (varsayılan dışa aktarım). Rota dosyası yalnızca ekranı dışa aktarır. `src/app/matches/[id].tsx` ile birlikte çalışan dosya düzenini kod yazarı doğrular. Form bileşeni yayımlama ekranıyla ortaktır; tarih ve saat için `src/components/date-time-field.tsx` kullanılır.
- Yayımlama formundaki “son ayrılma tarihi maç tarihini izler” kuralı düzenlemede geçerli değildir; burada son ayrılma zamanı kayma miktarıyla değişir.
- Detay, maçın başlayıp başlamadığını eylemleri göstermek için cihaz saatine göre belirler. Son karar sunucunundur.
- Detaya dönüş için kullanılan yönlendirme çağrısı sabitlenmedi. Testteki yönlendirici `replace`, `back`, `navigate` ve `dismissTo` çağrılarını desteklemeli ve sonucu detaydaki yeni değerlerle gözlemelidir. Detay yığında açık kaldıysa da eski veriyi göstermemelidir.
- **Kod metinleri:** `venue_required`, `starts_at_not_future` ve `leave_deadline_not_before_start` yayımlama formundaki metinleri kullanır. `match_started` → `Başlamış maç düzenlenemez.`; `match_canceled` → `İptal edilmiş maç düzenlenemez.`; `not_match_owner` → `Bu maçı yalnızca sahibi düzenleyebilir.`; diğer retler → `Değişiklikler kaydedilemedi. Yeniden deneyin.`
