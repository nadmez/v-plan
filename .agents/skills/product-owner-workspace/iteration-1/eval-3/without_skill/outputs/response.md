Kabul kriterlerini şimdi hazırlayabiliriz. Önerim, ilk sprinte yalnızca backlog hazırlığını almak; gerçek push’u onaylı plana uygun olarak ikinci teslimde tutmak. İlk teslimde fiziksel iPhone ve Android’de Expo Go ile ücretsiz maç yayımlama ve katılımı doğrularız. Gerçek uzaktan push’un kabulü, aynı Expo projesinin development build’iyle fiziksel cihazlarda yapılır. Push’u ilk teslimde istemek, teslim kapsamını ve Expo Go ile doğrulama planını değiştiren ayrı bir karar olur.

### Önerilen backlog kaydı: Takip edilen organizatörün yeni maç bildirimi

**Hikâye:** Oyuncu olarak, takip ettiğim organizatör yeni bir maç yayımladığında bildirim almak ve ilgili maçın detayını açmak istiyorum.

**Bağımlılıklar:** Takip ve takibi bırakma, bildirim izni ve cihaz kaydı, bildirimden maç detayına yönlendirme, iOS ve Android development build’leri.

**Kabul kriterleri**
1. Maç başarıyla yayımlandığında, organizatörü takip eden ve bildirim izni açık kayıtlı cihazlara gönderim denenir. Taslak veya başarısız yayında gönderim yapılmaz. Takip etmeyen, takibi bırakan veya izin vermeyen oyuncu hedeflenmez.
2. Bildirime dokunmak doğru maçın detayını açar; kontenjan ayırmaz ve otomatik katılım oluşturmaz. Oyuncu açıkça katılmayı seçtiğinde sunucu, boş yer varsa katılımı kesinleştirir.
3. Bildirim ulaşmasa veya izin verilmemiş olsa da oyuncu maç listesi üzerinden detaya erişebilir ve boş yer varsa katılabilir.
4. Fiziksel iPhone ve Android’de development build ile en az bir başarılı gerçek bildirim alımı ve bildirimden doğru maça geçiş gözlemlenir. Bu doğrulama her bildirimin ulaşacağı anlamına gelmez.
