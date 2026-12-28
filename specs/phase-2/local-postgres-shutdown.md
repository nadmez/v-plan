# Yerel PostgreSQL’i temiz kapatma

## Summary

Mevcut `pnpm db:stop` komutu projenin yerel PostgreSQL kümesini verileri koruyarak durdurur.

## Scope

Aşama 2’de `pnpm db:start` ile açılmış proje kümesinin mevcut kapatma komutuyla durdurulması.

## Acceptance criteria

- Projenin kümesi çalışırken proje kökünden çağrılan `pnpm db:stop`, kapanma tamamlandıktan sonra sıfır çıkış kodu vermelidir.
- Komut başarıyla döndüğünde proje kümesi yeni PostgreSQL bağlantısı kabul etmemelidir.
- `pnpm db:start` ile tekrar açıldığında kapanmadan önce kaydedilmiş veriler mevcut olmalıdır.

## Edge cases and error handling

- Kapatma tamamlanmazsa komut başarı bildirmemeli ve sıfırdan farklı bir kodla çıkmalıdır.

## Out of scope

- Veritabanını sıfırlamak, geliştirme veya test veritabanlarını silmek, başka PostgreSQL kümelerini durdurmak.

## Context / notes

- Proje kümesi `127.0.0.1:54329` üzerinde çalışır. 28 Aralık denetiminde `pnpm db:stop` kapanmadan önce `ERR_PACKAGE_PATH_NOT_EXPORTED` ile başarısız oldu.
