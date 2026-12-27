export type LanguageCode = "id" | "en";

export interface LocalColorReading {
  hex: string;
  rgb: [number, number, number];
  nameEn: string;
  nameId: string;
  brightnessLevel: "dark" | "dim" | "well-lit" | "bright";
  brightnessScore: number;
  pairingEn: string;
  pairingId: string;
}

interface ColorReference {
  nameEn: string;
  nameId: string;
  rgb: [number, number, number];
  pairingEn: string;
  pairingId: string;
}

const COLOR_PALETTE: ColorReference[] = [
  {
    nameEn: "Deep Black",
    nameId: "Hitam Pekat",
    rgb: [18, 18, 22],
    pairingEn: "Pairs easily with white, cream, light denim, or bright accents.",
    pairingId: "Cocok dipadukan dengan putih, krem, denim terang, atau warna cerah.",
  },
  {
    nameEn: "Charcoal Gray",
    nameId: "Abu-abu Tua",
    rgb: [64, 68, 76],
    pairingEn: "Neutral dark tone; pairs well with white, sky blue, or burgundy.",
    pairingId: "Warna netral gelap; serasi dengan putih, biru muda, atau marun.",
  },
  {
    nameEn: "Soft Gray",
    nameId: "Abu-abu Muda",
    rgb: [158, 164, 174],
    pairingEn: "Balanced neutral; pairs cleanly with navy, black, or forest green.",
    pairingId: "Netral seimbang; cocok dengan biru dongker, hitam, atau hijau tua.",
  },
  {
    nameEn: "Crisp White",
    nameId: "Putih Bersih",
    rgb: [242, 244, 247],
    pairingEn: "Universal light neutral; matches almost any dark or pastel color.",
    pairingId: "Netral terang serbaguna; cocok dengan hampir semua warna gelap atau pastel.",
  },
  {
    nameEn: "Warm Cream",
    nameId: "Krem Hangat",
    rgb: [232, 220, 196],
    pairingEn: "Soft warm tone; pairs naturally with brown, olive green, or navy.",
    pairingId: "Nuansa hangat lembut; pas dipadukan dengan cokelat, hijau zaitun, atau biru dongker.",
  },
  {
    nameEn: "Navy Blue",
    nameId: "Biru Dongker",
    rgb: [24, 46, 92],
    pairingEn: "Classic dark blue; pairs great with white, khaki, or warm gray.",
    pairingId: "Biru gelap klasik; serasi dengan putih, khaki, atau abu-abu hangat.",
  },
  {
    nameEn: "Royal Blue",
    nameId: "Biru Cerah",
    rgb: [36, 99, 212],
    pairingEn: "Vibrant blue; pairs cleanly with white, black, or soft gray.",
    pairingId: "Biru cerah mencolok; rapi dipadukan dengan putih, hitam, atau abu muda.",
  },
  {
    nameEn: "Sky Blue",
    nameId: "Biru Langit",
    rgb: [120, 188, 236],
    pairingEn: "Light cool tone; pairs smoothly with navy, white, or beige.",
    pairingId: "Biru muda sejuk; cocok dengan biru dongker, putih, atau krem.",
  },
  {
    nameEn: "Teal",
    nameId: "Hijau Toska Tua",
    rgb: [20, 128, 132],
    pairingEn: "Rich blue-green; pairs well with cream, charcoal, or warm tan.",
    pairingId: "Perpaduan biru-hijau pekat; cocok dengan krem, abu tua, atau cokelat muda.",
  },
  {
    nameEn: "Forest Green",
    nameId: "Hijau Tua",
    rgb: [28, 86, 48],
    pairingEn: "Deep natural green; pairs well with cream, tan, or denim.",
    pairingId: "Hijau gelap alami; pas dipadukan dengan krem, cokelat muda, atau denim.",
  },
  {
    nameEn: "Olive Green",
    nameId: "Hijau Zaitun",
    rgb: [108, 118, 62],
    pairingEn: "Earthy muted green; pairs nicely with black, white, or warm brown.",
    pairingId: "Hijau hangat kalem; serasi dengan hitam, putih, atau cokelat.",
  },
  {
    nameEn: "Fresh Green",
    nameId: "Hijau Cerah",
    rgb: [56, 174, 88],
    pairingEn: "Lively green; balances well with white, charcoal, or denim.",
    pairingId: "Hijau segar; seimbang dipadukan dengan putih, abu tua, atau denim.",
  },
  {
    nameEn: "Warm Yellow",
    nameId: "Kuning Cerah",
    rgb: [235, 196, 46],
    pairingEn: "Bright warm accent; pairs sharply with navy, charcoal, or white.",
    pairingId: "Aksen cerah hangat; kontras bagus dengan biru dongker, abu tua, atau putih.",
  },
  {
    nameEn: "Amber Orange",
    nameId: "Oranye Hangat",
    rgb: [224, 112, 34],
    pairingEn: "Energetic tone; pairs comfortably with navy, cream, or dark brown.",
    pairingId: "Warna energik; nyaman dipadukan dengan biru dongker, krem, atau cokelat tua.",
  },
  {
    nameEn: "Crimson Red",
    nameId: "Merah Terang",
    rgb: [204, 42, 46],
    pairingEn: "Bold red; pairs cleanly with black, white, or dark denim.",
    pairingId: "Merah tegas; rapi dipadukan dengan hitam, putih, atau denim gelap.",
  },
  {
    nameEn: "Maroon",
    nameId: "Merah Marun",
    rgb: [116, 28, 42],
    pairingEn: "Deep wine red; pairs nicely with cream, gray, or black.",
    pairingId: "Merah gelap elegan; cocok dengan krem, abu-abu, atau hitam.",
  },
  {
    nameEn: "Soft Pink",
    nameId: "Merah Muda",
    rgb: [228, 146, 172],
    pairingEn: "Gentle pastel tone; pairs softly with white, gray, or navy.",
    pairingId: "Pastel lembut; serasi dengan putih, abu-abu, atau biru dongker.",
  },
  {
    nameEn: "Deep Purple",
    nameId: "Ungu Tua",
    rgb: [98, 52, 138],
    pairingEn: "Rich purple; pairs cleanly with white, silver-gray, or black.",
    pairingId: "Ungu pekat; cocok dipadukan dengan putih, abu muda, atau hitam.",
  },
  {
    nameEn: "Warm Brown",
    nameId: "Cokelat Hangat",
    rgb: [122, 78, 48],
    pairingEn: "Earthy tone; pairs naturally with cream, white, or olive green.",
    pairingId: "Warna bumi hangat; pas dengan krem, putih, atau hijau zaitun.",
  },
  {
    nameEn: "Khaki Tan",
    nameId: "Cokelat Muda / Khaki",
    rgb: [186, 158, 118],
    pairingEn: "Versatile light brown; pairs easily with navy, white, or forest green.",
    pairingId: "Cokelat terang serbaguna; mudah dipadukan dengan biru dongker, putih, atau hijau tua.",
  },
];

function toHex(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
}

export function analyzeCanvasCenter(canvas: HTMLCanvasElement): LocalColorReading {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || canvas.width === 0 || canvas.height === 0) {
    return {
      hex: "#808080",
      rgb: [128, 128, 128],
      nameEn: "Soft Gray",
      nameId: "Abu-abu Muda",
      brightnessLevel: "well-lit",
      brightnessScore: 50,
      pairingEn: "Balanced neutral tone.",
      pairingId: "Warna netral seimbang.",
    };
  }

  // Sample central 36% box for target object color
  const sampleW = Math.max(16, Math.floor(canvas.width * 0.36));
  const sampleH = Math.max(16, Math.floor(canvas.height * 0.36));
  const startX = Math.floor((canvas.width - sampleW) / 2);
  const startY = Math.floor((canvas.height - sampleH) / 2);

  const imageData = ctx.getImageData(startX, startY, sampleW, sampleH).data;

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  // Step by 4 pixels for speed on mobile devices
  for (let i = 0; i < imageData.length; i += 16) {
    rSum += imageData[i];
    gSum += imageData[i + 1];
    bSum += imageData[i + 2];
    count += 1;
  }

  const r = Math.round(rSum / Math.max(1, count));
  const g = Math.round(gSum / Math.max(1, count));
  const b = Math.round(bSum / Math.max(1, count));

  // Perceived luminance (Rec. 709)
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const brightnessScore = Math.round((luminance / 255) * 100);

  let brightnessLevel: LocalColorReading["brightnessLevel"] = "well-lit";
  if (brightnessScore < 20) brightnessLevel = "dark";
  else if (brightnessScore < 42) brightnessLevel = "dim";
  else if (brightnessScore > 78) brightnessLevel = "bright";

  let closest = COLOR_PALETTE[0];
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const candidate of COLOR_PALETTE) {
    // Weighted Euclidean distance (human vision is more sensitive to green/red)
    const dr = r - candidate.rgb[0];
    const dg = g - candidate.rgb[1];
    const db = b - candidate.rgb[2];
    const distance = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
    if (distance < bestDistance) {
      bestDistance = distance;
      closest = candidate;
    }
  }

  return {
    hex: `#${toHex(r)}${toHex(g)}${toHex(b)}`,
    rgb: [r, g, b],
    nameEn: closest.nameEn,
    nameId: closest.nameId,
    brightnessLevel,
    brightnessScore,
    pairingEn: closest.pairingEn,
    pairingId: closest.pairingId,
  };
}

export function describeLighting(level: LocalColorReading["brightnessLevel"], lang: LanguageCode): string {
  if (lang === "id") {
    switch (level) {
      case "dark":
        return "pencahayaan sangat gelap";
      case "dim":
        return "pencahayaan agak redup";
      case "well-lit":
        return "pencahayaan cukup terang";
      case "bright":
        return "pencahayaan sangat terang";
    }
  }
  switch (level) {
    case "dark":
      return "very dark lighting";
    case "dim":
      return "dim lighting";
    case "well-lit":
      return "comfortable lighting";
    case "bright":
      return "very bright lighting";
  }
}
