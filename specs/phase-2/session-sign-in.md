# Yerel sunucuda deneme hesabı oturumu

## Summary

Önceden eklenmiş bir deneme hesabı, yerel sunucuya e-posta ve parola göndererek oturum açar. Yanlış kimlik bilgisi ve herkese açık kayıt reddedilir; korunan oturum kontrolü geçerli bir oturum ister.

## Scope

Bu spec Aşama 2 yerel sunucu oturumunu kapsar: tohumlanmış deneme hesabının e-posta ve parola ile giriş yapması, yanlış kimlik bilgisinin başarısız olması, herkese açık kaydın reddedilmesi ve korunan oturum kontrolünün oturum istemesi. Türkçe giriş ekranı `specs/phase-1/sign-in.md` içindedir ve bu spec onu yeniden yazmaz.

## Acceptance criteria

- Tohumlanmış bir deneme hesabının geçerli e-postası ve doğru parolası yerel sunucuya gönderildiğinde sistem o hesap için oturum açmalıdır.
- Başarılı girişten sonra sistem, açılan oturumun o deneme hesabına ait olduğunu göstermelidir.
- Geçerli bir oturum varken korunan oturum kontrolü başarılı olmalıdır.
- Geçerli bir oturum varken korunan oturum kontrolü, oturumdaki deneme hesabını tanımlamalıdır.
- Oturum yokken korunan oturum kontrolü isteği reddetmelidir.
- Herkese açık kayıt isteği reddedilmelidir.
- Herkese açık kayıt isteği yeni bir hesap oluşturmamalıdır.
- Herkese açık kayıt isteği oturum açmamalıdır.

## Edge cases and error handling

- Kayıtlı bir e-posta ile yanlış parola gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Kayıtlı olmayan bir e-posta gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Yanlış e-posta ile yanlış parola gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Yanlış e-posta ile yanlış parola için başarısız giriş sonucu aynı türde olmalıdır; hangisinin yanlış olduğu ayırt edilmemelidir.
- E-posta boş gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Parola boş gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- E-posta ve parola birlikte boş gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Başarısız girişten sonra korunan oturum kontrolü, o başarısız denemeden bir oturum üretmemelidir.
- Başarısız girişten sonra aynı deneme hesabı doğru e-posta ve parola ile yeniden giriş yapabilmelidir.
- Ardışık başarısız giriş denemelerinden sonra sistem hesabı kilitlememelidir; doğru kimlik bilgisiyle giriş yine mümkün olmalıdır.
- Geçersiz veya bozulmuş bir oturum bilgisiyle korunan oturum kontrolü isteği reddetmelidir.
- Herkese açık kayıt, daha önce kullanılmamış bir e-posta ile gelse bile reddedilmelidir.

## Out of scope

- Türkçe giriş ekranı, alanlar ve ekrandaki hata metinleri (`specs/phase-1/sign-in.md`, VP-001)
- Görünen ad sorma veya kaydetme (VP-002)
- Oturumun uygulama yeniden açılınca sürmesi, çıkış ve çıkış sonrası korunan ekranlar (VP-003)
- Maç yayımlama, liste, detay, katılım, yedek ve teklif
- Yerel test PostgreSQL’ine iki ayrı bağlantının aynı anda kabul edilmesi (`specs/phase-2/postgres-concurrency.md`)
- Fiziksel cihaz ve Expo Go manuel kontrolü
- Sunucu framework’ü veya kimlik kütüphanesinin yeniden seçilmesi

## Context / notes

- Kaynak kararlar: `PROJE_HAFIZASI.md` (Aşama 2, dil ve hesaplar), `SORU_CEVAP_HAFIZASI.md` (Q-011, Q-012, Q-033, Q-048, Q-049, Q-059), `TESLIM_PLANI.md`.
- İlk teslimde yalnızca önceden eklenmiş deneme hesapları vardır; uygulama içi kayıt yoktur.
- Cihaz oturum kanıtında kullanılan deneme hesabı `oyuncu1@vplan.local` olarak kayda geçmiştir. Tohum hesaplarının e-posta ve parolaları yerel tohum verisindedir.
- `pnpm test` Vitest çalıştırır. Testler `tests/` altındadır. Vitest yapılandırması `DATABASE_URL` değerini yerel test veritabanına yönlendirir.
- Yerel sunucu ve test veritabanı ayaktayken bu davranış Vitest ile gözlenebilir: giriş sonucu, oluşan veya oluşmayan oturum, korunan kontrolün kabul veya reddi, kayıt isteğinin reddi.
- Kabul ve kenar maddeleri gözlenebilir sonuç ister; belirli bir HTTP yolu, çerez adı veya kütüphane çağrısı şart koşulmaz.
