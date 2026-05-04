# BesinAI 🥗

Kişisel AI beslenme asistanı. Fotoğraf yükle veya metin yaz — Claude otomatik analiz eder, makro/mikro takibi yapar.

## Kurulum (5 dakika)

### 1. Anthropic API Key al
https://console.anthropic.com adresine git, hesap aç, API key oluştur.

### 2. Vercel'e deploy et (ücretsiz)

**Yöntem A — GitHub üzerinden (önerilen):**
1. Bu klasörü GitHub'a yükle (github.com → New repository → dosyaları yükle)
2. vercel.com → New Project → GitHub repo'nu seç → Import
3. Environment Variables kısmına ekle:
   - `ANTHROPIC_API_KEY` = senin API key'in
4. Deploy'a bas → 2 dakikada hazır!

**Yöntem B — Vercel CLI:**
```bash
npm install -g vercel
cd besinai
vercel
# Soruları cevapla, sonra:
vercel env add ANTHROPIC_API_KEY
vercel --prod
```

### 3. Telefona ekle (PWA)
- iPhone: Safari'de aç → Paylaş → Ana Ekrana Ekle
- Android: Chrome'da aç → ⋮ → Ana Ekrana Ekle

## Özellikler
- 📷 Fotoğraf yükle → AI anında analiz eder
- 🔢 Kalori, protein, karb, yağ, lif takibi
- 💊 Vitamin ve mineral takibi (C, D, B12, A, Kalsiyum, Demir, Magnezyum, Potasyum)
- 📅 Günlük geçmiş
- 👤 Kişiye özel hedef hesaplama (Mifflin-St Jeor formülü)
- 📱 PWA — telefona uygulama gibi kurulur

## Geliştirme
```bash
npm install
npm run dev
# http://localhost:3000
```
