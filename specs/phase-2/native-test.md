# Oturumsuz giriş ekranı için yerel bileşen testi

## Summary

Aşama 2 için tek bir bileşen testi, uygulamanın gerçek React Native giriş ekranının React Native Paper ile oturumsuz durumda işlenebildiğini doğrular. Test, ilk görüntüde kullanıcıya sunulan başlığı, form alanlarını ve giriş eylemini kontrol eder.

## Scope

Ekranı oturum açmadan ve formu göndermeden bir kez işle. Üretimde kullanılan `SignInScreen` bileşenini gerçek `PaperProvider` ile kullan; ekranı, Paper bileşenlerini veya React Native’i başka bileşenlerle değiştirme. React Native Web veya DOM tabanlı bir eşdeğer kullanılmaz. Expo SDK 58 ile uyumlu `jest-expo` hazır ayarının yerel köprü taklitleri kullanılabilir.

## Acceptance criteria

- İlk çizimde `Maça katılmak için giriş yap` başlığı görünmelidir.
- E-posta alanının `E-posta` etiketi görünmelidir.
- Parola alanının `Parola` etiketi görünmelidir.
- `Giriş` eylemi görünmelidir.
- `Çıkış` eylemi görünmemelidir.
- `pnpm test:native`, bu beş gözlemi yapan tek Jest bileşen testini `jest-expo` ile çalıştırmalı ve test geçmelidir.
- `pnpm test`, mevcut Vitest paketini çalıştırmaya devam etmelidir; Jest bileşen testi bu komutun kapsamına girmemelidir.

## Edge cases and error handling

- Alanlar boşken ve henüz gönderim yapılmamışken ekran yukarıdaki oturumsuz görünümü sunmalıdır. Gönderim sonrası doğrulama ve hata durumları bu testin konusu değildir.

## Out of scope

- Formu doldurma veya gönderme, ağ istekleri, sunucu veya veritabanı bağlantısı.
- Oturum açma, çıkış yapma, oturum kalıcılığı ve rota geçişleri.
- Görsel karşılaştırma, yerleşim veya stil ayrıntıları ve ek test senaryoları.

## Context / notes

- `src/app/sign-in.tsx`, `src/screens/sign-in-screen.tsx` içindeki üretim bileşenini dışa aktarır. Bileşen doğrudan işlenebilir; uygulama yönlendiricisini ayağa kaldırmak gerekmez.
- Cihaz gerektirmeyen bu test, kullanıcının fiziksel Android’de Expo Go ile doğruladığı açılış, giriş ve çıkış kontrolünden ayrıdır.
- Kaynak: [Expo birim testi rehberi](https://docs.expo.dev/develop/unit-testing/).
