# v-plan — Teslim planı

Son güncelleme: 27 Aralık 2026  
Plan sahibi: Project Manager  
Kaynaklar: [`PROJE_HAFIZASI.md`](PROJE_HAFIZASI.md), [`SORU_CEVAP_HAFIZASI.md`](SORU_CEVAP_HAFIZASI.md), [`BACKLOG.md`](BACKLOG.md), [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md). Bu dosya kaynak aşama planını kopyalamaz; mevcut durumu, kanıtı, riskleri ve sıradaki işi izler. Yanıtlanmış soru için `SORU_CEVAP_HAFIZASI.md` dosyasına bakılır.  
Tarih ve efor taahhüdü yok. Kapasite ve gerçek pilot tarihi bilinmiyor.

## Durum özeti

**Aşama 2 cihaz kontrolü yapıldı.** Kullanıcı 27 Aralık 2026’da fiziksel Android’de Expo Go ile uygulamayı açtı ve `oyuncu1@vplan.local` ile oturum açtı. İlk denemede hatalı giriş genel hata gösterdi; sonraki deneme başarılı oldu. Ekran görüntülerinde gövde metni ve hata metni neredeyse görünmüyor. Aşama 2 işlevsel oturum kanıtı var; okunabilirlik kusuru açık.

**Sıradaki iş:** Kullanıcının karşılama ekranındaki `Çıkış` eylemini fiziksel Android Expo Go’da denemesi. Spec: [`specs/phase-1/sign-out.md`](specs/phase-1/sign-out.md). Bağımsız `pnpm test` 6 dosya, 99/99 geçti. Çıkış hatasında kullanıcı yine giriş ekranına döner (Q-061). Cihaz doğrulaması henüz yok. Expo Go giriş düzeltmesinin telefon kontrolü de açık.

Aşama 1 çıkış kanıtı:

| Kanıt                       | Durum                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [`BACKLOG.md`](BACKLOG.md)  | Var. İlk teslim maddeleri VP-001 … VP-011 **Hazır**; VP-012 … VP-014 sonraki teslim, **Taslak**.             |
| Test edilebilir ilk spec    | Var: [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md) (VP-001). Kabul kriterleri bu plana kopyalanmaz. |
| Onaylı kapsam dışı maddeler | [`BACKLOG.md`](BACKLOG.md) içinde yazılı.                                                                    |
| Blokeler ve kimin çözeceği  | [`BACKLOG.md`](BACKLOG.md) içinde yazılı. Ürün kuralı blokesi olan ilk teslim maddesi yok.                   |

## Tamamlanan işler ve kanıt

| İş                                       | Kanıt                                                   | Not                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Onaylı ürün kapsamı ve kararlar          | [`PROJE_HAFIZASI.md`](PROJE_HAFIZASI.md)                | Plan ve karar kaydı. Uygulama kanıtı değil.                                                                                    |
| İlk teslim backlog’u                     | [`BACKLOG.md`](BACKLOG.md)                              | VP-001 … VP-011 Hazır. VP-002 … VP-011 için spec dosyaları henüz yok.                                                          |
| Kapsam dışı ve blokeler                  | [`BACKLOG.md`](BACKLOG.md)                              | Aşama 1 çıkış metni var.                                                                                                       |
| İlk spec                                 | [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md)  | VP-001. Spec varlığı TDD’nin başladığı anlamına gelmez.                                                                        |
| Aşama 1                                  | Yukarıdaki dört kanıt                                   | Yalnızca dosya varlığıyla kapatıldı. Test veya cihaz sonucu yok.                                                               |
| Fiziksel Android telefon + Expo Go       | Kullanıcı teyidi, 27 Aralık 2026                        | Cihaz mevcut.                                                                                                                  |
| Aşama 2 Android Expo Go açılış ve oturum | Kullanıcı ekran görüntüleri, 27 Aralık 2026 21:28–21:29 | Uygulama açıldı. Hatalı giriş genel hata gösterdi. `oyuncu1@vplan.local` oturumu açıldı. Gövde ve hata metni düşük kontrastlı. |

| Aşama 2 yerel PostgreSQL | `pnpm db:start`; iki ayrı bağlantı testi | Port 54329. Homebrew/Docker yok; `embedded-postgres` kullanıldı. |
| Aşama 2 sunucu ve oturum | `pnpm test` 9/9; LAN `http://192.168.0.8:3000/api/health`; deneme girişi 200 | Cihaz oturumu henüz yok. |
| Bağımsız Vitest raporu | Doğrulayıcı `pnpm test`: 3 dosya, 9 test, geçti | 27 Aralık 2026. |

Henüz yok: VP-002 … VP-011 spec dosyaları. Android giriş ekranı kontrastı henüz düzeltilmedi.

## Sıradaki iş

1. **Yeniden tasarlanan ekranlar:** Giriş `/sign-in` ve oturum `/` ayrıldı. Kontrast ve hata rengi web’de kontrol edildi. Fiziksel Android kontrolü bekleniyor.
2. **VP-001 ürün TDD’si:** Spec hazır. Aşama 2 oturum kanıtı oluştu.
3. Aşama 2 ortam soruları yanıtlandı: aynı yerel ağ evet; yerel PostgreSQL izni var; manuel telefon kontrollerini kullanıcı yapacak.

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
- **Bağımlılık:** Aşama 1 çıkış kanıtı mevcut. Teknik seçimler henüz yapılmadı.
- **Çıkış koşulu:** Oturum, sunucu ve test altyapısı bağımsız doğrulayıcı raporuyla kanıtlanır. Test koşucusunun eksik olması kırmızı test kanıtı sayılmaz.
- **Doğrulama kanıtı:** Vitest 9/9 geçti. LAN sağlık ve deneme girişi bilgisayardan doğrulandı. Fiziksel cihaz kontrolü henüz yok.
- **Yeniden çalıştırma:** `pnpm db:start` (süreç açık kalır), `pnpm db:migrate`, `DATABASE_URL=postgres://vplan:vplan@127.0.0.1:54329/vplan_test pnpm db:migrate`, `pnpm db:seed`, test DB için `DATABASE_URL=$TEST_DATABASE_URL pnpm db:seed`, `pnpm server`, `pnpm start`, `pnpm test`.
- **Ürün TDD’si:** VP-001 dahil Hazır maddeler, Aşama 2 oturum ve test kanıtı olmadan TDD’ye alınmaz.

### Aşama 3 — Organizatörün maçı yönetmesi

- **Hedef:** Giriş yapmış hesabın maç yayımlaması, güncellemesi, iptali ve sahip katılımcı listesi.
- **Beklenen çıktı:** İlgili spec’ler ve bağımsız test raporları.
- **Sorumlu:** Product Owner, `spec-writer`, TDD test yazarı, kod yazarı, bağımsız doğrulayıcı.
- **Bağımlılık:** Aşama 2 oturum ve test kanıtı. Backlog: VP-004, VP-006, VP-007, VP-008. Spec yolları backlog’da; dosyalar henüz yok.
- **Çıkış koşulu:** Form, sahiplik ve güncellemede kayıt koruma davranışları bağımsız test raporunda yer alır.
- **Doğrulama kanıtı:** Henüz yok.

### Aşama 4 — Oyuncu, atomik kontenjan ve yedek teklifi

- **Hedef:** Liste/detay, asil katılım/ayrılma, yedek ve teklif.
- **Beklenen çıktı:** İlgili spec’ler; gerçek test PostgreSQL’i ile eşzamanlılık kanıtı.
- **Sorumlu:** Product Owner; mobil/sunucu TDD ajanları; bağımsız doğrulayıcı.
- **Bağımlılık:** Aşama 2 test PostgreSQL’i; VP-004 maç sözleşmesi. Backlog: VP-005, VP-009, VP-010, VP-011. Spec yolları backlog’da; dosyalar henüz yok.
- **Çıkış koşulu:** Kapasite yarışı ve tekrar istekleri mock’a dayanmayan test kanıtıyla doğrulanır.
- **Doğrulama kanıtı:** Henüz yok.

### Aşama 5 — Android hazır olma, iPhone ve gerçek pilot

- **Hedef:** İlk hazır olma kontrolü; ayrı iPhone kanıtı; grup bulununca gerçek pilot.
- **Beklenen çıktı:** Tam test paketi raporu; fiziksel cihazda Expo Go ile manuel çekirdek akış sonucu.
- **Sorumlu:** Bağımsız doğrulayıcı (test); Project Manager (cihaz kaydı); Product Manager (gerçek pilot gözlemi). Manuel kontrolü kimin yapacağı **atanacak**.
- **Bağımlılık:** Aşama 3 ve 4 kanıtı. Android telefon + Expo Go mevcut. iPhone henüz yok.
- **Çıkış koşulu:** İlk hazır olma için geçen bağımsız test raporu **ve** eldeki fiziksel cihazda Expo Go ile çekirdek maç açma/katılımın manuel doğrulanması gerekir. `iPhone ve Android doğrulaması tamamlandı` yalnızca iki fiziksel platform kanıtı varsa yazılır.
- **Doğrulama kanıtı:** Henüz yok. Cihaz kontrolü yapılmadı; sonuç yazılmaz.
- **Gerçek pilot:** Grup yok. Yerel hazır olma, gerçek pilot tamamlandı anlamına gelmez.

## İş durumu (backlog kimlikleri)

Kabul kriterleri [`BACKLOG.md`](BACKLOG.md) ve [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md) altındadır; buraya kopyalanmaz.

| Kimlik | Durum  | Spec                                                       | TDD                                                 |
| ------ | ------ | ---------------------------------------------------------- | --------------------------------------------------- |
| VP-001 | Hazır  | [`specs/phase-1/sign-in.md`](specs/phase-1/sign-in.md) var | Aşama 2 oturum ve test kanıtını bekler              |
| VP-002 | Hazır  | `specs/phase-1/display-name.md` henüz yok                  | VP-001 ve Aşama 2                                   |
| VP-003 | Hazır  | önerilen yollar backlog’da; dosya yok                      | VP-001 ve Aşama 2                                   |
| VP-004 | Hazır  | `specs/phase-1/publish-match.md` henüz yok                 | VP-001, VP-002 ve Aşama 2                           |
| VP-005 | Hazır  | önerilen yollar backlog’da; dosya yok                      | VP-001, VP-003, VP-004 ve Aşama 2                   |
| VP-006 | Hazır  | `specs/phase-1/update-match.md` henüz yok                  | VP-004 ve Aşama 2                                   |
| VP-007 | Hazır  | `specs/phase-1/cancel-match.md` henüz yok                  | VP-004 ve Aşama 2                                   |
| VP-008 | Hazır  | `specs/phase-1/owner-participant-list.md` henüz yok        | VP-004 ve Aşama 2                                   |
| VP-009 | Hazır  | önerilen yollar backlog’da; dosya yok                      | VP-003, VP-004, VP-005 ve Aşama 2 test PostgreSQL’i |
| VP-010 | Hazır  | `specs/phase-1/join-waitlist.md` henüz yok                 | VP-009 ve Aşama 2                                   |
| VP-011 | Hazır  | önerilen yollar backlog’da; dosya yok                      | VP-009, VP-010 ve Aşama 2                           |
| VP-012 | Taslak | yok                                                        | İlk teslim Hazır işi değil                          |
| VP-013 | Taslak | yok                                                        | İlk teslim Hazır işi değil                          |
| VP-014 | Taslak | yok                                                        | İlk iki teslim dışı                                 |

Ürün kuralı blokesi olan ilk teslim maddesi yok.

## Doğrulama

| Kontrol                                             | Sonuç                                                                                                                                                                   |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bağımsız Vitest / `pnpm test` raporu                | TDD pipeline sonrası geçti. 4 dosya, 43 test. 27 Aralık 2026.                                                                                                           |
| Mobil test yolu (Vitest)                            | Çalışmadı. Vitest/`rolldown`, `react-native/index.js` içindeki Flow sözdizimini ayrıştıramadı. Aday: `jest-expo`. `pnpm test` Vitest olarak kaldı.                      |
| Fiziksel Android + Expo Go Aşama 2 açılış ve oturum | Geçti, 27 Aralık 2026. Uygulama açıldı; hatalı giriş genel hata gösterdi; `oyuncu1` oturumu açıldı. Gövde ve hata metni düşük kontrastlı. Çekirdek maç akışı henüz yok. |
| Fiziksel iPhone + Expo Go                           | Cihaz yok. Kontrol yapılmadı.                                                                                                                                           |
| İlk hazır olma kontrolü                             | Geçmedi. Test raporu ve cihaz kanıtı yok.                                                                                                                               |
| İki platform doğrulaması                            | Tamamlanmadı.                                                                                                                                                           |

Sıradaki cihaz eylemi (Aşama 2 ve ürün akışı hazır olunca): çekirdek akışı fiziksel Android’de Expo Go ile manuel dene; sonucu, başarılı veya başarısız, bu dosyaya kaydet. Henüz yapılmamış kontrol sonuç olarak yazılmaz.

## Açık riskler ve blokeler

| Konu                                                             | Etki                                                                           | Takip sahibi                | Sıradaki adım                                                                                          |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------ |
| Android giriş ekranında gövde ve hata metni neredeyse görünmüyor | Pilot kullanılabilirliği düşer; hata durumu ayırt edilemez                     | Uygulayan model + kullanıcı | Kontrastı düzelt; hata metnini ayrı renkle göster                                                      |
| Vitest mobil yolu başarısız                                      | Temsili mobil birim testi yok                                                  | Uygulayan model             | `jest-expo` aday olarak kayıtlı; koşucu kullanıcı kararı olmadan değişmez                              |
| iPhone henüz yok                                                 | İki platform doğrulaması açık kalır; Android ilk denemesini bekletmez          | Project Manager             | Cihaz gelince aynı çekirdek akışı Expo Go ile tekrarla ve sonucu ayrı kaydet                           |
| Gerçek pilot grubu yok                                           | Gerçek pilot gözlemi yapılamaz; yerel geliştirme ve Android denemesi beklenmez | Product Manager + kullanıcı | Grup bulununca dış erişim yöntemini seç                                                                |
| Vitest mobil yolu kanıtlanmadı                                   | Temsili mobil test çalışmayabilir                                              | Uygulayan model             | Seçilen Expo kurulumunda mobil testi dene; çalışmazsa engeli kaydet, koşucuyu kendiliğinden değiştirme |
| Harcama                                                          | Önceden kullanıcı onayı yoksa harcama yapılmaz                                 | Kullanıcı                   | Ücretli katman veya servis gerekirse önce onay iste                                                    |

## Cihaz hazırlığı

- **Android:** Fiziksel telefon ve Expo Go mevcut. 27 Aralık 2026’da Expo Go ile açılış ve deneme hesabı oturumu doğrulandı. Giriş ekranı kontrastı yetersiz.
- **iPhone:** Daha sonra gelecek. Doğrulama kapsamda kalır; ayrı fiziksel kanıt ister.
- **Manuel kontrol sorumlusu:** Kullanıcı.
- **Yerel ağ:** Kullanıcı telefon ile bu bilgisayarın aynı yerel ağda olduğunu doğruladı. Bilgisayar LAN adresi bu turda `192.168.0.8` göründü.

## İhtiyaç duyulan kararlar

Tarih veya efor tahmini için kapasite ve hedef tarih gerekir; bunlar bilinmediği için taahhüt yok. Aşama 2 ortam yanıtları alındı. Harcama gerekirse önceden onay.
