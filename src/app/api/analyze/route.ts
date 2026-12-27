import { NextResponse } from "next/server";
import type { LanguageCode, LocalColorReading } from "@/lib/color-analyzer";
import { describeLighting } from "@/lib/color-analyzer";

export type LumaMode = "scene" | "read" | "color";

interface AnalyzeRequestBody {
  imageBase64?: string;
  mode?: LumaMode;
  language?: LanguageCode;
  localColor?: LocalColorReading;
}

const DEFAULT_MODELS = [
  process.env.HF_VISION_MODEL || "Qwen/Qwen2.5-VL-7B-Instruct",
  "meta-llama/Llama-3.2-11B-Vision-Instruct",
];

function buildPrompt(mode: LumaMode, language: LanguageCode): string {
  const isId = language === "id";

  if (mode === "read") {
    return isId
      ? "Kamu adalah Luma, asisten suara untuk pengguna dengan keterbatasan penglihatan. Bacakan teks yang paling penting pada gambar ini (seperti nama obat & dosis, label kemasan, harga/struk, menu, atau papan petunjuk) dalam Bahasa Indonesia yang sangat jelas, singkat, dan langsung ke inti (maksimal 3 kalimat pendek). Jika tidak ada teks terbaca, katakan dengan sopan dan sarankan mendekatkan atau menerangkan objek."
      : "You are Luma, a calm voice assistant for low-vision users. Read aloud the most important text visible in this image (medicine name & dosage, packaging label, price/receipt, menu, or sign) clearly and concisely in at most 3 short sentences. If no readable text is found, politely suggest moving closer or adding light.";
  }

  if (mode === "color") {
    return isId
      ? "Kamu adalah Luma, asisten suara untuk pengguna dengan keterbatasan penglihatan. Sebutkan warna utama objek atau pakaian di tengah gambar, apakah polos atau bermotif (misal garis/kotak/polos), tingkat terang/gelapnya, dan satu saran singkat warna padanan. Jawab dalam Bahasa Indonesia maksimal 2 kalimat pendek."
      : "You are Luma, a calm voice assistant for low-vision users. Identify the main color of the center object or garment, whether it is solid or patterned, whether it is light or dark, and give one brief matching tip. Answer in at most 2 short sentences.";
  }

  return isId
    ? "Kamu adalah Luma, asisten suara keselamatan untuk pengguna dengan keterbatasan penglihatan. Deskripsikan kondisi di depan kamera secara tenang, singkat, dan berurutan dari bahaya/hambatan terdekat (seperti tangga, pintu, meja, kursi, atau arah kiri/kanan/tengah) beserta pencahayaan ruangan. Jawab dalam Bahasa Indonesia maksimal 3 kalimat pendek yang mudah didengar."
    : "You are Luma, a calm safety-first voice assistant for low-vision users. Describe what is directly ahead starting with the nearest obstacles or landmarks (stairs, doors, chairs, tables, left/center/right) and room lighting. Answer in at most 3 short, easy-to-hear spoken sentences.";
}

function buildLocalFallback(
  mode: LumaMode,
  language: LanguageCode,
  localColor?: LocalColorReading
): { summary: string; headline: string } {
  const isId = language === "id";
  const lighting = localColor
    ? describeLighting(localColor.brightnessLevel, language)
    : isId
      ? "pencahayaan normal"
      : "normal lighting";

  if (mode === "color" && localColor) {
    if (isId) {
      return {
        headline: localColor.nameId,
        summary: `Warna di tengah kamera terdeteksi ${localColor.nameId} (${localColor.hex}) dengan ${lighting}. ${localColor.pairingId}`,
      };
    }
    return {
      headline: localColor.nameEn,
      summary: `Center color detected as ${localColor.nameEn} (${localColor.hex}) under ${lighting}. ${localColor.pairingEn}`,
    };
  }

  if (mode === "read") {
    return isId
      ? {
          headline: "Mode Sensor Lokal",
          summary: `Foto diterima dengan ${lighting}. Untuk membaca teks label obat, menu, atau kemasan secara otomatis, tambahkan HF_TOKEN gratis dari Hugging Face di pengaturan Vercel agar Vision AI (Qwen2.5-VL) aktif.`,
        }
      : {
          headline: "Local Sensor Mode",
          summary: `Photo captured under ${lighting}. To read medicine labels, menus, or signs aloud automatically, add a free Hugging Face HF_TOKEN in Vercel environment variables to enable Qwen2.5-VL Vision AI.`,
        };
  }

  const dominant = localColor
    ? isId
      ? localColor.nameId
      : localColor.nameEn
    : isId
      ? "netral"
      : "neutral";

  return isId
    ? {
        headline: "Sensor Cahaya & Warna",
        summary: `Area di depanmu memiliki ${lighting} dengan warna dominan ${dominant}. Tambahkan HF_TOKEN Hugging Face di Vercel untuk deskripsi objek dan hambatan ruangan secara penuh.`,
      }
    : {
        headline: "Light & Color Sensor",
        summary: `The area ahead has ${lighting} with a dominant ${dominant} tone. Add a Hugging Face HF_TOKEN in Vercel to unlock full obstacle and scene narration.`,
      };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnalyzeRequestBody;
    const mode: LumaMode = body.mode === "read" || body.mode === "color" ? body.mode : "scene";
    const language: LanguageCode = body.language === "en" ? "en" : "id";
    const imageBase64 = body.imageBase64;
    const localColor = body.localColor;

    if (!imageBase64 || !imageBase64.startsWith("data:image/")) {
      return NextResponse.json(
        { error: language === "id" ? "Gambar tidak valid." : "Invalid image payload." },
        { status: 400 }
      );
    }

    const token = process.env.HF_TOKEN?.trim();

    if (!token) {
      const fallback = buildLocalFallback(mode, language, localColor);
      return NextResponse.json({
        headline: fallback.headline,
        summary: fallback.summary,
        source: "local-sensor",
        model: "on-device-canvas",
        mode,
        language,
      });
    }

    const prompt = buildPrompt(mode, language);
    let lastError = "Vision provider unavailable";

    for (const model of DEFAULT_MODELS) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);

        const hfResponse = await fetch("https://router.huggingface.co/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: prompt },
                  {
                    type: "image_url",
                    image_url: { url: imageBase64 },
                  },
                ],
              },
            ],
            max_tokens: 220,
            temperature: 0.2,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!hfResponse.ok) {
          lastError = `HF HTTP ${hfResponse.status}`;
          continue;
        }

        const data = (await hfResponse.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content?.trim();

        if (content) {
          const headline =
            mode === "color" && localColor
              ? language === "id"
                ? localColor.nameId
                : localColor.nameEn
              : mode === "read"
                ? language === "id"
                  ? "Teks Terbaca"
                  : "Text Readout"
                : language === "id"
                  ? "Kondisi Sekitar"
                  : "Scene Overview";

          return NextResponse.json({
            headline,
            summary: content.replace(/\s+/g, " ").trim(),
            source: "huggingface-vision",
            model,
            mode,
            language,
          });
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Network error";
      }
    }

    // Graceful fallback if HF router rate-limits or times out
    const fallback = buildLocalFallback(mode, language, localColor);
    return NextResponse.json({
      headline: fallback.headline,
      summary: fallback.summary,
      source: "local-sensor",
      model: "on-device-fallback",
      notice: lastError,
      mode,
      language,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process vision request." },
      { status: 500 }
    );
  }
}
