# İlk ücretsiz maç pilotu — teslim planı taslağı

10 Ocak 2027 şimdilik hedef; ekip kapasitesi ve bağımlılıklar netleşmeden teslim sözü veremeyiz. Proje hafızasında ücretsiz maç açma ve katılım kapsamı belli. Takip, bildirim ve ödeme bu teslimde yok. Pilot topluluğu açık; backlog ve iş tanımları henüz yok, uygulama iskeleti kurulmadı. İşler TDD’ye hazır değil.

Önerilen sıra (sorumlular atanacak):

1. **Pilot ve iş hazırlığı — Product Manager ve Product Owner:** Çıktı: pilot topluluğu, organizatör ve öncelikli işler. Bağımlılık: topluluk ve organizatörün teyidi. Çıkış kanıtı: kayıtlı pilot kararı ve uygulamaya hazır backlog.
2. **Çekirdek akış — geliştirme ekibi:** Çıktı: ücretsiz maç açma ve katılım. Bağımlılık: hazır işler, uygulama iskeleti ve sunucu/veritabanı ortamı. Çıkış kanıtı: bağımsız TDD doğrulayıcısının geçen test raporu.
3. **Cihaz doğrulaması — teslim sorumlusu:** Bağımlılık: geçen rapor ve fiziksel cihaz erişimi. Çıktı: Expo Go ile manuel maç açma ve katılım kayıtları. Geçen rapor ve ilk cihaz kaydı ilk hazır olma kontrolünü karşılar. Çıkış kanıtı: hem iPhone hem Android kaydı. Bir cihaz eksikse platformu, kalan riski ve sonraki manuel denemeyi kaydet.

**Açık riskler ve sonraki adımlar**
- Kapasite ve bağımlılıklar belirsiz → tarih doğrulanamıyor. Proje yöneticisi rol bazında 10 Ocak’a kadarki müsaitliği, işlerin önkoşullarını ve sahiplerini çıkarır; sonra tarihi veya gerçekçi aralığı önerir.
- Topluluk ve cihaz erişimi belirsiz → pilot veya ikinci platform doğrulaması gecikebilir. Product Manager organizatörü teyit eder; teslim sorumlusu iki fiziksel cihazı ayırır. Cihaz hazırlığı geliştirmeyi beklemeden başlayabilir.
