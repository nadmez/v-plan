# Önerilen teslim sırası

Maç yayımlama ve boş yere katılma spec’leri hazır olarak bildirildi. Yetkiyi kimin vereceği açık; bu karar, yetkisi zaten olan bir hesabın davranışını test etmeyi engellemiyor. Uygulama iskeleti ve Vitest altyapısı kurulduğunda bu iki iş TDD’ye alınabilir.

1. **Maç yayımlama — TDD ekibi.** Yetkili bir organizatör hesabını test verisi olarak kullanıp maç yayımlama spec’ini uygula. Çıkış kanıtı: bağımsız doğrulayıcının geçen test raporu.
2. **Boş yere katılma — TDD ekibi.** Yayımlanmış maç test verisiyle 1. adımla paralel başla; iki akışı yayımlama tamamlandığında birlikte doğrula. Çıkış kanıtı: bağımsız doğrulayıcının geçen test raporu.
3. **Çekirdek akışın cihaz kontrolü — Project Manager koordinasyonunda, test sorumlusu atanacak.** Geçen bağımsız test raporlarıyla birlikte, eldeki bir fiziksel cihazda Expo Go ile yayımlama ve katılmayı manuel doğrula. Bu, ilk hazır olma kontrolüdür. Diğer platform eksikse platformu ve açık riski kaydet, sıradaki manuel denemeyi planla. iPhone ve Android doğrulamasını ancak iki fiziksel cihazın da kanıtı varsa tamamlandı say.

**Bloke: Organizatör yetkisini verme.** Test hesabı, pilotta kimin yetki vereceğini belirlemez. Project Manager engeli izler; Product Manager kararı kullanıcıyla netleştirdikten sonra Product Owner ilgili işi TDD’ye hazırlar. Pilot organizatörlerine yetki verilmesi bu karara bağlı kalır; hazır iki iş beklemez.

Takip ve gerçek push sonraki teslimde kalır; gerçek push ayrı bir development build ile doğrulanır. Pilot ücretsiz kalır.
