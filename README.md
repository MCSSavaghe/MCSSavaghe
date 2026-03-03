# Lokal 2 Kişilik Satranç Oyunu

Bu proje, tarayıcıda çalışan ve aynı cihaz üzerinde 2 kişinin sırayla oynayabileceği basit bir satranç uygulamasıdır.

## Özellikler
- Beyaz/Siyah sıralı oyun akışı
- Geçerli hamle vurgulama
- Şah kontrolü (check)
- Şah mat ve pat algılama
- Rok ve geçerken alma (en passant)
- Piyon son sırada otomatik vezire dönüşür
- Hamle geçmişi

## Çalıştırma
Projeyi yerelde görüntülemek için bir statik sunucu yeterlidir.

Örnek:

```bash
python3 -m http.server 8000
```

Ardından tarayıcıdan `http://localhost:8000` adresine gidin.
