# 🔗 Setup Remote Origin

## Langkah 1: Buat Repository di GitHub
1. Buka https://github.com
2. Klik "New" repository
3. Nama: `beti-landing-page`
4. Visibility: **Public**
5. Jangan centang "Add README" (sudah ada)
6. Klik "Create repository"

## Langkah 2: Copy URL Repository
Setelah repository dibuat, copy URL yang muncul:
```
https://github.com/YOUR_USERNAME/beti-landing-page.git
```

## Langkah 3: Tambahkan Remote Origin
Jalankan command berikut di terminal (ganti YOUR_USERNAME):

```bash
git remote add origin https://github.com/YOUR_USERNAME/beti-landing-page.git
```

## Langkah 4: Verifikasi Remote
```bash
git remote -v
```

## Langkah 5: Push ke GitHub
```bash
# Rename branch ke main (jika perlu)
git branch -M main

# Push ke GitHub
git push -u origin main
```

## ✅ Selesai!
Setelah ini, lanjut ke Netlify untuk deployment otomatis.