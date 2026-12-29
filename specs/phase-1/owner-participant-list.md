# Maç sahibinin katılımcı listesi

## Summary

Maç sahibi, detay ekranında asil, yedek ve bekleyen teklifteki oyuncuları ayrı gruplarda görür. Başka hesaplar listeye erişemez.

## Scope

VP-008’in tek davranışıdır: katılımcıların yalnızca maç sahibine gösterilmesi. Sunucu uç noktası ve detay ekranındaki bölüm birlikte ele alınır. Kayıtların nasıl oluştuğu Aşama 4’tedir.

## Acceptance criteria

### Sunucu

- `GET /api/matches/:id/participants`, maç sahibine `200` ve `{ "main": [], "reserve": [], "offers": [] }` biçiminde yanıt vermelidir.
- `main` yalnızca `main`, `reserve` yalnızca `reserve`, `offers` yalnızca `offer` durumundaki kayıtları içermelidir.
- Her öğe yalnızca `id`, `displayName` ve `confirmedAt` alanlarını taşımalıdır.
- `displayName`, oyuncunun kaydettiği görünen ad olmalıdır.
- Her grup `confirmedAt` değerine göre eskiden yeniye sıralanmalıdır.
- Yanıt başka bir maçın kayıtlarını içermemelidir.
- Yanıt e-posta veya telefon içermemelidir.
- Maç iptal edildikten sonra liste sahibine aynı kayıtlarla dönmeye devam etmelidir.

### Ekran

- Maç sahibi detayda `Asil`, `Yedek` ve `Bekleyen teklif` başlıklarını ayrı ayrı görmelidir.
- Her başlık kişi sayısını metinle göstermelidir (`Asil (3)`, `Yedek (1)`, `Bekleyen teklif (0)`).
- Her katılımcı kendi grubunda, görünen adı ve kaydın kesinleştiği yerel tarih ve saatle görünmelidir.
- Maç sahibi olmayan hesap bu başlıkları ve katılımcı adlarını görmemelidir.
- Maç sahibi olmayan hesap detayı açınca katılımcı isteği gönderilmemelidir.
- Bölümdeki bütün metinler Türkçe olmalıdır.

## Edge cases and error handling

### Sunucu

- Oturum yoksa `401` dönmelidir.
- Maç sahibi olmayan hesap `403` ve `not_match_owner` almalıdır.
- Maçta kaydı olan ama sahibi olmayan hesap da `403` ve `not_match_owner` almalıdır.
- `403` yanıtı katılımcı bilgisi içermemelidir.
- Bilinmeyen maç kimliği `404` ve `match_not_found` döndürmelidir.
- UUID biçiminde olmayan maç kimliği `404` ve `match_not_found` döndürmelidir.
- Kaydı olmayan maç üç boş grup döndürmelidir; yayımlayan listede görünmemelidir.

### Ekran

- Asil grubu boşsa `Asil oyuncu yok` görünmelidir.
- Yedek grubu boşsa `Yedek oyuncu yok` görünmelidir.
- Teklif grubu boşsa `Bekleyen teklif yok` görünmelidir.
- Liste yüklenemezse maçın tarih, saat, salon ve son ayrılma bilgisi görünür kalmalıdır.
- Liste bağlantı hatasıyla yüklenemezse listenin yerinde `Bağlantı kurulamadı. Yeniden deneyin.` ve `Yeniden dene` görünmelidir.
- Sunucu listeyi reddederse listenin yerinde `Katılımcılar yüklenemedi. Yeniden deneyin.` ve `Yeniden dene` görünmelidir.
- Liste yüklenemezken boş grup metinleri görünmemelidir.
- `Yeniden dene` başarılı olunca katılımcı grupları görünmelidir.
- `Yeniden dene` dokunma hedefi en az 48 × 48 dp olmalıdır.

## Out of scope

- Katılma, ayrılma, yedek yazılma ve teklif işlemleri (Aşama 4)
- Katılımcı ekleme, çıkarma veya gruplar arasında taşıma
- Oyuncunun kendi durumunu görmesi
- Listenin kendiliğinden yenilenmesi
- E-posta, telefon veya mesajla iletişim

## Context / notes

- Backlog: VP-008. Kaynak kararlar: Q-016, Q-022, Q-038, Q-051, Q-062.
- Bağımlılık: `specs/phase-1/display-name.md`, `specs/phase-1/publish-match.md` ve `specs/phase-1/publish-match-form.md`. Oturum, hata gövdesi ve migrasyon düzeni bu spec’lerdedir. `401` için testler yalnızca durum koduna bakar.
- `server/db/schema.sql` içine eklenecek tablo: `match_registration(id uuid PRIMARY KEY, match_id, user_id, status 'main' | 'reserve' | 'offer', confirmed_at timestamptz, offer_expires_at timestamptz NULL, UNIQUE(match_id, user_id))`. `match_id`, `match(id)`; `user_id`, `"user"(id)` değerini gösterir. Yanıttaki `id`, kayıt kimliğidir.
- Aşama 3’te kayıt yazan uç nokta yoktur. Testler hesapları `lib/auth-seed.ts` ile, görünen adları `PUT /api/profile/display-name` ile, kayıtları SQL ile oluşturur. İptal edilmiş maç testi `canceled_at` değerini SQL ile yazar; böylece iptal uç noktasına bağlı kalmaz.
- Sıralama testleri birbirinden farklı `confirmed_at` değerleri kullanır; eşit zamanların sırası sabitlenmedi.
- Bölüm `src/screens/match-detail-screen.tsx` içindedir. Ekran, sahibi `match.isOwner` alanından anlar. İstemci isteği `src/lib/matches.ts` içindedir.
- Detaydaki `12 asil + 2 yedek` metni değişmez. Başlık testleri `Asil (n)` biçimini arayarak bu metinle karışmayı önler.
