Teslim sırası: önce çekirdek maç akışı, ardından organizatör yetkisi verme akışı.

1. **Şimdi — Maç yayımlama ve boş yere katılma.** Hazır iki spesifikasyonu TDD’ye alın. Yayımlama testleri, yetkisi önceden tanımlanmış bir test organizatörüyle çalışsın; mevcut yetki kontrolü korunsun. Katılım testleri, önceden yayımlanmış bir test maçıyla paralel başlayabilir. Akışlar birleştiğinde son yer için eşzamanlı iki isteğin yalnızca bir aktif kayıt oluşturduğunu ve aynı isteğin tekrarının ikinci kayıt açmadığını doğrulayın. Çekirdek akışı fiziksel iPhone ve Android’de Expo Go ile doğrulayın.
2. **Karar sonrası — Organizatör yetkisi verme.** Kimin yetki vereceği açık karar olarak kalır; yalnızca bu akış bekler. Karar proje hafızasına kaydedildiğinde PO ilgili spesifikasyonu netleştirir, ardından TDD başlar. Test hesaplarıyla ilerlemek pilotta yetki verme yöntemini belirlemez. Gerçek pilotu, yetki verme akışı uygulanıp doğrulandıktan sonra açın.

Takip ve bildirim sonraki teslimde kalır; ücretli katılım pilot kapsamına girmez.
