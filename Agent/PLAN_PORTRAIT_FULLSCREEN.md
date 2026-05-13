# Rencana Portrait Fullscreen — Fraction Frenzy

> Dokumen ini berisi riset, analisis masalah, dan rencana implementasi agar game bisa **fullscreen di layar HP (portrait)** tanpa jadi kecil, sambil tetap playable di **desktop web (landscape)**.

---

## 1. Masalah Saat Ini

| Aspek | Kondisi Sekarang |
|---|---|
| **Canvas** | `750 x 700` (landscape, rasio ~1.07:1) |
| **Phaser Scale** | `Phaser.Scale.FIT` + `Phaser.Scale.CENTER_BOTH` |
| **CSS Container** | `max-width: 750px`, `aspect-ratio: 750/700` |
| **Layout GameScene** | Grid di kiri (6×10), HUD di kanan (1 kolom kompak) |
| **Layout MainMenu** | Center horizontal, UI spread lebar |

### Kenapa jadi kecil di HP?

- Layar HP portrait = rasio **9:16** (~0.56:1), sedangkan game **~1.07:1**.
- `Phaser.Scale.FIT` mengecilkan canvas agar **muat di lebar** HP. Sisanya jadi black bars (letterbox).
- Hasilnya: game terlihat sangat kecil, dimainkan hanya di bagian tengah layar.
- CSS `max-width: 750px` juga membatasi lebar di desktop.

### Kenapa tidak cukup ganti ke `width:100%, height:100%` saja?

- Kalau canvas diresize tapi game logic (posisi tombol, grid, HUD) **hardcoded pixel**, semua UI jadi berantakan atau keluar layar.
- Semua scene (`MainMenu`, `Game`, `Tutorial`) perlu disusun ulang supaya posisinya **berbasis persentase / dinamis** terhadap ukuran canvas.

---

## 2. Riset Pattern Phaser 3 Responsive

Phaser 3 punya **Scale Manager** dengan beberapa mode. Berikut yang relevan:

| Mode | Cara Kerja | Cocok Untuk |
|---|---|---|
| `FIT` | Scale seragam, jaga aspect ratio. Black bars kalau beda rasio. | **Desktop** dengan rasio tetap. |
| `RESIZE` | Canvas selalu mengikuti ukuran parent/container. Aspect ratio bebas. | **Mobile fullscreen**, **responsive web**. |
| `ENVELOP` | Scale sampai penuh, potong sisa (cropping). | Wallpaper / background game. |
| `HEIGHT_CONTROLS_WIDTH` | Tinggi tetap, lebar mengikuti aspect ratio. | Portrait yang height tetap. |
| `WIDTH_CONTROLS_HEIGHT` | Lebar tetap, tinggi mengikuti aspect ratio. | Landscape yang width tetap. |

### Pattern yang dipakai developer Phaser untuk mobile + desktop:

1. **Base Resolution Tetap + Scale Manager**
   - Design game di resolusi "base" (misal `540 x 960` untuk portrait).
   - Phaser scale mode `FIT` atau `ENVELOP`.
   - Semua posisi UI pakai `this.cameras.main.centerX/Y` atau persentase.
   - **Kelemahan**: landscape desktop jadi black bars kiri-kanan.

2. **RESIZE + Dynamic Layout**
   - Canvas = 100% viewport (via CSS).
   - `Phaser.Scale.RESIZE` → canvas otomatis mengikuti ukuran browser.
   - Setiap scene punya handler `this.scale.on('resize', callback)`.
   - Semua posisi UI dihitung ulang saat resize.
   - **Kelebihan**: muat semua rasio (portrait HP, landscape desktop, square tablet).
   - **Kelemahan**: banyak kerja: semua scene harus refaktor layout.

3. **Orientation Lock / Dual Mode**
   - Mobile: lock portrait, pakai layout portrait.
   - Desktop: lock landscape, pakai layout landscape.
   - itch.io / web: auto-detect orientation.
   - **Kelebihan**: UX optimal untuk masing-masing device.
   - **Kelemahan**: 2 set layout per scene.

---

## 3. Evaluasi Opsi untuk Fraction Frenzy

### Opsi A — Ganti Canvas ke Portrait + FIT (Cepat, Tapi Desktop Jadi Buruk)

- Ganti config: `width: 450`, `height: 800`.
- CSS hapus `max-width`, buat `width:100%`, `height:100%`.
- Phaser scale tetap `FIT`.
- Layout GameScene: grid di atas, HUD di bawah (vertikal).

**Pro:**
- Cepat implementasi (hanya 1 layout).
- HP portrait fullscreen pas.

**Kontra:**
- Desktop landscape: game jadi sempit di tengah dengan black bars besar di kiri-kanan.
- itch.io embed desktop: tidak enak dilihat.

**Verdict:** ❌ Kurang cocok karena target ada desktop web.

---

### Opsi B — RESIZE + Single Dynamic Layout (Sedang Effort, Universal)

- Phaser scale: `RESIZE`.
- CSS: `position:fixed`, `width:100vw`, `height:100vh`, hapus `max-width`.
- Semua scene detect aspect ratio:
  - `width > height` → **Landscape Mode** (grid kiri + HUD kanan, current).
  - `height > width` → **Portrait Mode** (grid atas + HUD bawah).
- Handler `resize` event menggeser ulang semua object.

**Pro:**
- 1 codebase, semua device.
- itch.io desktop & mobile sama-sama enak.

**Kontra:**
- **Refaktor besar**: semua posisi di `GameScene`, `MainMenu`, `Tutorial` harus jadi dinamis.
- `resize` di tengah gameplay bisa mengganggu (block posisi, grid snap).
- Lebih kompleks untuk debug.

**Verdict:** ⚠️ Bagus tapi effort tinggi. Bisa dilakukan bertahap.

---

### Opsi C — Dual Base Resolution (Landscape + Portrait) — **REKOMENDASI**

- Phaser scale: `RESIZE` atau `FIT` dengan **dua base resolution** yang ditentukan saat init:
  - **Landscape** (`width >= height`): base `800 x 600` atau tetap `750 x 700`.
  - **Portrait** (`height > width`): base `450 x 800`.
- CSS container menyesuaikan (`100vw x 100vh` di mobile, `max-width` di desktop).
- Setiap scene punya **2 fungsi layout**: `createLandscape()` dan `createPortrait()`.
- Dipilih sekali saat `create()` berdasarkan `this.scale.width / this.scale.height`.

**Pro:**
- UX optimal untuk masing-masing orientation.
- Desktop tetap nyaman (layout landscape current, sedikit penyesuaian).
- HP portrait fullscreen, grid & HUD posisi ideal.
- itch.io embed bisa pakai `width:100% height:100%` tanpa masalah.

**Kontra:**
- Perlu 2 set layout per scene.
- Tapi karena hanya 3 scene utama (`MainMenu`, `Game`, `Tutorial`), masih manageable.

**Verdict:** ✅ **Rekomendasi utama.**

---

## 4. Detail Implementasi (Opsi C — Dual Mode)

### 4.1. CSS & HTML

```css
html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #050510;
}

#game-container {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    /* Phaser akan mengontrol canvas size */
}

#game-container canvas {
    display: block;
    width: 100%;
    height: 100%;
}
```

### 4.2. Phaser Config

```js
const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0a0a1a',
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER // karena container sudah full screen
    },
    // width & height tidak di-set (akan otomatis dari container)
    scene: [BootScene, PreloadScene, MainMenuScene, TutorialScene, GameScene],
    // ... physics, render, fps tetap
};
```

> **Catatan**: Kalau pakai itch.io, itch.io biasanya membungkus game di iframe. iframe itu bisa di-set 100% width/height supaya game full viewport.

### 4.3. Scene Architecture — Landscape vs Portrait

Tambahkan helper di tiap scene:

```js
class GameScene extends Phaser.Scene {
    constructor() { super({ key: 'Game' }); }

    create() {
        this.isPortrait = this.scale.height > this.scale.width;
        this.buildLayout();
        this.scale.on('resize', this.onResize, this);
    }

    onResize(gameSize) {
        const newPortrait = gameSize.height > gameSize.width;
        if (newPortrait !== this.isPortrait) {
            this.isPortrait = newPortrait;
            this.rebuildLayout(); // hancurkan UI lama, bangun ulang
        }
    }
}
```

### 4.4. GameScene — Portrait Layout (Implementasi Final)

Dalam mode portrait, layout yang diimplementasikan:

```
┌──────────────────────────────────┐
│ [NEXT]  SCORE   LEVEL    💡 3   │  ← Top bar (aligned to grid width)
│          140      2              │
├──────────────────────────────────┤
│                                  │
│      [ GRID 6×10 full-width ]    │  ← Grid (margin 8px, max CELL)
│                                  │
├──────────────────────────────────┤
│   0       0       0       1      │  ← Power-up counts
│   🔨      ⏸️      🔄      🎯    │  ← Power-up icons (tappable)
└──────────────────────────────────┘
```

- **CELL size**: calculated from `(width - 16) / 6` and `(height - topHud - botHud) / 10`
- **COLS**: 6, **ROWS**: 10
- **Top bar**: Next preview + Score + Level + Hint (within grid width)
- **Bottom**: Power-up bar only (LINES/SPEED/NEXT LVL removed — not actionable on mobile)
- **Safe area**: top 20px, bottom 60px
- **Gesture**: tap left/right to move, swipe down to drop

### 4.5. GameScene — Landscape Layout (Implementasi Final)

Layout landscape yang diimplementasikan:

```
┌────────┬──────────────────────┬──────────────┐
│  LEFT  │        GRID          │    RIGHT     │
│ PANEL  │                      │    PANEL     │
│        │                      │              │
│  💡 3  │                      │  SCORE  0    │
│        │                      │  LEVEL  1    │
│  🔨 0  │                      │  LINES  0    │
│  [1]   │                      │  NEXT LVL IN │
│        │                      │  NEXT [1/2]  │
│  ⏸️ 0  │                      │  SPEED 160   │
│  [2]   │                      │              │
│        │                      │  Controls    │
│  🔄 0  │                      │              │
│  [3]   │                      │              │
│        │                      │              │
│  🎯 0  │                      │              │
│  [4]   │                      │              │
└────────┴──────────────────────┴──────────────┘
```

- Left panel: hint + 4 power-ups (vertical, centered, with background panel)
- Right panel: score/level/lines/next preview/speed (with background panel)
- Both panels aligned to grid height
- Grid offset accounts for left panel width (80px + 60px gap)

### 4.6. MainMenuScene — Portrait Layout

- Title tetap center atas.
- Tombol Play di tengah (lebar besar, mudah tap).
- Tombol High Scores / Settings di bawahnya.
- Footer text di bawah.

### 4.7. TutorialScene — Portrait Layout

- Grid tetap center.
- Overlay text di atas grid.
- Feedback di bawah grid.

---

## 5. Step-by-Step Implementasi

### Tahap 1 — Infra Responsive (Foundation)
1. Ubah CSS `#game-container` → `position:fixed`, `100vw x 100vh`.
2. Ubah Phaser config `scale.mode` → `Phaser.Scale.RESIZE`.
3. Hapus `width` dan `height` hardcoded di config (atau set ke minimum safe size).
4. Test: buka di browser, resize window. Canvas harus ikut resize penuh.

### Tahap 2 — Scene Base Class (Utils)
1. Buat `ResponsiveScene` base class (mixin atau helper methods):
   - `isPortrait()`
   - `getGridConfig()` → return `{ cell, cols, rows, offsetX, offsetY }`
   - `onResize()` → dispatch ke method rebuild
2. Refaktor `MainMenuScene`, `GameScene`, `TutorialScene` extends dari helper ini.

### Tahap 3 — MainMenuScene Dual Layout
1. Implement `buildLandscape()` dan `buildPortrait()`.
2. Landscape = current layout.
3. Portrait = title besar di atas, tombol stacked vertikal center.

### Tahap 4 — GameScene Dual Layout
1. Landscape = current layout (grid kiri + HUD kanan). Refaktor sedikit supaya tidak hardcoded 750.
2. Portrait = rancangan di atas:
   - Hitung `CELL` dinamis: `Math.floor((this.scale.width - padding * 2) / COLS)`.
   - `ROWS` dinamis: `Math.floor((this.scale.height - hudHeight) / CELL)`.
   - HUD jadi horizontal bar (score/hint di atas, next/speed/level di bawah).
3. Pastikan gesture handler tidak crash saat resize.

### Tahap 5 — TutorialScene Dual Layout
1. Landscape = current.
2. Portrait = grid center, instruksi di atas, tombol nav di bawah.

### Tahap 6 — Test & Polish
1. Test di:
   - Chrome DevTools mobile emulator (iPhone SE, iPhone 14, Pixel 7).
   - Desktop browser (resize window ke portrait & landscape).
   - itch.io embed preview.
2. Perbaiki edge cases:
   - Resize saat gameplay berlangsung (jangan hancurkan block aktif, cukup geser UI).
   - Aspect ratio aneh (tablet, square).
   - Safe area notch HP (tambah padding top jika perlu).

### Tahap 7 — itch.io Optimasi
1. Di itch.io project settings:
   - **Viewport dimensions**: biarkan kosong / auto (karena game resize sendiri).
   - **Mobile friendly**: centang.
2. Pastikan iframe itch.io bisa full screen.

---

## 6. Alternatif "Cepat" Kalau Mau Langsung Portrait Tanpa Dual Mode

Kalau kamu yakin target utama adalah **HP portrait** dan desktop hanya sekunder, opsi cepat:

1. Ganti base canvas ke **portrait**: `width: 480`, `height: 854` (rasio 9:16).
2. Phaser scale mode: `Phaser.Scale.FIT`.
3. CSS: `#game-container { width:100%; height:100%; max-width:none; }`.
4. Layout GameScene: grid center-atas, HUD di bawah.
5. Desktop: game akan muncul di tengah dengan black bars kiri-kanan (masih playable).

**Estimasi waktu**: 2–3 hari (1 layout saja).

---

## 7. Ringkasan Keputusan

| Opsi | Effort | HP Portrait | Desktop Web | itch.io | Rekomendasi |
|---|---|---|---|---|---|
| A — Portrait Only | Rendah | ✅ Pas | ❌ Black bars besar | ✅ Pas | Kalau target hanya mobile |
| B — RESIZE Dynamic | Tinggi | ✅ Pas | ✅ Pas | ✅ Pas | Ideal tapi banyak refactor |
| **C — Dual Mode** | **Sedang-Tinggi** | ✅ **Optimal** | ✅ **Optimal** | ✅ **Optimal** | **⭐ Pilihan utama** |

> **Saran saya**: mulai dengan **Opsi C** (Dual Mode). Desktop kamu sudah bagus, jangan rusak. Tinggal tambah layout portrait untuk HP. Kalau waktu terbatas, bisa mulai dari **Opsi A** dulu (portrait only) lalu iterasi ke Dual Mode nanti.

---

## 8. Catatan Penting untuk itch.io

- itch.io HTML5 embed bisa diatur viewport-nya. Kalau game kamu responsive (`RESIZE`), masukkan setting:
  - Width: `100%`
  - Height: `100%`
- itch.io iframe akan mengikuti ukuran container. Game Phaser kamu akan mengisi penuh.
- Untuk HP, buka halaman itch.io langsung di browser (bukan app itch.io), lalu tap "Fullscreen" kalau tersedia.

---

*Rencana ini bisa langsung dijadikan TASK.md baru atau ditambahkan sebagai Phase 9. Silakan pilih Opsi A, B, atau C sebelum saya mulai implementasi.*
