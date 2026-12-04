# Graphwar-lite

Game matematika berbasis web: tulis fungsi `y = f(x)`, lalu grafiknya menjadi lintasan peluru yang harus mengenai target dan menghindari rintangan.

**Main:** (isi dengan link GitHub Pages Anda)

## Cara menjalankan
Buka `index.html` di browser, atau jalankan server lokal:

    python -m http.server 8000

lalu buka http://localhost:8000.
atau lewat link berikut yaw:
 https://naelkecapasin.github.io/graphwar-lite/

## Konsep matematika yang dipakai
- **Grafik fungsi:** kurva ditelusuri dengan langkah kecil (`STEP = 0.02`) lalu digambar sebagai garis.
- **Translasi vertikal:** kurva digeser agar melewati penembak, `y = y0 + f(x - x0) - f(0)`.
- **Jarak Euclid:** tabrakan dicek dengan `hypot(x - cx, y - cy) <= r`.
- **Domain fungsi:** nilai tak terdefinisi (misalnya `1/x` di `x = 0`) menghentikan peluru.

## Struktur
    index.html   halaman dan elemen UI
    style.css    tampilan
    game.js      parser, simulasi, penggambaran, alur level

## Rencana
- [x] Fase 1: parser, grafik, tabrakan, 3 level
- [ ] Fase 2: sistem skor, lebih banyak level, mode 2 pemain
- [ ] Fase 3: unit test, mode edukasi (tampilkan turunan)
- [ ] Fase 4: GIF demo, GitHub Actions, rilis

## Lisensi
MIT
