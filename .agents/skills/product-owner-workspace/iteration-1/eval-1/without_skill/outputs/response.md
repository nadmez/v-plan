# TDD’ye devir: Son boş yere güvenli katılım

**Öncelik:** İlk teslim, ücretsiz çekirdek pilot.

**Kullanıcı hikâyesi:** Uygun bir oyuncu olarak, maçın son boş yerine başvurduğumda yer bulup bulmadığımı bilmek ve bağlantı koparsa ikinci bir kayıt açmadan tekrar deneyebilmek istiyorum.

**Kabul ölçütleri**
1. Son bir yeri kalan maçta iki farklı uygun oyuncu eşzamanlı katılım isterse, sunucuda kaydı ilk kesinleşen oyuncu katılır; diğeri “maç dolu” sonucu alır. Yalnızca bir yeni aktif kayıt oluşur ve kapasite aşılmaz. Test, hangi oyuncunun kazanacağını varsaymaz; dokunma veya isteklerin sunucuya geliş sırası garanti edilmez.
2. Kayıt kesinleşir ama ağ kopması yüzünden yanıt oyuncuya ulaşmazsa, aynı hesabın aynı maça yeniden katılım isteği mevcut katılımı değiştirmez. Hesabın tek aktif kaydı kalır ve ikinci bir yer tüketilmez.
3. İlk istek kayıt oluşturmadan kesilirse, yeniden deneme anındaki durum geçerlidir: Oyuncu hâlâ uygunsa ve yer varsa katılır; yer bu arada dolmuşsa “maç dolu” sonucu alır.

**Test sınırı:** Uygunluk kontrolü ve kayıt sunucuda tek atomik işlem olarak doğrulanır. Eşzamanlılık testi sırayla iki çağrı yapmakla yetinmez; istekleri aynı maç üzerinde yarıştırır ve sonuçlarla birlikte kayıtları kontrol eder. Test altyapısı uygulama iskeletiyle kurulacak; bu iş bir veritabanı sağlayıcısı seçmez.

**Bu işin dışında:** Ayrılma ve maç iptali ayrı işlerdir. Takip, bildirim ve ödeme bu teslimde yoktur.
