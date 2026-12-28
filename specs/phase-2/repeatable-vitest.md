# Tekrarlanabilir yerel Vitest çalıştırması

## Summary

`pnpm test`, önceden hazırlanmış yerel test PostgreSQL’iyle çalışır ve ihtiyaç duyduğu HTTP API’sini kendisi yönetir.

## Scope

Aşama 2’de mevcut Vitest paketinin ayrı bir API kurulumu veya başlatma adımı gerektirmeden çalıştırılması.

## Acceptance criteria

- Yerel `vplan_test` veritabanı çalışıyor, şeması ve deneme verileri hazırken proje kökünde `pnpm test` mevcut Vitest paketini test atlamadan çalıştırmalı; testler geçtiğinde sıfır çıkış kodu vermelidir.
- Komut, HTTP kullanan testler ilk isteğini göndermeden önce kendi test API’sini loopback üzerinde erişilebilir hâle getirmelidir.
- Test API’si geliştirme veritabanını değil, hazırlanmış test veritabanını kullanmalıdır.
- HTTP kullanan testler, geliştiricinin LAN API adresi ortamda tanımlı olsa bile yalnızca bu çalıştırmanın test API’sine istek göndermelidir. Önceden başlatılmış bir API gerekmemelidir.
- Komut başarıyla bittiğinde kendisinin açtığı test API’si dinlemeyi bırakmalıdır. Aynı komut ikinci kez, arada API başlatma veya temizleme adımı olmadan çalışabilmelidir.

## Edge cases and error handling

- Test API’si başlatılamazsa veya gerekli test veritabanı kullanılamazsa komut sıfırdan farklı bir kodla çıkmalıdır; başka bir API’ye veya geliştirme veritabanına geçmemelidir.
- Testler başarısız olursa komut başarısızlığı bildirmeli ve açtığı test API’si dinlemeyi bırakmalıdır.
- Komut, kendisinin başlatmadığı bir API’yi durdurmamalıdır.

## Out of scope

- PostgreSQL’i başlatmak veya durdurmak; test veritabanını oluşturmak, migrate etmek veya seed etmek.
- Geliştirici API’sinin LAN ayarını ya da uygulama davranışını değiştirmek.

## Context / notes

- Mevcut komut `pnpm test`, yapılandırma `vitest.config.mjs`, testler `tests/` altındadır. 28 Aralık denetiminde paket 99/99 sonucu ancak istemci localhost’taki test API’sine yönlendirilince verdi.
