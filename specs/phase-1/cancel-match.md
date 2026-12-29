# Maç iptali

## Summary

Maç sahibi, maç başlamadan ayrı bir onayla maçı iptal eder. İptal geri alınamaz; maçı açan herkes iptal durumunu metinle görür.

## Scope

VP-007’nin Aşama 3’teki tek davranışıdır: sahibinin maçı iptal etmesi ve iptal durumunun detayda görünmesi. Sunucu uç noktası ve detay ekranı birlikte ele alınır.

## Acceptance criteria

### Sunucu

- `POST /api/matches/:id/cancel`, sahibin başlamamış maçı için `200` ve `canceledAt` değeri dolu `{ "match": ... }` döndürmelidir.
- İptalden sonra `GET /api/matches/:id`, giriş yapan her hesaba aynı `canceledAt` değerini döndürmelidir.
- İptal edilmiş maç için yinelenen iptal isteği `200` ve ilk `canceledAt` değerini döndürmelidir.
- İptal, maçın kayıtlarını silmemeli veya değiştirmemelidir.
- İptalden sonra `GET /api/matches/:id/participants` sahibine mevcut kayıtları döndürmelidir.
- İptalden sonra `PATCH /api/matches/:id` `409` ve `match_canceled` döndürmelidir.

### Ekran

- Başlamamış ve iptal edilmemiş maçın sahibi detayda `Maçı iptal et` eylemini görmelidir.
- `Maçı iptal et` bir onay penceresi açmalı ve bu aşamada iptal isteği göndermemelidir.
- Onay penceresi `Bu işlem geri alınamaz.` metnini göstermelidir.
- Onay penceresi `Vazgeç` ve `Evet, iptal et` eylemlerini sunmalıdır.
- `Evet, iptal et` başarılı olunca detayda `Maç iptal edildi` görünmelidir.
- İptalden sonra `Düzenle` görünmemelidir.
- İptalden sonra `Maçı iptal et` görünmemelidir.
- İptal edilmiş maçı açan ve sahibi olmayan hesap da `Maç iptal edildi` metnini görmelidir.
- İptal edilmiş maçın tarih, saat, salon ve son ayrılma bilgisi görünür kalmalıdır.
- Maç sahibi iptalden sonra katılımcı listesini görmeye devam etmelidir.
- `Maçı iptal et`, `Vazgeç` ve `Evet, iptal et` dokunma hedefleri en az 48 × 48 dp olmalıdır.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.

## Edge cases and error handling

### Sunucu

- Oturum yoksa `401` dönmelidir.
- Maç sahibi olmayan hesap `403` ve `not_match_owner` almalıdır.
- `403` yanıtından sonra maç iptal edilmemiş kalmalıdır.
- Bilinmeyen veya UUID biçiminde olmayan maç kimliği `404` ve `match_not_found` döndürmelidir.
- Maç sunucu saatine göre başladıysa ve iptal edilmemişse `409` ve `match_started` dönmelidir.
- `match_started` yanıtından sonra maç iptal edilmemiş kalmalıdır.
- Eşzamanlı iki iptal isteği aynı `canceledAt` değerini döndürmelidir.

### Ekran

- `Vazgeç` pencereyi kapatmalı, istek göndermemeli ve maçı değiştirmemelidir.
- Pencere dışına dokunarak kapatma da istek göndermemeli ve maçı değiştirmemelidir.
- Maç sahibi olmayan hesap `Maçı iptal et` eylemini görmemelidir.
- Başlamış maçta `Maçı iptal et` görünmemelidir.
- İptal isteği sürerken ikinci bir iptal isteği gönderilememelidir.
- Bağlantı kurulamazsa `Bağlantı kurulamadı. Yeniden deneyin.` görünmelidir.
- Sunucu `match_started` döndürürse `Başlamış maç iptal edilemez.` görünmelidir.
- Sunucu isteği başka bir nedenle reddederse `Maç iptal edilemedi. Yeniden deneyin.` görünmelidir.
- Başarısız iptalden sonra `Maç iptal edildi` görünmemelidir.
- Bağlantı hatasından sonra iptal yeniden denenebilmelidir.

## Out of scope

- İptali geri alma veya maçı silme
- İptal nedeni sorma
- İptal edilmiş maçta katılım ve teklif kabulünün reddi (Aşama 4)
- İptal edilmiş maçın yaklaşan listeden çıkması (VP-005)
- Oyunculara bildirim; organizatör grup kanalından haber verir

## Context / notes

- Backlog: VP-007. Kaynak kararlar: Q-017, Q-037, Q-041, Q-051, Q-062.
- Bağımlılık: `specs/phase-1/publish-match.md`, `specs/phase-1/publish-match-form.md`, `specs/phase-1/owner-participant-list.md` ve `specs/phase-1/update-match.md`. Oturum ve hata gövdesi `specs/phase-1/display-name.md` içindedir. `401` için testler yalnızca durum koduna bakar.
- İptal edilmiş maçın başlangıcı geçtikten sonra gelen yinelenen iptal isteği de `200` ve ilk `canceledAt` değerini döndürür; `match_started` yalnızca iptal edilmemiş maç içindir.
- `match` tablosundaki `canceled_at` alanı `specs/phase-1/publish-match.md` ile gelir; bu spec yeni tablo eklemez. Testler başlamış maçı ve kayıtları SQL ile hazırlar.
- Ekran `src/screens/match-detail-screen.tsx`, istemci isteği `src/lib/matches.ts` içindedir. Onay penceresi React Native Paper bileşenidir; ekran testleri detayı `PaperProvider` içinde açar.
- Onay penceresinin başlığı `Maç iptal edilsin mi?` olur. Testler `Maç iptal edildi` durumunu tam metinle arar.
- Detay, maçın başlayıp başlamadığını eylemi göstermek için cihaz saatine göre belirler. Son karar sunucunundur.
