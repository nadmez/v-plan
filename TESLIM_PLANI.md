# v-plan — Teslim planı

Son güncelleme: 29 Aralık 2026

Plan sahibi: Project Manager  
Kaynaklar: [`PROJE_HAFIZASI.md`](PROJE_HAFIZASI.md), [`SORU_CEVAP_HAFIZASI.md`](SORU_CEVAP_HAFIZASI.md), [`BACKLOG.md`](BACKLOG.md), [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md). Bu dosya kaynak aşama planını kopyalamaz; mevcut durumu, kanıtı, riskleri ve sıradaki işi izler. Yanıtlanmış soru için `SORU_CEVAP_HAFIZASI.md` dosyasına bakılır.  
Tarih ve efor taahhüdü yok. Kapasite ve gerçek pilot tarihi bilinmiyor.

## Durum özeti

**Aşama 2 tamamlandı (28 Aralık 2026).** Kullanıcı güncel giriş, açılış ve çıkışı fiziksel Android’de doğruladı (Q-063). Bağımsız doğrulayıcı temiz PostgreSQL 19 test ortamında Vitest’i iki kez 100/100, Expo mobil testini 1/1 ve TypeScript kontrolünü başarılı buldu. Android paket çıktısı ve kilitli bağımlılık kurulumu da geçti.

**Aşama 3 (28–29 Aralık 2026):** VP-002, VP-004, VP-006, VP-007 ve VP-008 uygulandı. **29 Aralık 2026:** VP-007 (maç iptali) bağımsız doğrulayıcısı **PASS** verdi (`pnpm test` 18 dosya / 333/333, `pnpm test:native` 1/1, `pnpm exec tsc --noEmit` temiz; test bütünlüğü doğrulandı). Aşama 3 fiziksel Android doğrulaması henüz yapılmadı.

**Sıradaki iş:** Kullanıcı Aşama 4’ü başlattı (29 Aralık 2026, Q-064) ve bu oturumda yeniden teyit etti (Q-076; önce Aşama 5 yazılmış, anket yanıtı Aşama 4). VP-007, **VP-005** ve **VP-009** bağımsız doğrulamaları kapatıldı; sırada **VP-010** (yedek yazılma ve yedekten ayrılma). **VP-003** oturum kalıcılığı ayrı sıraya bırakıldı.

**29 Aralık 2026 — Android karşılama listesi ve yerel tarayıcı:** Kullanıcı fiziksel Android Expo Go’da girişin sorunsuz olduğunu, karşılama ekranında `Maçlar yüklenemedi. Yeniden deneyin.` gördüğünü bildirdi (Q-075). Geliştirme veritabanında üç maç kayıtlı ve `GET /api/matches` bunları döndürüyor. Yerel tarayıcı API’ye CORS olmadığı için bağlanamıyordu; `/api/*` CORS eklendi. `http://localhost:8081` üzerinde giriş, üç maçlık liste, `Bizim salon` detayı ve listeye dönüş geçti. `pnpm test` 23 dosya / 398/398. Android’de listenin yeniden denenmesi açık.

**29 Aralık 2026 — `master-js` dalı (kapsam dışı teknik geçiş):** `master` dalından `master-js` açıldı; tüm aktif `.ts`/`.tsx` dosyaları saf `.js`/`.jsx` olarak dönüştürüldü, `typescript`/`tsx`/`@types/*`/`tsconfig.json`/`typedRoutes` kaldırıldı, `jsconfig.json` eklendi, sunucu/veritabanı betikleri `node` ile çalıştırılacak şekilde güncellendi ve `.tdd-rerun-backup/` silindi (Q-074). `tsc --noEmit` artık kullanılmaz. Aşağıdaki Aşama 2/3/4 doğrulama kayıtları tarihsel kanıt olarak korunmuştur.

**28 Aralık 2026 — Android giriş denemesi:** Kullanıcı telefonda giriş yapamadığını ve parolanın değişip değişmediğini sordu. Parola değişmedi: `oyuncu1@vplan.local` / `Deneme1234` yerel API’de `200` döndü. Deneme anında API `3000` kapalıydı; Expo Metro `8081` açıktı. `.env` içindeki `EXPO_PUBLIC_API_URL` eski adres `192.168.0.8` idi; güncel Wi-Fi adresi `192.168.0.6`. API `pnpm server` ile açıldı ve `.env` güncel LAN adresine çekildi. Expo’nun yeni adresi alması için `pnpm start` yeniden başlatılmalı. Kullanıcının yeniden giriş denemesi henüz bildirilmedi.

**28 Aralık 2026 — Aşama 2 denetimi (fd55b9f):** Aşama kapatılmadı. Geçici PostgreSQL 19 kümesinde geliştirme ve test veritabanları sıfırdan oluşturuldu; şema ve deneme hesapları hazırlandı. Yerel giriş `200`, oturumsuz oturum sorgusu `401` döndü; güncel Android paket çıktısı üretildi. `pnpm test` mevcut ayarla 94/99, istemci açıkça localhost’taki test API’sine yönlendirilince 6 dosyada 99/99 geçti. Denetimde Wi-Fi adresi `192.168.0.6`, yerel API ayarı `192.168.0.8` idi. Güncel fiziksel Android giriş/okunabilirlik/çıkış kontrolü ve temsili yerel mobil test açık. Ek bulgular: `db:stop` → `ERR_PACKAGE_PATH_NOT_EXPORTED`, `tsc --noEmit` → test dosyalarında tip hataları, `/api/health` → `404`. Denetim uygulama kodunu, ortam ayarını ve testleri değiştirmedi.

**28 Aralık 2026 — Aşama 2 teyidi ve ürün araştırması:** Kullanıcı Aşama 2’de olduğumuzu teyit etti. Product Manager, [GoodRec’in maç keşfi ve detayını](https://www.goodrec.com/) görsel referans, [Spond’un sıradaki yedeğe teklifini](https://help.spond.com/app/en/articles/129730-features-in-events) davranış referansı olarak inceledi. GoodRec’in [voleyboldaki 14 yeri](https://www.goodrec.com/open-play-volleyball) maça gelen 12 saha oyuncusu ve iki rotasyon oyuncusu içindir; [dolu maç bildirimi](https://support.goodrec.com/en/articles/16811181-the-game-i-want-is-full-can-i-still-get-in) herkese gider ve yer ayırmaz. İnceleme resmî siteler, mağaza görselleri ve yardım belgeleriyle sınırlı; canlı uygulama veya cihaz testi değil. Bu inceleme uygulama kapsamını, teslim sırasını ve açık cihaz kontrollerini değiştirmedi.

**Araştırmanın devri:** Kullanıcı önerileri olumlu karşıladı. [Tasarım yönü](PROJE_HAFIZASI.md#goodrec-ve-spond), [mevcut backlog işlerine](BACKLOG.md) ve aşağıdaki Aşama 3–5’e bağlandı. Aşama 2’ye yeni uygulama işi eklenmedi. Bu uyarlamalar için spec, TDD ve cihaz doğrulaması henüz yapılmadı.

Aşama 1 çıkış kanıtı:

| Kanıt                       | Durum                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [`BACKLOG.md`](BACKLOG.md)  | Var. İlk teslim maddeleri VP-001 … VP-011 **Hazır**; VP-012 … VP-014 sonraki teslim, **Taslak**.             |
| Test edilebilir ilk spec    | Var: [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md) (VP-001). Kabul kriterleri bu plana kopyalanmaz. |
| Onaylı kapsam dışı maddeler | [`BACKLOG.md`](BACKLOG.md) içinde yazılı.                                                                    |
| Blokeler ve kimin çözeceği  | [`BACKLOG.md`](BACKLOG.md) içinde yazılı. Ürün kuralı blokesi olan ilk teslim maddesi yok.                   |

## Tamamlanan işler ve kanıt

| İş                                       | Kanıt                                                             | Not                                                                                                                            |
| ---------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Onaylı ürün kapsamı ve kararlar          | [`PROJE_HAFIZASI.md`](PROJE_HAFIZASI.md)                          | Plan ve karar kaydı. Uygulama kanıtı değil.                                                                                    |
| İlk teslim backlog’u                     | [`BACKLOG.md`](BACKLOG.md)                                        | VP-001 … VP-011 Hazır. VP-002 … VP-011 için spec dosyaları henüz yok.                                                          |
| Kapsam dışı ve blokeler                  | [`BACKLOG.md`](BACKLOG.md)                                        | Aşama 1 çıkış metni var.                                                                                                       |
| İlk spec                                 | [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md)            | VP-001. Spec varlığı TDD’nin başladığı anlamına gelmez.                                                                        |
| Aşama 1                                  | Yukarıdaki dört kanıt                                             | Yalnızca dosya varlığıyla kapatıldı. Test veya cihaz sonucu yok.                                                               |
| Fiziksel Android telefon + Expo Go       | Kullanıcı teyidi, 27 Aralık 2026                                  | Cihaz mevcut.                                                                                                                  |
| Aşama 2 Android Expo Go açılış ve oturum | Kullanıcı ekran görüntüleri, 27 Aralık 2026 21:28–21:29           | Uygulama açıldı. Hatalı giriş genel hata gösterdi. `oyuncu1@vplan.local` oturumu açıldı. Gövde ve hata metni düşük kontrastlı. |
| Aşama 2 Android güncel akış              | Kullanıcı teyidi, 28 Aralık 2026 (Q-063)                          | Açılış, giriş sayfası ve normal çıkış çalışıyor. Aşama 5 çekirdek maç/pilot kontrolü değil.                                    |
| Aşama 2 yerel PostgreSQL                 | `pnpm db:start`; iki ayrı bağlantı testi                          | Port 54329. Homebrew/Docker yok; `embedded-postgres` kullanıldı.                                                               |
| Aşama 2 sunucu ve oturum                 | Yerel giriş 200, oturumsuz oturum sorgusu 401, `/api/health` 200. | Sağlık ucu yalnızca API’nin istek alabildiğini gösterir; PostgreSQL’i yoklamaz.                                                |
| Bağımsız Vitest raporu                   | `pnpm test`: 7 dosya, 100/100, iki çalıştırma.                    | 28 Aralık 2026.                                                                                                                |

VP-003’ün çıkış spec’i mevcut; oturumun sürmesi ve maç ekranı korumasının spec’leri henüz yok. VP-002, VP-004, VP-005, VP-006, VP-007 ve VP-008 spec’leri mevcut. VP-009 spec’leri mevcut. VP-010 … VP-011 spec’leri henüz yok.

## Sıradaki iş

1. **Aşama 4 — VP-010:** Yedek yazılma ve yedekten ayrılma (spec yazımı → TDD). VP-009 bağımsız doğrulaması geçti. VP-003 oturum kalıcılığı sonraki ayrı sıradadır (Q-064).

## Kilometre taşları

Sıra bağımlılığa göredir. Tarih yok.

### Aşama 1 — Pilot kapsamı ve işe hazırlık

- **Hedef:** İlk teslim işlerinin TDD’ye verilebilir hale gelmesi.
- **Beklenen çıktı:** [`BACKLOG.md`](BACKLOG.md), test edilebilir ilk spec, kapsam dışı liste, sahipli blokeler.
- **Sorumlu:** Product Owner (backlog); `spec-writer` (ilk spec); Project Manager (kanıt izleme).
- **Bağımlılık:** Onaylı kararlar [`PROJE_HAFIZASI.md`](PROJE_HAFIZASI.md) içinde.
- **Çıkış koşulu:** Backlog, ilk spec dosyası, kapsam dışı ve blokeler birlikte mevcut.
- **Doğrulama kanıtı:** [`BACKLOG.md`](BACKLOG.md) ve [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md) mevcut; kapsam dışı ve sahipli blokeler backlog’da yazılı. Aşama bu dosya kanıtıyla tamamlandı.
- **İlk iş:** VP-001 → [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md). Kabul kriterleri bu plana kopyalanmaz.

### Aşama 2 — Çalışan yerel temel

- **Hedef:** Yerel sunucu, oturum, test çalıştırıcı ve Android Expo Go açılışının kanıtlanması.
- **Beklenen çıktı:** Yeniden çalıştırılabilir yerel ortam komutları; fiziksel Android’de Expo Go ile açılış ve deneme hesabı oturumu; bağımsız test doğrulaması.
- **Sorumlu:** Uygulayan model ve TDD ajanları; Project Manager ortam ve cihaz kanıtını izler. Manuel telefon kontrolünü **kullanıcı** yapacak.
- **Bağımlılık:** Aşama 1 çıkış kanıtı mevcut. Teknik seçimler [proje hafızasında](PROJE_HAFIZASI.md#karar-günlüğü) kayıtlı.
- **Çıkış koşulu:** Oturum, sunucu ve test altyapısı bağımsız doğrulayıcı raporuyla kanıtlanır. Test koşucusunun eksik olması kırmızı test kanıtı sayılmaz.
- **Doğrulama kanıtı:** Bağımsız doğrulayıcı, elle API başlatmadan ve kasıtlı olarak geçersiz LAN ayarıyla `pnpm test` için 7 dosya/100 testin iki kez geçtiğini doğruladı. Gerçek test PostgreSQL’inde kapatma sonrası bağlantı reddedildi; yeniden başlatmada iki deneme kaydı korundu. `pnpm test:native` 1/1, `pnpm exec tsc --noEmit`, `pnpm install --frozen-lockfile` ve Android paket üretimi geçti. Fiziksel Android açılış/giriş/çıkış kullanıcı teyidi: Q-063.
- **Spec ve test kanıtı:** [Tekrarlanabilir Vitest](specs/phase-2/repeatable-vitest.md): denetim 94/99 → kendi yerel API’siyle 100/100. [Sağlık ucu](specs/phase-2/api-health.md): `tests/api-health.test.ts` önce 404, şimdi 200. [PostgreSQL kapatma](specs/phase-2/local-postgres-shutdown.md): önce paket yolu hatası, şimdi temiz kapanış ve veri korunumu. [Mobil test](specs/phase-2/native-test.md): komut önceden yoktu; `tests-native/sign-in.test.tsx` şimdi Expo Jest ile geçiyor. Bağımsız doğrulamada iki yeni testin dosya özeti ve tipleri düzeltilen üç testin derlenmiş JavaScript’i değişmedi.
- **Yeniden çalıştırma:** `pnpm db:start` (süreç açık kalır). Geliştirme DB’si için `pnpm --env-file .env db:migrate` ve `pnpm --env-file .env db:seed`; test DB’si için aynı komutları `DATABASE_URL=postgres://vplan:vplan@127.0.0.1:54329/vplan_test` önekiyle çalıştır. `pnpm test` kendi test API’sini yönetir; `pnpm test:native` ayrı komuttur (`master-js` dalında `tsc --noEmit` kaldırıldı). DB’yi durdurmak için `pnpm db:stop`. Uygulamayı elle denemek için `pnpm server`, `pnpm start` ve telefondan ulaşılabilen güncel LAN adresi gerekir.
- **Ürün TDD’si:** Aşama 2 altyapı bağımlılığı kapandı. Aşama 3’ün ürün bağımlılıkları devam ediyor.

### Aşama 3 — Organizatörün maçı yönetmesi

- **Hedef:** Giriş yapmış hesabın maç yayımlaması, güncellemesi, iptali ve sahip katılımcı listesi.
- **Beklenen çıktı:** İlgili spec’ler ve bağımsız test raporları.
- **Sorumlu:** Product Owner, `spec-writer`, TDD test yazarı, kod yazarı, bağımsız doğrulayıcı.
- **Bağımlılık:** Aşama 2 oturum ve test kanıtı. Backlog: VP-004, VP-006, VP-007, VP-008 ve ön koşul VP-002. Spec’ler `specs/phase-1/` altında mevcut.
- **Araştırma devri:** VP-004 ve VP-006–VP-008 için tek form, güncelleme/iptal bilgisinin görünürlüğü ve maç sahibinin katılımcı listesi. [Tasarım yönü](PROJE_HAFIZASI.md#goodrec-ve-spond).
- **Çıkış koşulu:** Form, sahiplik ve güncellemede kayıt koruma davranışları bağımsız test raporunda yer alır.
- **Doğrulama kanıtı:** Form doğrulaması, başka hesabın düzenleme/iptal yapamaması ve güncellemede mevcut kayıtların korunması bağımsız test raporlarıyla geçti. VP-007 bağımsız doğrulaması 29 Aralık 2026’da **PASS** verdi (`pnpm test` 18/18 dosya, 333/333; `pnpm test:native` 1/1; `pnpm exec tsc --noEmit` temiz).

**Aşama 3 TDD devirleri (28 Aralık 2026):**

| İş     | Spec  | Testler                                                                                                                                          | Kırmızı → yeşil                           |
| ------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| VP-002 | Hazır | [`specs/phase-1/display-name.md`](specs/phase-1/display-name.md)                                                                                 | Uygulandı; testler geçti                  |
| VP-004 | Hazır | [`specs/phase-1/publish-match.md`](specs/phase-1/publish-match.md), [`specs/phase-1/publish-match-form.md`](specs/phase-1/publish-match-form.md) | Uygulandı; testler geçti                  |
| VP-008 | Hazır | [`specs/phase-1/owner-participant-list.md`](specs/phase-1/owner-participant-list.md)                                                             | Bağımsız doğrulama geçti                  |
| VP-006 | Hazır | [`specs/phase-1/update-match.md`](specs/phase-1/update-match.md)                                                                                 | Bağımsız doğrulama geçti                  |
| VP-007 | Hazır | [`specs/phase-1/cancel-match.md`](specs/phase-1/cancel-match.md)                                                                                 | Bağımsız doğrulama geçti (29 Aralık 2026) |

- **Değişen dosyalar:** VP-008: `server/db/schema.sql`, `server/matches.ts`, `server/api-error.ts`, `src/lib/matches.ts`, `src/screens/match-detail-screen.tsx`. VP-006: `src/screens/edit-match-screen.tsx`, `src/app/matches/[id]/edit.tsx`, `server/matches.ts`, `server/api-error.ts`, `src/lib/api.ts`, `src/lib/matches.ts`, `src/components/match-form.tsx`, `src/screens/match-detail-screen.tsx`, `src/app/_layout.tsx`. VP-007: `server/matches.ts`, `src/lib/matches.ts`, `src/screens/match-detail-screen.tsx`.
- **Ek kontroller:** `pnpm test:native` 1/1 ve `pnpm exec tsc --noEmit` geçti. Yerel geliştirme veritabanına `node server/db/migrate.js` (tarihsel olarak `tsx server/db/migrate.ts`) ile eksik uygulama tabloları eklendi.
- **Açık kontroller:** Fiziksel Android’de Expo Go ile görünen ad, tarih/saat seçicileri, yayımlama, katılımcı listesi, düzenleme ve onaylı iptal denenmedi. Katılımcı davranışına bağlı senaryolar Aşama 4 ile birleşince ayrıca doğrulanır.

### Aşama 4 — Oyuncu, atomik kontenjan ve yedek teklifi

- **Hedef:** Liste/detay, asil katılım/ayrılma, yedek ve teklif.
- **Beklenen çıktı:** İlgili spec’ler; gerçek test PostgreSQL’i ile eşzamanlılık kanıtı.
- **Sorumlu:** Product Owner; mobil/sunucu TDD ajanları; bağımsız doğrulayıcı.
- **Bağımlılık:** Aşama 2 test PostgreSQL’i; VP-004 maç sözleşmesi. Backlog: VP-005, VP-009, VP-010, VP-011. VP-005 ve VP-009 spec dosyaları mevcut; VP-010 ve VP-011 spec dosyaları henüz yok.
- **Araştırma devri:** VP-005 için GoodRec referanslı liste/detay; VP-009–VP-011 için kalıcı yazılı katılım durumu ve Spond referanslı kişisel yedek teklifi. [Tasarım yönü](PROJE_HAFIZASI.md#goodrec-ve-spond).
- **Çıkış koşulu:** Kapasite yarışı ve tekrar istekleri mock’a dayanmayan test kanıtıyla doğrulanır.
- **Doğrulama kanıtı:** VP-005 (29 Aralık 2026) iki alt spec ile rol ayrımlı TDD’de tamamlandı ve bağımsız doğrulayıcıdan **PASS** aldı (`upcoming-match-list.md`: 20/20 dosya, 363/363; `match-detail.md`: 22/22 dosya, 393/393; `pnpm test:native` 1/1; `pnpm exec tsc --noEmit` temiz). VP-009 (29 Aralık 2026) üç alt spec ile tamamlandı ve bağımsız doğrulayıcıdan **PASS** aldı (`join-main-spot`, `leave-match`, `last-main-spot-race`; `pnpm test` iki kez 29/29 dosya, 499/499; `pnpm test:native` 2/2). VP-010–VP-011 henüz başlamadı.

**Aşama 4 TDD devirleri (29 Aralık 2026):**

| İş     | Alt spec                                                                       | Testler                                                                                           | Sonuç                                                           |
| ------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| VP-005 | [`specs/phase-1/upcoming-match-list.md`](specs/phase-1/upcoming-match-list.md) | `tests/upcoming-matches-api.test.ts` (8/8), `tests/upcoming-matches-screen.test.ts` (22/22)       | Bağımsız doğrulama geçti (1 tur, SHA-256 6/6 eşleşti)           |
| VP-005 | [`specs/phase-1/match-detail.md`](specs/phase-1/match-detail.md)               | `tests/match-availability-api.test.ts` (10/10), `tests/match-availability-screen.test.ts` (20/20) | Bağımsız doğrulama geçti (1 tur, SHA-256 4/4 eşleşti)           |
| VP-009 | [`specs/phase-1/join-main-spot.md`](specs/phase-1/join-main-spot.md)           | `tests/join-main-spot-api.test.js`, `tests/join-main-spot-screen.test.js`                         | Bağımsız doğrulama geçti                                        |
| VP-009 | [`specs/phase-1/leave-match.md`](specs/phase-1/leave-match.md)                 | `tests/leave-match-api.test.js`, `tests/leave-match-screen.test.js`                               | Bağımsız doğrulama geçti                                        |
| VP-009 | [`specs/phase-1/last-main-spot-race.md`](specs/phase-1/last-main-spot-race.md) | `tests/last-main-spot-race-api.test.js`, `tests/last-main-spot-race-screen.test.js`               | Bağımsız doğrulama geçti; katılım kilidi yarışı zaten karşıladı |

- **Değişen dosyalar (VP-005):** `server/matches.ts`, `src/lib/matches.ts`, `src/screens/upcoming-matches-screen.tsx`, `src/screens/sign-in-screen.tsx`, `src/screens/match-detail-screen.tsx`. Test uyum güncellemeleri: `tests/helpers/native-modules.ts`, `tests/sign-out.test.ts`, `tests/display-name-screen.test.ts`, `tests/publish-match-screen.test.ts`, `tests/participants-screen.test.ts`.
- **Değişen dosyalar (VP-009):** `server/matches.js`, `src/lib/matches.js`, `src/screens/match-detail-screen.jsx`, `src/screens/upcoming-matches-screen.jsx`. Test uyum: `tests/match-detail-screen.test.js` (maç yükleme ile katılımcı yüklemesi ayrıldı), `tests/upcoming-matches-api.test.js` (paralel yazmalara karşı boş liste kontrolü).
- **Açık kontroller:** 29 Aralık 2026 kullanıcı Android denemesinde giriş geçti, karşılama listesi `Maçlar yüklenemedi` gösterdi. Aynı gün yerel tarayıcıda liste ve detay geçti. Android’de listenin yeniden denenmesi, aşağı çekerek/dönüşte yenileme, büyük yazı, 48 × 48 dp dokunma hedefi ve TalkBack hâlâ açık. VP-009 `Katıl` / `Ayrıl` fiziksel Android’de henüz denenmedi. Canlı backend değişikliklerini alması için API yeniden başlatılmalıdır.

### Aşama 5 — Android hazır olma, iPhone ve gerçek pilot

- **Hedef:** İlk hazır olma kontrolü; ayrı iPhone kanıtı; grup bulununca gerçek pilot.
- **Beklenen çıktı:** Tam test paketi raporu; fiziksel cihazda Expo Go ile manuel çekirdek akış sonucu.
- **Sorumlu:** Bağımsız doğrulayıcı (test); Project Manager (cihaz kaydı); Product Manager (gerçek pilot gözlemi). Manuel kontrolü kimin yapacağı **atanacak**.
- **Bağımlılık:** Aşama 3 ve 4 kanıtı. Android telefon + Expo Go mevcut. iPhone henüz yok.
- **Çıkış koşulu:** İlk hazır olma için geçen bağımsız test raporu **ve** eldeki fiziksel cihazda Expo Go ile çekirdek maç açma/katılımın manuel doğrulanması gerekir. `iPhone ve Android doğrulaması tamamlandı` yalnızca iki fiziksel platform kanıtı varsa yazılır.
- **Kullanılabilirlik kontrolü:** Aşama 3–4 uygulandığında çekirdek Android testine yardım almadan maç yayımlama ve oyuncunun listeye dönüp kendi yer durumunu anlayabilmesi gözlemini ekle. [Manuel senaryo](PROJE_HAFIZASI.md#goodrec-ve-spond).
- **Doğrulama kanıtı:** VP-005 ve VP-009 bağımsız test doğrulamaları geçti. Aşama 5 fiziksel cihaz kontrolü henüz yapılmadı. VP-010–VP-011 henüz başlamadı.

**Aşama 4 TDD devirleri (29 Aralık 2026):**

| İş     | Alt spec                                                                       | Testler                                                                                           | Sonuç                                                 |
| ------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| VP-005 | [`specs/phase-1/upcoming-match-list.md`](specs/phase-1/upcoming-match-list.md) | `tests/upcoming-matches-api.test.ts` (8/8), `tests/upcoming-matches-screen.test.ts` (22/22)       | Bağımsız doğrulama geçti (1 tur, SHA-256 6/6 eşleşti) |
| VP-005 | [`specs/phase-1/match-detail.md`](specs/phase-1/match-detail.md)               | `tests/match-availability-api.test.ts` (10/10), `tests/match-availability-screen.test.ts` (20/20) | Bağımsız doğrulama geçti (1 tur, SHA-256 4/4 eşleşti) |

- **Değişen dosyalar (VP-005):** `server/matches.ts`, `src/lib/matches.ts`, `src/screens/upcoming-matches-screen.tsx`, `src/screens/sign-in-screen.tsx`, `src/screens/match-detail-screen.tsx`. Test uyum güncellemeleri: `tests/helpers/native-modules.ts`, `tests/sign-out.test.ts`, `tests/display-name-screen.test.ts`, `tests/publish-match-screen.test.ts`, `tests/participants-screen.test.ts`.
- **Açık kontroller:** 29 Aralık 2026 kullanıcı Android denemesinde giriş geçti, karşılama listesi `Maçlar yüklenemedi` gösterdi. Aynı gün yerel tarayıcıda liste ve detay geçti. Android’de listenin yeniden denenmesi hâlâ açık. Cihaz listesi geçti diye yazılmaz.
- **Gerçek pilot:** Grup yok. Yerel hazır olma, gerçek pilot tamamlandı anlamına gelmez.

## İş durumu (backlog kimlikleri)

Kabul kriterleri [`BACKLOG.md`](BACKLOG.md) ve [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md) altındadır; buraya kopyalanmaz.

| Kimlik | Durum  | Spec                                                                                                                                                                                                                 | TDD                                                                               |
| ------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| VP-001 | Hazır  | [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md) var                                                                                                                                                           | Testler ve fiziksel Android giriş kontrolü geçti                                  |
| VP-002 | Hazır  | [`specs/phase-1/display-name.md`](specs/phase-1/display-name.md)                                                                                                                                                     | Uygulandı; testler geçti                                                          |
| VP-003 | Hazır  | [`specs/phase-1/sign-out.md`](specs/phase-1/sign-out.md); diğer yollar backlog’da                                                                                                                                    | Çıkış doğrulandı; oturumun sürmesi ve maç ekranı koruması açık                    |
| VP-004 | Hazır  | [`specs/phase-1/publish-match.md`](specs/phase-1/publish-match.md), [`specs/phase-1/publish-match-form.md`](specs/phase-1/publish-match-form.md)                                                                     | Uygulandı; testler geçti                                                          |
| VP-005 | Hazır  | [`specs/phase-1/upcoming-match-list.md`](specs/phase-1/upcoming-match-list.md), [`specs/phase-1/match-detail.md`](specs/phase-1/match-detail.md)                                                                     | Bağımsız doğrulama geçti; Android liste hatası bildirildi, tarayıcı listesi geçti |
| VP-006 | Hazır  | [`specs/phase-1/update-match.md`](specs/phase-1/update-match.md)                                                                                                                                                     | Bağımsız doğrulama geçti                                                          |
| VP-007 | Hazır  | [`specs/phase-1/cancel-match.md`](specs/phase-1/cancel-match.md)                                                                                                                                                     | Bağımsız doğrulama geçti (29 Aralık 2026)                                         |
| VP-008 | Hazır  | [`specs/phase-1/owner-participant-list.md`](specs/phase-1/owner-participant-list.md)                                                                                                                                 | Bağımsız doğrulama geçti                                                          |
| VP-009 | Hazır  | [`specs/phase-1/join-main-spot.md`](specs/phase-1/join-main-spot.md), [`specs/phase-1/leave-match.md`](specs/phase-1/leave-match.md), [`specs/phase-1/last-main-spot-race.md`](specs/phase-1/last-main-spot-race.md) | Bağımsız doğrulama geçti (29 Aralık 2026); fiziksel cihaz kontrolü açık           |
| VP-010 | Hazır  | `specs/phase-1/join-waitlist.md` henüz yok                                                                                                                                                                           | VP-009 ve Aşama 2                                                                 |
| VP-011 | Hazır  | önerilen yollar backlog’da; dosya yok                                                                                                                                                                                | VP-009, VP-010 ve Aşama 2                                                         |
| VP-012 | Taslak | yok                                                                                                                                                                                                                  | İlk teslim Hazır işi değil                                                        |
| VP-013 | Taslak | yok                                                                                                                                                                                                                  | İlk teslim Hazır işi değil                                                        |
| VP-014 | Taslak | yok                                                                                                                                                                                                                  | İlk iki teslim dışı                                                               |

Ürün kuralı blokesi olan ilk teslim maddesi yok.

## Doğrulama

| Kontrol                              | Sonuç                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bağımsız Vitest / `pnpm test` raporu | Aşama 2: 7 dosya, 100/100; iki çalıştırma. Aşama 3: VP-008 sonrası 224/224, VP-006 sonrası 303/303, VP-007 sonrası 333/333 bağımsız geçti. Aşama 4 VP-005 (29 Aralık 2026): `upcoming-match-list` 20/20 dosya (363/363), `match-detail` **22/22 dosya (393/393) PASS**. CORS düzeltmesi sonrası aynı gün `pnpm test` 23 dosya / 398/398. VP-009 sonrası bağımsız doğrulayıcı iki kez 29 dosya / 499/499. |
| Mobil test / `pnpm test:native`      | Expo SDK 58 `jest-expo`: VP-009 sonrası 2/2. Vitest mobil koşucuya dönüştürülmedi.                                                                                                                                                                                                                                                                                                                       |
| Fiziksel Android + Expo Go Aşama 2   | 28 Aralık 2026: açılış, giriş ve normal çıkış kullanıcı tarafından doğrulandı. Çekirdek maç akışı Aşama 5’te doğrulanacak.                                                                                                                                                                                                                                                                               |
| Fiziksel iPhone + Expo Go            | Cihaz yok. Kontrol yapılmadı.                                                                                                                                                                                                                                                                                                                                                                            |
| İlk hazır olma kontrolü              | Geçmedi. Test raporu ve cihaz kanıtı yok.                                                                                                                                                                                                                                                                                                                                                                |
| İki platform doğrulaması             | Tamamlanmadı.                                                                                                                                                                                                                                                                                                                                                                                            |

Sıradaki cihaz eylemi (Aşama 2 ve ürün akışı hazır olunca): çekirdek akışı fiziksel Android’de Expo Go ile manuel dene; sonucu, başarılı veya başarısız, bu dosyaya kaydet. Henüz yapılmamış kontrol sonuç olarak yazılmaz.

## Açık riskler ve blokeler

| Konu                                                                    | Etki                                                                           | Takip sahibi                | Sıradaki adım                                                                |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------- | ---------------------------------------------------------------------------- |
| Android hata metni ve erişilebilirlik için ayrı güncel cihaz kanıtı yok | Aşama 5 kullanılabilirlik kontrolünde doğrulanmalı                             | Uygulayan model + kullanıcı | Hatalı giriş mesajı, büyük yazı ve TalkBack’i fiziksel cihazda kontrol et    |
| iPhone henüz yok                                                        | İki platform doğrulaması açık kalır; Android ilk denemesini bekletmez          | Project Manager             | Cihaz gelince aynı çekirdek akışı Expo Go ile tekrarla ve sonucu ayrı kaydet |
| Gerçek pilot grubu yok                                                  | Gerçek pilot gözlemi yapılamaz; yerel geliştirme ve Android denemesi beklenmez | Product Manager + kullanıcı | Grup bulununca dış erişim yöntemini seç                                      |
| Harcama                                                                 | Önceden kullanıcı onayı yoksa harcama yapılmaz                                 | Kullanıcı                   | Ücretli katman veya servis gerekirse önce onay iste                          |

## Cihaz hazırlığı

- **Android:** Fiziksel telefon ve Expo Go mevcut. 28 Aralık 2026’da açılış, giriş ve çıkış kullanıcı tarafından yeniden doğrulandı. Kontrast ve diğer erişilebilirlik durumları için ayrıntılı kontrol Aşama 5’te.
- **iPhone:** Daha sonra gelecek. Doğrulama kapsamda kalır; ayrı fiziksel kanıt ister.
- **Manuel kontrol sorumlusu:** Kullanıcı.
- **Yerel ağ:** Telefon ve bilgisayar aynı ağda olmalı. 28 Aralık 2026 18:02 itibarıyla Wi-Fi adresi `192.168.0.6`; `.env` içindeki `EXPO_PUBLIC_API_URL` buna güncellendi. Adres değişirse Expo Go için `.env` güncel LAN adresini göstermeli ve Expo yeniden başlatılmalı; Vitest bu ayara bağlı değildir.

## İhtiyaç duyulan kararlar

Tarih veya efor tahmini için kapasite ve hedef tarih gerekir; bunlar bilinmediği için taahhüt yok. Aşama 2 ortam yanıtları alındı. Harcama gerekirse önceden onay.
