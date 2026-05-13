# INSTALL / DEPLOY GUIDE — Fraction Frenzy (Phaser 3)

Dokumen ini menjelaskan cara menjalankan project secara lokal dan cara **upload agar bisa dimainkan di itch.io** (HTML5/Web).

---

## 1) Menjalankan Secara Lokal (Recommended)

Phaser perlu dijalankan lewat web server (bukan `file://`) karena ada pembatasan browser untuk loading asset.

### Opsi A — VSCode Live Server
- Install extension **Live Server**.
- Klik kanan `index.html` → **Open with Live Server**.
- Buka URL yang diberikan, contoh: `http://127.0.0.1:5500/index.html`.

### Opsi B — Python http.server
Jika kamu punya Python:
- Buka terminal di folder project.
- Jalankan:

```bash
python -m http.server 8080
```

- Buka browser:

```text
http://127.0.0.1:8080/
```

---

## 2) Struktur File yang Benar Untuk itch.io

itch.io (HTML5) mengharuskan:
- File `index.html` berada di **root** zip.
- Semua file yang dibutuhkan (JS/CSS/assets) juga ikut di dalam zip.
- Path asset harus relatif (contoh: `assets/...`, `js/...`, `css/...`).

### Checklist cepat
- **[ ]** `index.html` berada di root
- **[ ]** Folder `js/`, `css/`, `assets/` ikut ter-zip
- **[ ]** Game jalan di local server tanpa error di Console
- **[ ]** Tidak ada request file yang mengarah ke path di komputer kamu (mis: `C:\...`)

---

## 3) Cara Build ZIP untuk itch.io (HTML5)

### Langkah 1 — Siapkan folder release
Buat folder baru, misalnya:

```text
release/
```

Lalu copy **hanya** file yang dibutuhkan untuk running:

```text
release/
  index.html
  css/
  js/
  assets/
```

Catatan:
- Tidak wajib memisahkan ke `release/`, tapi lebih aman agar zip bersih.

### Langkah 2 — Test dari folder release
Jalankan web server di folder `release/` dan pastikan game berjalan.

### Langkah 3 — Zip isi release (bukan foldernya)
Ini penting.

Yang benar:
- Zip harus berisi `index.html` di level paling atas.

Contoh isi zip:

```text
FractionFrenzy.zip
  index.html
  css/...
  js/...
  assets/...
```

Yang salah:

```text
FractionFrenzy.zip
  release/
    index.html
    ...
```

---

## 4) Upload ke itch.io

### Langkah 1 — Buat project baru
- Login itch.io
- Klik avatar → **Upload new project**
- Isi:
  - **Title**: Fraction Frenzy
  - **Kind of project**: **HTML**

### Langkah 1B — Rekomendasi pengisian form itch.io (biar tidak kosong)
Kamu bisa isi bagian-bagian ini (nama field bisa sedikit beda tergantung UI itch.io):

- **Project URL**
  - Format: `https://itch.io/<username>/<project-slug>`
  - Saran slug: `fraction-frenzy`

- **Short description / Tagline**
  - Saran: `A fast puzzle game: merge fractions to make whole numbers.`
  - (Boleh pakai Indonesia) `Game puzzle cepat: gabungkan pecahan hingga menjadi bilangan bulat.`

- **Classification**
  - **Type**: `Games`
  - **Made with**: `Phaser`

- **Release status**
  - Saran awal: `In development` / `Prototype`
  - Jika sudah final: `Released`

- **Pricing**
  - Saran: `No payments` (gratis)

- **Visibility**
  - Saran: `Public` (kalau sudah siap)
  - Kalau masih test: `Draft / Restricted` lalu ubah ke Public setelah yakin

- **Genre**
  - Saran: `Puzzle`

- **Tags** (pilih beberapa yang relevan)
  - `puzzle`
  - `math`
  - `fractions`
  - `arcade`
  - `webgl`
  - `html5`
  - `phaser`

- **Instructions (cara main)**
  - Saran (copy-paste):
    - `Arrow Left/Right: Move`
    - `Arrow Down: Soft drop`
    - `Space: Hint (3 per level)`
    - `Mobile: tap left/right to move, swipe down to drop`
    - `Q: Menu | P: Pause`

### Langkah 2 — Upload ZIP
Di bagian **Uploads**:
- Upload file `.zip` yang berisi `index.html` di root.
- Centang:
  - **This file will be played in the browser**

### Langkah 3 — Set ukuran viewport
Di halaman edit project (bagian embed/viewport):
- Set **Viewport dimensions** sesuai canvas.

Canvas saat ini:
- **Width**: `750`
- **Height**: `700`

Masukkan:
- Width: `750`
- Height: `700`

### Langkah 4 — Fullscreen (opsional)
Jika kamu ingin pemain bisa fullscreen:
- Aktifkan opsi fullscreen di itch.io (kalau tersedia)
- Atau tambahkan tombol fullscreen di game (fitur terpisah)

### Langkah 5 — Simpan dan test
- Klik **Save**
- Buka halaman game kamu
- Klik **Run game**

---

## 5) Agar Mobile Lebih Enak (Gesture)
Game sudah memakai gesture:
- Tap kiri/kanan untuk move
- Swipe kiri/kanan untuk move
- Swipe down untuk drop

Rekomendasi tambahan (opsional):
- Pastikan itch.io project di-set **Mobile friendly** (kalau ada)
- Gunakan **Fullscreen** agar tidak kepotong

---

## 6) Debug Jika Game Blank / Tidak Jalan di itch.io

Jika layar hitam / blank:

### A) Cek Console
- Buka halaman itch.io → Run game
- Tekan **F12** → Console
- Cari error merah

### B) Paling sering penyebabnya
- **index.html tidak di root zip**
- Ada file tidak ikut ke-zip (JS/CSS/asset)
- Path asset salah (case-sensitive di server linux)
  - contoh: `Assets/` vs `assets/`

### C) CORS / Mixed Content
- Pastikan semua resource menggunakan relative path.

---

## 7) Tentang WebGL
Phaser dengan `type: Phaser.AUTO` akan memilih **WebGL** otomatis jika tersedia.
Jadi ketika dimainkan di itch.io browser modern, game ini pada umumnya sudah berjalan dengan renderer WebGL.

---

## 8) Saran Nama File Release
- `fraction-frenzy-web.zip`
- `fraction-frenzy-itch.zip`

---

## 9) (Opsional) Otomatisasi Build
Kalau kamu ingin, aku bisa bantu bikin script sederhana untuk:
- membuat folder `release/`
- copy file yang diperlukan
- membuat `.zip`

Cukup bilang kamu pakai PowerShell atau Node.
