İlk teslimde TDD’ye tek iş devredelim: Son boş yere katılım, eşzamanlı isteklerde ve ağ tekrarında kapasiteyi aşmamalı.

### Önerilen `BACKLOG.md` maddesi
- **VP-001 · P0 · Hazır · Çekirdek pilot:** Oyuncu olarak son boş yere başvurduğumda yer bulup bulmadığımı bilmek ve bağlantı koparsa ikinci kayıt oluşturmadan yeniden denemek istiyorum. Bağımlılık: katılıma açık, yayımlanmış ücretsiz maç ve sunucu test altyapısı. Dayanak: `PROJE_HAFIZASI.md`. [Önerilen spec](specs/son-bos-yere-katilim.md).

### Önerilen `specs/son-bos-yere-katilim.md` içeriği
```markdown
# Son boş yere katılım

## Özet
Oyuncu, son boş yeri paylaşılan kapasiteyi aşmadan alabilmeli ve ağ kesintisinde güvenle yeniden deneyebilmeli.

## Kapsam
Yayımlanmış, katılıma açık ücretsiz maçta son boş yere uygun oyuncuların başvurusu.

## Kabul kriterleri
- Son bir boş yere iki uygun oyuncu eşzamanlı başvurduğunda, kaydı sunucuda ilk kesinleşen oyuncu katılır; diğeri “maç dolu” sonucu alır.
- İstekler tamamlandığında yalnızca bir yeni aktif kayıt vardır ve kapasite aşılmaz.

## Sınır ve hata durumları
- Kayıt kesinleştiği hâlde bağlantı kopup yanıt kaybolursa aynı oyuncu yeniden denediğinde mevcut aktif kayıt korunur, ikinci kayıt oluşmaz.
- Kesinti nedeniyle kayıt oluşmadıysa oyuncu tekrar deneyebilir; yer hâlâ boşsa katılır, dolmuşsa “maç dolu” sonucu alır.

## Kapsam dışı
Dokunma veya sunucuya geliş sırası garantisi, ayrılma, iptal, bildirim, ödeme; veri tabanı sağlayıcısı ve uygulama tasarımı.
```

Bu işte taslak ya da bloke ürün kuralı yok; pilot topluluğu kararı bu devri engellemez. Sıradaki adım, Vitest test yazarına eşzamanlı istek ve kayıp yanıt senaryolarını devretmek. Fiziksel cihaz doğrulaması ayrı ve manuel.
