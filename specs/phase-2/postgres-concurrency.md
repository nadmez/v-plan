# Yerel test PostgreSQL eşzamanlı bağlantı

## Summary

Yerel test PostgreSQL, aynı anda iki ayrı bağlantıyı kabul eder. Aşama 2 böylece sonraki kapasite yarışı testlerinin gerçek ayrı bağlantılarla koşabileceğini kanıtlar.

## Scope

Bu spec yalnızca Aşama 2 test altyapısı davranışını kapsar: yerel test PostgreSQL’inin iki ayrı bağlantıyı aynı anda kabul etmesi. Oturum girişi `specs/phase-2/session-sign-in.md` içindedir. Son asil veya son yedek yer yarışı bu spec’in dışındadır.

## Acceptance criteria

- Yerel test PostgreSQL birinci bağlantıyı kabul etmelidir.
- Birinci bağlantı açıkken yerel test PostgreSQL ikinci ayrı bağlantıyı da kabul etmelidir.
- İki bağlantı aynı anda açıkken her bağlantı kendi sorgusunu tamamlayabilmelidir.
- Aynı anda açık iki bağlantı birbirinden ayrı olmalıdır; tek bağlantının yeniden kullanılması bu kanıtı karşılamamalıdır.
- Bu kontrol yerel test veritabanına bağlanmalıdır.
- Bu kontrol gerçek yerel test PostgreSQL üzerinde çalışmalıdır; sahte veya bellek içi bir yedek bu kanıtı karşılamamalıdır.

## Edge cases and error handling

- Yerel test PostgreSQL kapalı veya erişilemez olduğunda kontrol başarısız olmalıdır.
- Yalnızca bir bağlantı açılabildiğinde kontrol başarısız olmalıdır.
- İkinci bağlantı, birinci bağlantı kapanmadan kabul edilmelidir.
- İki bağlantıdan biri sorguyu tamamlayamazsa kontrol başarısız olmalıdır.
- Kontrol bittikten sonra açılan bağlantılar kapatılabilmelidir.

## Out of scope

- Deneme hesabı girişi, kayıt reddi ve korunan oturum kontrolü (`specs/phase-2/session-sign-in.md`)
- Türkçe giriş ekranı (`specs/phase-1/sign-in.md`)
- Son asil yer veya son yedek yer için eşzamanlı katılım yarışı (Aşama 4)
- Şema içeriği, maç tabloları ve iş kuralı migrasyonları
- Uzak veya yönetilen veritabanı
- Fiziksel cihaz kontrolü

## Context / notes

- Kaynak kararlar: `PROJE_HAFIZASI.md` Aşama 2 test altyapısı (“Yerel test PostgreSQL’ine ayrı bağlantılarla eşzamanlı istek koşturulabildiğini ayrıca doğrula”), `TESLIM_PLANI.md`, `SORU_CEVAP_HAFIZASI.md` Q-059.
- Yerel PostgreSQL `127.0.0.1:54329` üzerindedir. Test veritabanı `vplan_test` olarak kayda geçmiştir. `TEST_DATABASE_URL` örneği `.env.example` içindedir.
- `pnpm test` Vitest çalıştırır. Testler `tests/` altındadır. Vitest yapılandırması testleri yerel test veritabanına yönlendirir.
- Aşama 4 kapasite yarışı kanıtı mock’a dayandırılmaz; bu spec o yarışın önkoşulu olan iki ayrı eşzamanlı bağlantıyı doğrular.
- Kabul maddeleri gözlenebilir sonuç ister; belirli bir sürücü, SQL metni veya süreç kimliği alanı şart koşulmaz.
