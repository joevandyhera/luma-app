# Luma — Vision & Voice Assistant for Low-Vision Users

![Luma Social Preview Banner](./public/banner.svg)

**Luma** is a mobile-first, high-contrast Progressive Web App (PWA) designed for iPhone to help people with low vision or visual impairments perceive their surroundings, read medicine labels/menus, and identify colors through clear spoken guidance.

- **Live App (iPhone PWA):** https://luma-app-joevandyhera.vercel.app
- **Interactive Showcase Deck:** https://luma-app-joevandyhera.vercel.app/showcase.html

## Key Features
- **3 Accessibility-First Modes:**
  - **Scene (`Sekitar`):** Calm, safety-first narration of obstacles, doors, and lighting ahead.
  - **Read (`Baca Teks`):** Spoken transcription of medicine labels, dosages, receipts, signs, and menus.
  - **Color (`Warna`):** Instant on-device color & lighting detection plus outfit pairing guidance.
- **Built for Low Vision & iPhone VoiceOver:**
  - `Atkinson Hyperlegible` typeface designed by the Braille Institute.
  - High-contrast Dark & Light themes (>=7:1 contrast), adjustable text scale, 72px thumb-zone capture CTA, and `aria-live="assertive"` VoiceOver narration.
  - Automatic Text-to-Speech (Indonesian `id-ID` & English `en-US`) with adjustable playback speed and scan history.
- **AI + Graceful Offline/Local Sensor Fallback:**
  - Powered by Hugging Face Inference Providers (`Qwen/Qwen2.5-VL-7B-Instruct`) via Next.js App Router API Route (`/api/analyze`).
  - Automatically falls back to live on-device pixel color & brightness sensing if `HF_TOKEN` is not yet configured.

## Try on iPhone (PWA)
1. Open **https://luma-app-joevandyhera.vercel.app** in **Safari on iPhone**.
2. Tap **Share** → **Add to Home Screen**.
3. Open **Luma** from your Home Screen and allow **Camera** access.

## Quality & Testing
```bash
npm test
npm run build
```

## 7-Day Sprint Automation
Automated daily sprint progress check-ins run via GitHub Actions (`.github/workflows/daily-progress.yml`) until **2027-01-03**.
