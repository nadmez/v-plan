Hayır, ilk akışın tamamını bekletmeyelim. Yetkiyi kimin vereceği, gerçek pilot hesaplarına yetki tanımlamayı bloke eder. Yayımlamayı testte önceden yetkilendirilmiş bir hesapla, katılımı ise önceden yayımlanmış bir maçla doğrulayabiliriz.

## Önerilen `BACKLOG.md` içeriği

İlk teslim: ücretsiz çekirdek pilot. Karar kaynağı: [PROJE_HAFIZASI.md](PROJE_HAFIZASI.md). Takip, push ve ödeme bu teslimde yok.

- **VP-01 · P0 · Taslak — Maç yayımlama.** Yetkili organizatör tarih, saat, konum ve kapasite belirleyerek maç yayımlar; oyuncular böylece katılabilecekleri bir maç bulur. Kabul: Yetkili hesap geçerli bilgilerle maçı yayımlar; yetkisiz hesabın denemesi maç yayımlamaz. Pilot kullanımı VP-03’e bağlı.
- **VP-02 · P0 · Hazır — Boş yere katılma.** Oyuncu boş yeri olan yayımlanmış maça mesajla teyit beklemeden katılır. [Önerilen spec](specs/bos-yere-katilma.md).
- **VP-03 · P0 · Bloke — Organizatör yetkisi verme.** Pilot organizatörlerinin maç yayımlayabilmesi için Ürün Yöneticisi ve kullanıcıdan karar gerekli: Pilot hesaplarına organizatör yetkisini kim, nasıl verecek?

## Önerilen `specs/bos-yere-katilma.md` içeriği

**Özet ve kapsam:** Uygun oyuncunun yayımlanmış maçtaki boş yere katılması.

**Kabul kriterleri:**
- Boş yer varsa oyuncunun kaydı organizatör onayı olmadan kesinleşir.
- Son yere eşzamanlı iki geçerli talepte yalnızca sunucuda ilk kesinleşen kayıt aktif olur; diğer oyuncu “maç dolu” sonucu alır.

**Sınır durumları:** Ağ nedeniyle yinelenen talep ikinci kayıt açmaz. İptal edilen maça yeni kayıt açılamaz.

**Kapsam dışı:** Yetki atama, yayımlama, maçtan ayrılma ve dokunma ya da istek geliş sırasına göre öncelik garantisi.

**Sonraki adım:** VP-02’yi Vitest test yazarına devretmek. Pilot akışı fiziksel iPhone ve Android’de Expo Go ile ayrıca elle doğrulanır.
