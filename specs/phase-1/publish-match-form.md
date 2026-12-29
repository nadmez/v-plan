# Maç yayımlama formu ve maç detayı

## Summary

Giriş yapan kullanıcı tek ekrandaki formla maç yayımlar ve yeni maçın detayını görür. Bağlantı sorunu veya çift dokunuş ikinci maç oluşturmaz.

## Scope

VP-004’ün ekran bölümüdür: karşılama durumundan forma geçiş, form, başarılı yayımlama ve en küçük maç detay ekranı. Sunucu kuralları `specs/phase-1/publish-match.md` içindedir.

## Acceptance criteria

### Forma geçiş

- Karşılama durumu `Maç yayımla` eylemini göstermelidir.
- `Maç yayımla` kullanıcıyı `/matches/new` adresine götürmelidir.

### Form

- Form tek ekranda `Tarih`, `Saat`, `Salon`, `Son ayrılma tarihi` ve `Son ayrılma saati` alanlarını göstermelidir.
- Form `12 asil + 2 yedek` metnini göstermelidir.
- Formda kapasiteyi değiştiren bir alan bulunmamalıdır.
- Form `Maçı yayımla` düğmesini göstermelidir.
- Form açıldığında beş alanın hiçbiri dolu olmamalıdır.
- Kullanıcı son ayrılma tarihini seçmediyse `Son ayrılma tarihi`, seçilen maç tarihini göstermelidir.
- Kullanıcı son ayrılma tarihini seçmeden maç tarihini değiştirirse `Son ayrılma tarihi` yeni maç tarihini göstermelidir.
- Kullanıcı son ayrılma tarihini seçtiyse maç tarihi değişince bu seçim korunmalıdır.
- Son ayrılma için maç gününden önceki bir gün seçilebilmelidir.
- Geçerli form, seçilen yerel tarih ve saatlerin gösterdiği anları ve salonu göndermelidir.
- Başarılı yayımlama `router.replace` ile `/matches/<id>` adresine gitmelidir.

### Detay

- Detay; maçın tarihini, saatini, salonunu ve son ayrılma zamanını ayrı ve etiketli bilgi blokları olarak göstermelidir.
- Tarihler Türkçe ay adıyla, saatler 24 saat düzeninde ve cihazın yerel saatiyle görünmelidir (`5 Ocak 2027`, `19:30`).
- Detay `12 asil + 2 yedek` metnini göstermelidir.
- Maç yüklenirken `Yükleniyor` metni görünmelidir.

### Ortak

- `Maç yayımla`, `Maçı yayımla` ve `Yeniden dene` dokunma hedefleri en az 48 × 48 dp olmalıdır.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.
- Hata ve durumlar metinle gösterilmelidir; yalnızca renkle ayrılmamalıdır.

## Edge cases and error handling

### Form doğrulaması

Aşağıdaki durumların hiçbirinde yayımlama isteği gönderilmemelidir.

- Tarih seçilmediyse `Tarih gerekli.` görünmelidir.
- Saat seçilmediyse `Saat gerekli.` görünmelidir.
- Salon boşsa veya yalnızca boşluksa `Salon gerekli.` görünmelidir.
- Son ayrılma tarihi yoksa `Son ayrılma tarihi gerekli.` görünmelidir.
- Son ayrılma saati seçilmediyse `Son ayrılma saati gerekli.` görünmelidir.
- Başlangıç gelecekte değilse `Başlangıç gelecekte olmalı.` görünmelidir.
- Son ayrılma başlangıca eşitse veya ondan sonraysa `Son ayrılma başlangıçtan önce olmalı.` görünmelidir.
- Başlangıç gelecekteyken geçmiş bir son ayrılma zamanı hata göstermemeli ve gönderilebilmelidir.

### Gönderme

- İstek sürerken `Maçı yayımla` devre dışı olmalıdır.
- Çift dokunuş tek maç oluşturmalıdır.
- Bağlantı kurulamazsa `Bağlantı kurulamadı. Yeniden deneyin.` görünmelidir.
- Bağlantı hatasından sonra girilen beş değer de korunmalıdır.
- Bağlantı hatasından sonraki yeniden deneme aynı `requestId` değerini göndermelidir.
- İlk istek sunucuya ulaşıp yanıtı kaybolduysa yeniden deneme mevcut maçın detayını açmalı ve ikinci maç oluşturmamalıdır.
- Sunucu isteği reddederse hata Türkçe görünmeli ve bağlantı hatası metni kullanılmamalıdır.
- Sunucu isteği reddederse girilen değerler korunmalıdır.

### Detay

- Maç yüklenemezse `Bağlantı kurulamadı. Yeniden deneyin.` ve `Yeniden dene` görünmelidir.
- `Yeniden dene` başarılı olunca maç bilgileri görünmelidir.
- Maç yoksa `Maç bulunamadı` görünmelidir; bağlantı hatası metni görünmemelidir.

### Oturum

- Oturum belirteci yokken `/matches/new` formu göstermemeli ve `/` adresine yönlendirmelidir.
- Oturum belirteci yokken `/matches/<id>` maç bilgisi göstermemeli ve `/` adresine yönlendirmelidir.
- Sunucu yayımlama isteğine `401` döndürürse (oturum süresi dolduysa) istemci belirteci bırakmalı ve `/` adresine yönlendirmelidir.
- Sunucu maç okuma isteğine `401` döndürürse istemci belirteci bırakmalı ve `/` adresine yönlendirmelidir.

## Out of scope

- Maç listesi, `Katıl`, `Yedek yazıl` ve yer durumu (Aşama 4)
- Katılımcı listesi, düzenleme ve iptal
- Oturumun uygulama yeniden açılınca sürmesi (VP-003)
- Taslak kaydetme, tekrarlanan maç, grup, rol veya davet adımı
- Alt sekme ve fotoğraf

## Context / notes

- Backlog: VP-004. Kaynak kararlar: Q-006, Q-007, Q-032, Q-035, Q-036, Q-046, Q-050, Q-062.
- **Dosyalar:** `src/app/matches/new.tsx` → `src/screens/publish-match-screen.tsx`; `src/app/matches/[id].tsx` → `src/screens/match-detail-screen.tsx`. Rota dosyaları yalnızca ekranı dışa aktarır. Ekranlar varsayılan dışa aktarımdır. API istemcisi `src/lib/matches.ts` içindedir; işlev adları serbesttir, testler ekranı ve istekleri gözler.
- **Tarih/saat alanı:** `src/components/date-time-field.tsx`, varsayılan dışa aktarım. Özellikler: `{ label: string; value: Date | null; mode: 'date' | 'time'; onChange: (value: Date) => void }`. Kurulu `@expo/ui/community/datetime-picker` bileşenini sarar; Android’de iletişim kutusu açar ve 24 saat düzeni kullanır. Ekran testleri yalnızca bu bileşeni taklit eder. Tarih ve saat değerleri ayrı `Date` nesneleridir; ekran birinin yerel gününü, diğerinin yerel saat ve dakikasını birleştirir.
- **Sunucu sözleşmesi:** `POST /api/matches` `{ requestId, venue, startsAt, leaveDeadline }` alır; `201` veya tekrar için `200` ile `{ match }` döner. `GET /api/matches/:id` `200 { match }` veya `404 match_not_found` döner. `match` biçimi ve kodlar `specs/phase-1/publish-match.md` içindedir.
- **Kod metinleri:** `venue_required` → `Salon gerekli.`; `starts_at_not_future` → `Başlangıç gelecekte olmalı.`; `leave_deadline_not_before_start` → `Son ayrılma başlangıçtan önce olmalı.`; diğer retler → `Maç yayımlanamadı. Yeniden deneyin.`
- `requestId` formun açılışına aittir; formun yeni bir açılışı yeni değer kullanır. `expo-crypto` doğrudan bağımlılık değildir. Kod yazarı UUID üretiminin Expo Go’da çalıştığını doğrulamalıdır.
- **Oturum:** Belirteç `signInWithEmail` ile alınır, `signOut` ile bırakılır ve modül belleğinde durur (`specs/phase-1/display-name.md`). Ekran testleri oturumu bu işlevlerle açar.
- Ekran testleri `tests/sign-out.test.ts` düzenini izler, ekranı `PaperProvider` içinde açar ve taklit edilen `useLocalSearchParams` ile `{ id }` verir.
- Arayüz React Native Paper kullanır. Yerel seçicinin Android’de açılması, büyük yazı ve TalkBack kullanıcının manuel kontrolüdür.
