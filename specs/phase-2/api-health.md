# API hazır olma kontrolü

## Summary

`GET /api/health`, API sunucusunun HTTP isteklerine yanıt verdiğini doğrulayan hafif bir kontroldür.

## Scope

Aşama 2’de tek bir HTTP yolunun başarı durumunu kapsar. `200` yalnızca API’nin yanıt verdiğini gösterir.

## Acceptance criteria

- API sunucusu istek kabul ederken `GET /api/health` HTTP `200` dönmelidir.
- Bu yanıt için veritabanı bağlantısı, sorgusu veya erişilebilirlik yoklaması yapılmamalıdır.

## Edge cases and error handling

- API istek kabul ederken PostgreSQL erişilemez olsa da `GET /api/health` HTTP `200` dönmelidir.

## Out of scope

- Veritabanı hazır olma kontrolü, başka servis kontrolleri veya ayrıntılı tanılama.
- Belirli bir yanıt gövdesi ya da içerik türü.

## Context / notes

- 28 Aralık denetiminde çalışan API bu yola `404` döndürdü.
