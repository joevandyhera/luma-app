# Luma — Vision & Voice Assistant for Low-Vision Users

**Luma** is a mobile-first, high-contrast Progressive Web App (PWA) designed for iPhone to help people with low vision or visual impairments perceive their surroundings, read medicine labels/menus, and identify colors through clear spoken guidance.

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
1. Open the deployed HTTPS Vercel URL in **Safari on iPhone**.
2. Tap **Share** → **Add to Home Screen**.
3. Open **Luma** from your Home Screen and allow **Camera** access.

## Setup Hugging Face AI Vision (Optional — Free Tier)
1. Create a free fine-grained access token at [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) with **"Make calls to Inference Providers"** permission.
2. Add `HF_TOKEN` in your Vercel Project Environment Variables (or local `.env.local`).

## 7-Day Sprint Automation
Automated daily sprint progress check-ins run via GitHub Actions (`.github/workflows/daily-progress.yml`) until **2027-01-03**.
