# Karşılama ekranından çıkış

## Summary

Giriş yapmış kullanıcı, karşılama ekranındaki `Çıkış` eylemiyle oturumu kapatır ve giriş ekranını görür. Çıkış isteği başarısız olsa bile kullanıcı çıkış yapılmış sayılır.

## Scope

Bu spec VP-003 içindeki tek davranışı kapsar: giriş yapmış kullanıcının karşılama ekranından çıkış yapması ve ardından giriş ekranını görmesi. Oturumun uygulama yeniden açılınca sürmesi ve maç listesi/detay koruması ayrı spec’lerdedir; bu dosya onları yazmaz.

Şu an başarılı girişten sonra karşılama durumu `Giriş yapıldı` metnini gösterir ve çıkış kontrolü yoktur. Bu spec o duruma çıkış ekler.

## Acceptance criteria

- Giriş yapmış kullanıcıya gösterilen karşılama ekranı görünür `Çıkış` eylemini sunmalıdır.
- Karşılama ekranındaki kullanıcıya görünen metinler Türkçe olmalıdır.
- `Çıkış` eyleminin dokunma hedefi en az 48 × 48 dp olmalıdır.
- Giriş yapmış kullanıcı `Çıkış` eylemini kullandığında sistem kullanıcıyı çıkış yapmış saymalıdır.
- Başarılı çıkıştan sonra kullanıcı giriş ekranını görmelidir.
- Başarılı çıkıştan sonra kullanıcı karşılama durumundaki `Giriş yapıldı` metnini görmemelidir.
- Başarılı çıkıştan sonra kullanıcı giriş yapmış durumda kalmamalıdır.
- Başarılı çıkıştan sonra giriş ekranı e-posta alanı, parola alanı ve bu iki değeri gönderme eylemini sunmalıdır.
- Çıkış yapmış kullanıcıya sistem Türkçe giriş ekranı göstermelidir.
- Bu kabul maddeleri Vitest ile gözlenebilir olmalıdır: görünür metin, görünür kontrol, giriş yapılmış / yapılmamış durum ve giriş ekranının görünmesi.

## Edge cases and error handling

- Çıkış sırasında bağlantı kurulamadığında sistem yine de kullanıcıyı çıkış yapmış saymalıdır.
- Çıkış sırasında bağlantı kurulamadığında kullanıcı giriş ekranını görmelidir.
- Çıkış sırasında bağlantı kurulamadığında kullanıcı karşılama durumundaki `Giriş yapıldı` metnini görmemelidir.
- Sunucu çıkış isteğini reddettiğinde veya istek başarısız olduğunda sistem yine de kullanıcıyı çıkış yapmış saymalıdır.
- Sunucu çıkış isteğini reddettiğinde veya istek başarısız olduğunda kullanıcı giriş ekranını görmelidir.
- Sunucu çıkış isteğini reddettiğinde veya istek başarısız olduğunda kullanıcı karşılama durumundaki `Giriş yapıldı` metnini görmemelidir.
- Başarılı veya başarısız çıkıştan sonra aynı deneme hesabı geçerli e-posta ve doğru parola ile yeniden giriş yapabilmelidir.
- Giriş yapmamış kullanıcıya gösterilen giriş ekranı `Çıkış` eylemini sunmamalıdır.

## Out of scope

- Oturumun uygulama yeniden açılınca sürmesi (`specs/phase-1/session-persist.md`, VP-003)
- Maç listesi ve maç detayının giriş istemesi (`specs/phase-1/auth-gate.md`, VP-003, VP-005)
- Görünen ad sorma, kaydetme veya doğrulama (VP-002)
- Çıkış için onay diyaloğu
- Maç yayımlama, liste, detay, katılım, yedek ve teklif
- Takip, push bildirimi ve ödeme
- Sunucu framework’ü, kimlik doğrulama kütüphanesi, veri deposu veya Expo SDK seçimi
- Fiziksel Expo Go kontrolünün otomatikleştirilmesi

## Context / notes

- Backlog maddesi: VP-003. Kaynak kararlar: `PROJE_HAFIZASI.md` (dil ve hesaplar, çıkış hatası), `BACKLOG.md`, `SORU_CEVAP_HAFIZASI.md` (Q-007, Q-032, Q-046, Q-047, Q-061).
- İlk teslim arayüzü yalnızca Türkçedir. Ana arayüz kütüphanesi React Native Paper’dır. Kullanım dik telefon içindir.
- Önceki karşılama ekranı görünür etiket olarak `Çıkış` kullanıyordu. Kayıtlı bir kural çıkış için onay diyaloğu istemez.
- Mevcut karşılama durumu `src/screens/sign-in-screen.tsx` içindedir: başarılı girişten sonra `Giriş yapıldı` gösterilir; çıkış kontrolü yoktur. Giriş ekranı kuralları `specs/phase-1/sign-in.md` içindedir.
- Q-061: bağlantı yoksa veya sunucu çıkış isteğini reddederse ya da istek başarısız olursa kullanıcı yine çıkış yapılmış sayılır ve giriş ekranı gösterilir.
- `pnpm test` Vitest çalıştırır. Testler `tests/` altındadır. Vitest yapılandırması `vitest.config.mjs` içindedir ve `tests/**/*.test.ts` dosyalarını çalıştırır. Mevcut giriş testleri `tests/sign-in.test.ts` içinde görünür metin, alan ve kontrol üzerinden ekranı gözler.
- Kabul ve kenar maddeleri gözlenebilir sonuç ister; belirli bir rota adı, çerez adı veya kütüphane çağrısı şart koşulmaz.
- Fiziksel Android telefonda Expo Go ile giriş yapıp `Çıkış` sonrası giriş ekranının görülmesi manuel kontroldür. Bu kontrolü kullanıcı yapar. Otomatik cihaz kontrolü bu spec’in kabulü değildir.
