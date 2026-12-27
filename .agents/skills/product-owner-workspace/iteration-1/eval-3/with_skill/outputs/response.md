Kabul kriterlerini şimdiden yazabiliriz. İlk sprintte yalnızca hazırlığı öneriyorum: ilk teslim, fiziksel iPhone ve Android’de Expo Go ile ücretsiz maç yayımlama ve katılım olarak kalsın. `PROJE_HAFIZASI.md` gerçek push’u ikinci teslime koyuyor. [Expo’ya göre](https://docs.expo.dev/push-notifications/what-you-need-to-know/) uzaktan push için geliştirme derlemesi gerekiyor; yerel bildirim gerçek push kabulü sayılmaz.

### `BACKLOG.md` için önerilen kayıtlar
- **VP-01 · İlk sprint · Çekirdek pilottan sonra · Hazır:** İkinci teslimde push’un kabulünü netleştirmek için aşağıdaki kriter taslağını ve manuel cihaz kontrolünü gözden geçir.
- **VP-02 · İkinci teslim · Takip akışından sonra · Taslak:** Takip ettiğim organizatör yeni maç yayımladığında bildirimden maç detayına ulaşabileyim. Bağımlılıklar: takip/takibi bırakma, bildirim izni ve push yapılandırması, aynı projenin geliştirme derlemesi.

### VP-02 kabul kriterleri taslağı
1. Maç başarıyla yayımlandıktan sonra yalnızca bildirim izni vermiş güncel takipçilere gönderim denenir. Yayın başarısızsa hiç gönderim denenmez.
2. Bildirime dokununca ilgili maçın detayı açılır. Bildirimin ulaşması veya açılması katılım kaydı oluşturmaz, yer ayırmaz.
3. İzin verilmezse, gönderim başarısız olursa veya bildirim ulaşmazsa, yayımlanan maç listeden açılabilir ve boş yer varsa oyuncu katılabilir.

**Manuel kabul:** Fiziksel iPhone ve Android’de geliştirme derlemesiyle maç yayımla, sistem bildirimini al ve dokununca doğru maçın açıldığını doğrula. Gönderim kararı ve yönlendirme Vitest ile ayrı doğrulanabilir.

**Bloke:** İlk teslim Expo Go ile kaldığı sürece gerçek push kabulü. Öne çekme talebi Product Manager’a kapsam kararı, Project Manager’a cihaz doğrulama planı için gider. Mevcut sırada sonraki adım: kriter taslağını spec-writer’a devretmek.
