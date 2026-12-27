# Expo Go’da deneme hesabıyla giriş

## Summary

Fiziksel Android telefondaki Expo Go uygulaması, tohumlanmış deneme hesabıyla yerel sunucuya giriş yapabilmelidir. Aynı hesap yerel web ve doğrudan API ile girebiliyorken telefon girişinin reddedilmesi Aşama 2 çıkışını bozar. Güvenilmeyen Origin veya tek başına `Origin: null` ile gelen istek oturum açmamalıdır.

## Scope

Bu spec Aşama 2’deki tek davranışı kapsar: Expo Go’nun kullandığı giriş istemcisi yardımcısı ile deneme hesabı girişinin kabul edilmesi ve başarılı girişin kullanıcıyı giriş yapmış sayması. Türkçe giriş ekranı `specs/phase-1/sign-in.md` içindedir. Yerel sunucu oturumu `specs/phase-2/session-sign-in.md` içindedir. Bu spec o dosyaları yeniden yazmaz; telefon istemcisinin girişinin Origin yüzünden reddedilmemesini ve güvenilmeyen Origin isteklerinin oturum açmamasını tanımlar.

Uygulama şeması `vplan`’dır. Geliştirme sunucusu yerel ağdaki Expo Go’dur. Bu turda bilinen LAN Expo Origin değeri `exp://192.168.0.8:8081`’dir.

## Acceptance criteria

- Tohumlanmış `oyuncu1@vplan.local` hesabının doğru parolası `Deneme1234` ile yerel sunucuya gönderildiğinde sistem o hesap için oturum açmalıdır.
- Aynı parola ile `oyuncu2@vplan.local` girişi de oturum açmalıdır.
- Origin başlığı olmayan geçerli deneme hesabı girişi oturum açmalıdır.
- Origin değeri `vplan://` olan geçerli deneme hesabı girişi oturum açmalıdır.
- Origin değeri `exp://192.168.0.8:8081` olan geçerli deneme hesabı girişi oturum açmalıdır.
- Origin değeri `null` iken `expo-origin` değeri `vplan://` olan geçerli deneme hesabı girişi oturum açmalıdır.
- Origin değeri `null` iken `expo-origin` değeri `exp://192.168.0.8:8081` olan geçerli deneme hesabı girişi oturum açmalıdır.
- Geçerli Expo tarzı deneme hesabı girişi `403` ve `MISSING_OR_NULL_ORIGIN` ile reddedilmemelidir.
- Başarılı girişten sonra sistem kullanıcıyı giriş yapmış saymalıdır.
- Başarılı girişten sonra açılan oturum o deneme hesabına ait olmalıdır.
- Giriş istemcisi yardımcısı, geçerli deneme hesabı e-postası ve doğru parola ile başarılı sonuç döndürmelidir.
- Yerel web uygulamasından aynı deneme hesabıyla giriş oturum açmaya devam etmelidir.
- Kullanıcıya görünen giriş hata metinleri Türkçe olmalıdır.
- Bu kabul maddeleri yerel sunucu ve/veya giriş istemcisi yardımcısı üzerinde Vitest ile gözlenebilir olmalıdır.

## Edge cases and error handling

- Kayıtlı bir e-posta ile yanlış parola gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Kayıtlı olmayan bir e-posta gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Yanlış e-posta ile yanlış parola için başarısız giriş sonucu aynı türde olmalıdır; hangisinin yanlış olduğu ayırt edilmemelidir.
- Yanlış e-posta veya parola için giriş istemcisi yardımcısı genel bir kimlik bilgisi hatası döndürmelidir.
- E-posta boş gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Parola boş gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- E-posta ve parola birlikte boş gönderildiğinde sistem girişi reddetmelidir; oturum açılmamalıdır.
- Başarısız girişten sonra aynı deneme hesabı doğru e-posta ve parola ile yeniden giriş yapabilmelidir.
- Ardışık başarısız giriş denemelerinden sonra sistem hesabı kilitlememelidir; doğru kimlik bilgisiyle giriş yine mümkün olmalıdır.
- Bağlantı kurulamadığında giriş istemcisi yardımcısı bağlantı hatası döndürmelidir; kullanıcı giriş yapmamış kalmalıdır.
- Bağlantı hatası, yanlış kimlik bilgisi için dönen genel hatadan ayırt edilebilir olmalıdır.
- Origin değeri `null` olan ve güvenilir `expo-origin` taşımayan geçerli deneme hesabı girişi oturum açmamalıdır.
- Origin değeri `https://evil.example` olan geçerli deneme hesabı girişi oturum açmamalıdır.
- Origin değeri `null` iken `expo-origin` değeri `vplan://` olan yanlış parola girişi oturum açmamalıdır.
- Origin değeri `null` iken `expo-origin` değeri `vplan://` olan bilinmeyen e-posta girişi oturum açmamalıdır.
- Herkese açık kayıt isteği reddedilmelidir; yeni hesap oluşmamalıdır; oturum açılmamalıdır.

## Out of scope

- Türkçe giriş ekranının yeniden tasarımı (`specs/phase-1/sign-in.md`, VP-001)
- Yerel sunucu oturumunun ilk kurulumu (`specs/phase-2/session-sign-in.md`)
- Görünen ad sorma veya kaydetme (VP-002)
- Oturumun uygulama yeniden açılınca sürmesi, çıkış ve çıkış sonrası korunan ekranlar (VP-003)
- Maç yayımlama, liste, detay, katılım, yedek ve teklif
- Uygulama içi kayıt açılması
- iPhone doğrulaması
- Fiziksel Expo Go kontrolünün otomatikleştirilmesi
- Sunucu framework’ü veya kimlik kütüphanesinin yeniden seçilmesi

## Context / notes

- Kaynak kararlar: `PROJE_HAFIZASI.md` (Aşama 2, dil ve hesaplar), `SORU_CEVAP_HAFIZASI.md` (Q-012, Q-032, Q-033, Q-044, Q-048, Q-058, Q-060), `specs/phase-1/sign-in.md`, `specs/phase-2/session-sign-in.md`.
- Deneme hesapları tohumlanmıştır. Parola değişmedi. Yerel web ve doğrudan API girişi `oyuncu1@vplan.local` / `Deneme1234` ile çalışır. Fiziksel Android Expo Go girişi şu an başarısızdır.
- Gözlenen telefon hatası, yerel kimlik sunucusunun Origin eksik veya `null` olan Expo / React Native girişini `403` `MISSING_OR_NULL_ORIGIN` ile reddetmesiyle uyumludur. Origin olmayan, Origin `vplan://` veya Origin `exp://192.168.0.8:8081` olan doğrudan API girişi başarılıdır. Origin `null` isteği, yanında `expo-origin: vplan://` gelse bile şu an başarısızdır.
- `Origin: null` tek başına tarayıcı CSRF tarzı istek gibi durabilir; bu yüzden oturum yalnızca aynı istek güvenilir bir Expo origin de taşıyorsa açılır. Güvenilir örnekler: `expo-origin: vplan://` ve LAN Expo origin `exp://192.168.0.8:8081`.
- `pnpm test` Vitest çalıştırır. Testler `tests/` altındadır. Vitest yapılandırması `DATABASE_URL` değerini yerel test veritabanına yönlendirir.
- Giriş istemcisi yardımcısı `src/lib/sign-in.ts` içindedir. Expo Go bu yardımcıyı kullanır. Kabul ve kenar maddeleri gözlenebilir sonuç ister; belirli bir başlık yazma biçimi, çerez adı veya kütüphane çağrısı şart koşulmaz. Origin ve `expo-origin` değerleri, telefon isteğini Vitest’te taklit etmek için gözlem girdisidir.
- Fiziksel Android telefonda Expo Go ile `oyuncu1@vplan.local` girişinin doğrulanması manuel kontroldür. Bu kontrolü kullanıcı yapar. Otomatik cihaz kontrolü bu spec’in kabulü değildir.
