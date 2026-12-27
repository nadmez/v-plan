# Deneme hesabıyla giriş

## Summary

Önceden eklenmiş bir deneme hesabı, giriş ekranında e-posta ve parola göndererek oturum açar. İlk pilot böylece uygulama içi kayıt olmadan başlar; geçersiz deneme korunan oturuma geçemez.

## Scope

Bu spec yalnızca VP-001’deki tek davranışı kapsar: giriş yapmamış kullanıcının gördüğü giriş ekranında e-posta ve parolanın gönderilmesi. İlk teslimde yalnızca önceden eklenmiş deneme hesapları vardır. Görünen ad (VP-002), oturumun sürmesi, çıkış ve maç ekranları bu spec’in dışındadır.

## Acceptance criteria

- Giriş yapmamış kullanıcıya sistem Türkçe bir giriş ekranı göstermelidir.
- Giriş ekranı e-posta alanı, parola alanı ve bu iki değeri gönderme eylemi sunmalıdır.
- Önceden eklenmiş bir deneme hesabının geçerli e-postası ve doğru parolası gönderildiğinde sistem kullanıcıyı giriş yapmış saymalıdır.
- Başarılı girişten sonra kullanıcı giriş ekranındaki hata durumunda kalmamalıdır.
- Başarılı girişten sonra kullanıcı giriş yapmamış durumda kalmamalıdır.
- Giriş ekranındaki kullanıcıya görünen metinler Türkçe olmalıdır.

## Edge cases and error handling

- E-posta boş gönderildiğinde sistem isteği reddetmelidir; kullanıcı giriş yapmamış kalmalıdır.
- Parola boş gönderildiğinde sistem isteği reddetmelidir; kullanıcı giriş yapmamış kalmalıdır.
- E-posta ve parola birlikte boş gönderildiğinde sistem isteği reddetmelidir; kullanıcı giriş yapmamış kalmalıdır.
- E-posta biçimi geçersiz olduğunda sistem isteği reddetmelidir; kullanıcı giriş yapmamış kalmalıdır.
- Kayıtlı olmayan bir e-posta gönderildiğinde sistem genel bir hata göstermelidir; kullanıcı giriş yapmamış kalmalıdır.
- Kayıtlı bir e-posta ile yanlış parola gönderildiğinde sistem genel bir hata göstermelidir; kullanıcı giriş yapmamış kalmalıdır.
- Yanlış e-posta ile yanlış parola için gösterilen genel hata aynı türde olmalıdır; hangisinin yanlış olduğu ayırt edilmemelidir.
- Genel hata gösterildikten sonra kullanıcı yeniden e-posta ve parola gönderebilmelidir.
- Ardışık başarısız giriş denemelerinden sonra sistem hesabı kilitlememelidir; kullanıcı yeniden deneyebilmelidir.
- Bağlantı kurulamadığında sistem bağlantı hatası göstermelidir; kullanıcı giriş yapmamış kalmalıdır.
- Bağlantı hatası, yanlış kimlik bilgisi için gösterilen genel hatadan ayırt edilebilir olmalıdır.

## Out of scope

- Uygulama içi kayıt ve yeni hesap oluşturma
- Görünen ad sorma, kaydetme veya doğrulama (VP-002)
- Başarılı girişten sonraki ekranın görünen ad istemi veya yaklaşan maç listesi olması
- Oturumun uygulama yeniden açılınca sürmesi
- Çıkış ve çıkış sonrası korunan ekranlar
- Maç yayımlama, liste, detay, katılım, yedek, teklif
- Takip, push bildirimi ve ödeme
- Sunucu framework’ü, kimlik doğrulama kütüphanesi, veri deposu veya Expo SDK seçimi

## Context / notes

- Backlog maddesi: VP-001. Kaynak kararlar: `PROJE_HAFIZASI.md` (dil ve hesaplar), `BACKLOG.md`, `SORU_CEVAP_HAFIZASI.md` (Q-012, Q-033, Q-046–Q-049).
- İlk teslim arayüzü yalnızca Türkçedir. Deneme hesapları önceden eklenir; bu spec hesapların nasıl eklendiğini tanımlamaz.
- Başarılı girişten sonra görünen adı olmayan hesap için sonraki ekran VP-002’dir; görünen adı olan hesap için sonraki ekran yaklaşan maç listesidir. Bu spec yalnızca girişin başarılı olduğunu ve kullanıcının giriş hata durumunda kalmadığını gözlemler.
- Kabul ve kenar maddeleri, daha sonra Vitest ile gözlenebilir davranış olarak doğrulanacak şekilde yazılmıştır: görünür metin, giriş yapılmış / yapılmamış durum, hata türü ve yeniden deneme. Test koşucusu kurulumu bu spec’in konusu değildir.
