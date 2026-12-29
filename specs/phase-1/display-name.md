# İlk girişte görünen ad

## Summary

Görünen adı olmayan kullanıcı girişten sonra adını yazar ve kaydeder; ancak bundan sonra karşılama durumunu görür. Böylece katılımcı listesinde e-posta yerine görünen ad kullanılabilir.

## Scope

Bu spec VP-002’nin tek davranışını kapsar: görünen adın bir kez sorulması ve kaydedilmesi. Sunucu uç noktaları ile giriş akışındaki ad adımı birlikte ele alınır. Aşama 3’ün diğer spec’lerinin kullandığı oturum belirteci ve uygulama tabloları için ortak temel de burada başlar.

## Acceptance criteria

### Sunucu

- `GET /api/profile`, görünen adı olmayan hesap için `200` ve `{ "displayName": null }` döndürmelidir.
- `GET /api/profile`, görünen adı olan hesap için `200` ve kayıtlı adı döndürmelidir.
- Deneme hesabı oluşturulurken verilen Better Auth `name` değeri `displayName` olarak dönmemelidir.
- `PUT /api/profile/display-name`, `{ "displayName": "<ad>" }` gövdesiyle adı kaydetmeli ve `200` ile `{ "displayName": "<kırpılmış ad>" }` döndürmelidir.
- Kaydedilen ad, sonraki `GET /api/profile` yanıtında başı ve sonu kırpılmış olarak görünmelidir.
- İki farklı hesap aynı görünen adı kaydedebilmelidir.
- Her iki uç nokta, oturumu `Authorization: Bearer <token>` başlığıyla kabul etmelidir. `<token>`, e-posta/parola girişi yanıtındaki `token` alanıdır.
- Her iki uç nokta, oturumu çerezle de kabul etmelidir.

### Ekran

- Görünen adı olmayan kullanıcı başarılı girişten sonra `Görünen ad` alanını görmelidir.
- Aynı adımda `Kaydet` düğmesi görünmelidir.
- Ad adımında `Giriş yapıldı` metni görünmemelidir.
- Ad başarıyla kaydedilince `Giriş yapıldı` ve `Çıkış` görünmelidir.
- Ad kaydedildikten sonra `Görünen ad` alanı görünmemelidir.
- Görünen adı olan kullanıcı girişten sonra ad adımını görmeden `Giriş yapıldı` durumuna geçmelidir.
- Ad adımında `Çıkış` eylemi bulunmalıdır.
- Ad adımında `Çıkış` kullanılınca giriş ekranı görünmelidir.
- Ad adımındaki `Kaydet` ve `Çıkış` dokunma hedefleri en az 48 × 48 dp olmalıdır.
- Kullanıcıya görünen bütün metinler Türkçe olmalıdır.

## Edge cases and error handling

### Sunucu

- Geçerli oturum yoksa iki uç nokta da `401` döndürmelidir.
- `displayName` eksikse `400` ve `display_name_required` dönmelidir.
- `displayName` metin değilse `400` ve `display_name_required` dönmelidir.
- `displayName` boşsa `400` ve `display_name_required` dönmelidir.
- `displayName` yalnızca boşluksa `400` ve `display_name_required` dönmelidir.
- Reddedilen ad kaydedilmemelidir; hesabın `displayName` değeri `null` kalmalıdır.
- Hesabın adı zaten varsa `PUT` isteği `409` ve `display_name_already_set` döndürmelidir.
- `409` yanıtından sonra kayıtlı ad değişmemiş olmalıdır.
- Aynı hesabın iki eşzamanlı ilk kaydından tam olarak biri `200`, diğeri `409` almalıdır.
- Eşzamanlı ilk kayıttan sonra kayıtlı ad, `200` alan isteğin adı olmalıdır.

### Ekran

- Boş veya yalnızca boşluk içeren ad kaydedilmek istenince `Görünen ad gerekli.` görünmelidir.
- Boş veya yalnızca boşluk içeren ad kaydedilmek istenince ad adımı açık kalmalıdır.
- Kayıt sırasında bağlantı kurulamazsa `Bağlantı kurulamadı. Yeniden deneyin.` görünmelidir.
- Kayıt sırasında bağlantı kurulamazsa yazılan ad alanda kalmalıdır.
- Bağlantı geri gelince aynı ad yeniden yazılmadan kaydedilebilmelidir.
- Sunucu `display_name_already_set` döndürürse (örneğin ilk kaydın yanıtı kaybolduysa) ad zaten kayıtlı sayılmalı ve `Giriş yapıldı` görünmelidir.
- Sunucu isteği başka bir nedenle reddederse `Görünen ad kaydedilemedi. Yeniden deneyin.` görünmelidir; bağlantı hatası metni görünmemelidir.
- Girişten sonra profil yüklenemezse `Bağlantı kurulamadı. Yeniden deneyin.` ve `Yeniden dene` düğmesi görünmelidir.
- Profil yüklenemezken `Giriş yapıldı` metni görünmemelidir.
- `Yeniden dene` başarılı olursa hesabın durumuna göre ad adımı veya karşılama durumu görünmelidir.

## Out of scope

- Görünen adı sonradan değiştirme veya yeniden sorma
- Ad için uzunluk, karakter veya benzersizlik kuralı
- Oturumun uygulama yeniden açılınca sürmesi (VP-003)
- Maç yayımlama, maç ekranları ve katılımcı listesi
- Uygulama içi kayıt

## Context / notes

- Backlog: VP-002. Kaynak kararlar: Q-032, Q-033, Q-034, Q-061 ve `PROJE_HAFIZASI.md` (dil ve hesaplar).
- **Hata biçimi:** Yeni uç noktaların hata gövdesi `{ "error": "<kod>" }` biçimindedir. `401` için kod değeri sabitlenmedi; testler yalnızca durum koduna bakar.
- **Oturum:** Sunucuda `lib/auth.ts` içine Better Auth `bearer` eklentisi eklenir. İstemcide `signInWithEmail` (`src/lib/sign-in.ts`) başarılı olunca yanıttaki `token` yalnızca modül belleğinde tutulur, API isteklerinde `Authorization` başlığıyla gönderilir. `signOut` (`src/lib/sign-out.ts`), isteğin sonucu ne olursa olsun belirteci bırakır. İki işlevin mevcut imzası değişmez; ekran testleri oturumu bu işlevlerle açıp kapatabilir.
- **Tablolar:** Uygulama tabloları yeniden çalıştırılabilir `server/db/schema.sql` dosyasındadır. `server/db/migrate.ts` dışa aktarılan bir işlevle bu dosyayı uygular. Aynı işlev `pnpm db:migrate` içinde Better Auth migrasyonundan sonra ve Vitest `globalSetup` (`scripts/vitest-api.mjs`) içinde test veritabanında çalışır.
- Bu spec’in tablosu: `player_profile(user_id text PRIMARY KEY REFERENCES "user"(id), display_name text)`.
- **Deneme hesapları:** Vitest `globalSetup`, test veritabanında önceden eklenmiş deneme hesaplarına görünen ad verir. Böylece mevcut giriş ve çıkış testleri değişmeden `Giriş yapıldı` durumuna ulaşır. Geliştirme veritabanındaki deneme hesaplarının adı yoktur; ilk girişte sorulur.
- **Testler:** `pnpm test` (Vitest), `tests/**/*.test.ts`, gerçek yerel PostgreSQL `vplan_test` (port 54329). Test dosyaları paralel çalışır ve veritabanını paylaşır. Yeni testler kendi hesaplarını benzersiz e-postayla `lib/auth-seed.ts` içindeki `auth.api.signUpEmail` ile oluşturur; belirteci giriş uç noktasından alır.
- Ekran `src/screens/sign-in-screen.tsx` içindedir. Ekran testleri `tests/sign-out.test.ts` içindeki jsdom ve `react-native-web` düzenini izler.
