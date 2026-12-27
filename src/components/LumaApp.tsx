"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Article,
  Camera,
  ClockCounterClockwise,
  Eye,
  Moon,
  Palette,
  SpeakerHigh,
  Sparkle,
  Stop,
  Sun,
  TextAa,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  analyzeCanvasCenter,
  describeLighting,
  type LanguageCode,
  type LocalColorReading,
} from "@/lib/color-analyzer";
import {
  playTone,
  speakText,
  stopSpeaking,
  triggerHaptic,
} from "@/lib/audio-feedback";

type LumaMode = "scene" | "read" | "color";
type TextScale = "normal" | "large" | "xlarge";
type ThemeMode = "dark" | "light";

interface ScanResult {
  id: string;
  mode: LumaMode;
  language: LanguageCode;
  headline: string;
  summary: string;
  source: "huggingface-vision" | "local-sensor";
  timestamp: string;
  colorHex?: string;
}

const HISTORY_STORAGE_KEY = "luma_scan_history_v1";
const PREFS_STORAGE_KEY = "luma_prefs_v1";

const COPY = {
  id: {
    subtitle: "Asisten Visual & Suara",
    modes: {
      scene: { label: "Sekitar", hint: "Cek objek & ruang di depan" },
      read: { label: "Baca Teks", hint: "Label obat, menu & kemasan" },
      color: { label: "Warna", hint: "Kenali warna & padanan" },
    },
    startCamera: "Aktifkan Kamera",
    choosePhoto: "Pilih Foto",
    captureAction: {
      scene: "Cek Sekitar Sekarang",
      read: "Baca Teks Sekarang",
      color: "Deteksi Warna Sekarang",
    },
    analyzing: "Menganalisis gambar...",
    readyPrompt:
      "Arahkan kamera ke depan lalu tekan tombol besar di bawah untuk mendengar penjelasan.",
    replay: "Ulangi Suara",
    stopSpeech: "Hentikan",
    historyTitle: "Riwayat Pindai",
    emptyHistory: "Belum ada hasil pindai tersimpan.",
    clearHistory: "Hapus Semua",
    cameraDenied:
      "Izin kamera belum aktif. Izinkan akses kamera di Safari atau gunakan tombol Pilih Foto.",
    visionBadge: "Vision AI",
    sensorBadge: "Sensor Lokal",
    liveColorPrefix: "Warna tengah",
    tapToCapture: "Ketuk layar kamera untuk memindai cepat",
  },
  en: {
    subtitle: "Vision & Voice Assistant",
    modes: {
      scene: { label: "Scene", hint: "Obstacles & room layout" },
      read: { label: "Read Text", hint: "Labels, menus & signs" },
      color: { label: "Color", hint: "Color & outfit pairing" },
    },
    startCamera: "Enable Camera",
    choosePhoto: "Upload Photo",
    captureAction: {
      scene: "Describe Scene",
      read: "Read Text Aloud",
      color: "Identify Color",
    },
    analyzing: "Analyzing image...",
    readyPrompt:
      "Point your camera ahead and tap the large capture button below to hear what Luma sees.",
    replay: "Replay Voice",
    stopSpeech: "Stop",
    historyTitle: "Scan History",
    emptyHistory: "No saved scans yet.",
    clearHistory: "Clear All",
    cameraDenied:
      "Camera permission is off. Allow camera access in Safari or use Upload Photo.",
    visionBadge: "Vision AI",
    sensorBadge: "Local Sensor",
    liveColorPrefix: "Center color",
    tapToCapture: "Tap viewfinder to scan quickly",
  },
} as const;

export default function LumaApp() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<LumaMode>("scene");
  const [language, setLanguage] = useState<LanguageCode>("id");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [textScale, setTextScale] = useState<TextScale>("large");
  const [speechRate, setSpeechRate] = useState<number>(1);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [liveColor, setLiveColor] = useState<LocalColorReading | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [latestResult, setLatestResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const t = COPY[language];

  // Hydrate persisted preferences & scan history
  useEffect(() => {
    try {
      const savedPrefs = localStorage.getItem(PREFS_STORAGE_KEY);
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs) as {
          language?: LanguageCode;
          theme?: ThemeMode;
          textScale?: TextScale;
          speechRate?: number;
        };
        if (parsed.language) setLanguage(parsed.language);
        if (parsed.theme) setTheme(parsed.theme);
        if (parsed.textScale) setTextScale(parsed.textScale);
        if (parsed.speechRate) setSpeechRate(parsed.speechRate);
      }

      const savedHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory) as ScanResult[]);
      }
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.lang = language;
    try {
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ language, theme, textScale, speechRate })
      );
    } catch {
      // Ignore storage errors
    }
  }, [language, theme, textScale, speechRate]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setPreviewImage(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(COPY[language].cameraDenied);
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      playTone("ready");
    } catch {
      setCameraError(COPY[language].cameraDenied);
      playTone("error");
    }
  }, [language, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
      stopSpeaking();
    };
  }, [stopCamera]);

  // Live center-frame color sampling when camera is active
  useEffect(() => {
    if (!cameraActive || previewImage) return;

    const interval = window.setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      canvas.width = 240;
      canvas.height = 180;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setLiveColor(analyzeCanvasCenter(canvas));
    }, 900);

    return () => window.clearInterval(interval);
  }, [cameraActive, previewImage]);

  const saveResult = useCallback((result: ScanResult) => {
    setLatestResult(result);
    setHistory((prev) => {
      const updated = [result, ...prev].slice(0, 15);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  const runAnalysis = useCallback(
    async (imageBase64: string, localColorReading: LocalColorReading) => {
      setIsAnalyzing(true);
      playTone("capture");
      triggerHaptic(35);

      try {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64,
            mode,
            language,
            localColor: localColorReading,
          }),
        });

        const data = (await response.json()) as {
          headline?: string;
          summary?: string;
          source?: "huggingface-vision" | "local-sensor";
          error?: string;
        };

        if (!response.ok || !data.summary) {
          throw new Error(data.error || "Analysis failed");
        }

        const result: ScanResult = {
          id: `${Date.now()}`,
          mode,
          language,
          headline: data.headline || (language === "id" ? "Hasil Pindai" : "Scan Result"),
          summary: data.summary,
          source: data.source || "local-sensor",
          timestamp: new Date().toLocaleTimeString(language === "id" ? "id-ID" : "en-US", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          colorHex: mode === "color" ? localColorReading.hex : undefined,
        };

        saveResult(result);
        playTone("ready");
        speakText(
          result.summary,
          language,
          speechRate,
          () => setIsSpeaking(true),
          () => setIsSpeaking(false)
        );
      } catch {
        const fallbackText =
          language === "id"
            ? `Gagal menghubungi server. Sensor lokal mendeteksi warna ${localColorReading.nameId} dengan ${describeLighting(localColorReading.brightnessLevel, "id")}.`
            : `Could not reach vision server. Local sensor detected ${localColorReading.nameEn} under ${describeLighting(localColorReading.brightnessLevel, "en")}.`;

        const fallbackResult: ScanResult = {
          id: `${Date.now()}`,
          mode,
          language,
          headline: language === "id" ? localColorReading.nameId : localColorReading.nameEn,
          summary: fallbackText,
          source: "local-sensor",
          timestamp: new Date().toLocaleTimeString(language === "id" ? "id-ID" : "en-US", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          colorHex: localColorReading.hex,
        };

        saveResult(fallbackResult);
        playTone("error");
        speakText(
          fallbackText,
          language,
          speechRate,
          () => setIsSpeaking(true),
          () => setIsSpeaking(false)
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    [language, mode, saveResult, speechRate]
  );

  const captureFromCamera = useCallback(async () => {
    if (isAnalyzing) return;

    if (!cameraActive) {
      await startCamera();
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    const targetW = 768;
    const ratio = video.videoHeight ? video.videoHeight / video.videoWidth : 0.75;
    canvas.width = targetW;
    canvas.height = Math.round(targetW * ratio);

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const localColorReading = analyzeCanvasCenter(canvas);
    setLiveColor(localColorReading);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.78);

    await runAnalysis(dataUrl, localColorReading);
  }, [cameraActive, isAnalyzing, runAnalysis, startCamera]);

  const handleFileUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = async () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const maxDim = 768;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);

          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const localColorReading = analyzeCanvasCenter(canvas);
          setLiveColor(localColorReading);
          const compressed = canvas.toDataURL("image/jpeg", 0.8);
          setPreviewImage(compressed);
          await runAnalysis(compressed, localColorReading);
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
      event.target.value = "";
    },
    [runAnalysis]
  );

  const cycleTextScale = () => {
    setTextScale((prev) =>
      prev === "normal" ? "large" : prev === "large" ? "xlarge" : "normal"
    );
  };

  const resultFontClass =
    textScale === "xlarge"
      ? "text-2xl leading-relaxed"
      : textScale === "large"
        ? "text-xl leading-relaxed"
        : "text-base leading-relaxed";

  const handleReplay = (text: string, lang: LanguageCode) => {
    speakText(
      text,
      lang,
      speechRate,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col bg-[var(--color-background)] text-[var(--color-foreground)]">
      {/* Skip link for keyboard & assistive tech */}
      <a
        href="#capture-controls"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--color-accent)] focus:px-4 focus:py-3 focus:font-bold focus:text-[var(--color-on-accent)]"
      >
        {language === "id" ? "Langsung ke tombol pindai" : "Skip to scan controls"}
      </a>

      {/* Hidden processing canvas & photo upload input */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileUpload}
        className="hidden"
        aria-label={t.choosePhoto}
      />

      {/* Top Accessible Bar */}
      <header className="safe-top sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-background)]/95 px-4 pb-3 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[var(--color-primary)] bg-[var(--color-card)]"
              aria-hidden="true"
            >
              <span className="h-4 w-4 rounded-full bg-[var(--color-accent)]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight leading-none">Luma</h1>
              <p className="mt-0.5 text-xs font-bold text-[var(--color-muted-foreground)]">
                {t.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguage((l) => (l === "id" ? "en" : "id"))}
              className="flex h-11 min-w-11 items-center justify-center rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-card)] px-3 text-sm font-bold transition-colors hover:border-[var(--color-primary)]"
              aria-label={
                language === "id"
                  ? "Ganti bahasa ke Inggris"
                  : "Switch language to Indonesian"
              }
            >
              {language.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={cycleTextScale}
              className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-card)] transition-colors hover:border-[var(--color-primary)]"
              aria-label={
                language === "id"
                  ? `Ukuran teks saat ini: ${textScale}. Ketuk untuk ubah.`
                  : `Text size: ${textScale}. Tap to cycle.`
              }
            >
              <TextAa size={22} weight="bold" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-card)] transition-colors hover:border-[var(--color-primary)]"
              aria-label={
                theme === "dark"
                  ? language === "id"
                    ? "Aktifkan tema terang kontras tinggi"
                    : "Switch to high-contrast light mode"
                  : language === "id"
                    ? "Aktifkan tema gelap kontras tinggi"
                    : "Switch to high-contrast dark mode"
              }
            >
              {theme === "dark" ? (
                <Sun size={22} weight="bold" aria-hidden="true" />
              ) : (
                <Moon size={22} weight="bold" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="relative flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-card)] transition-colors hover:border-[var(--color-primary)]"
              aria-label={t.historyTitle}
            >
              <ClockCounterClockwise size={22} weight="bold" aria-hidden="true" />
              {history.length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[11px] font-bold text-[var(--color-on-primary)]"
                >
                  {history.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 flex-col gap-4 px-4 py-4">
        {/* Camera Viewfinder / Photo Preview Stage */}
        <section
          aria-label={language === "id" ? "Area Kamera" : "Camera Viewfinder"}
          className="relative overflow-hidden rounded-3xl border-2 border-[var(--color-border)] bg-[var(--color-card)]"
        >
          <div className="relative aspect-[4/3] w-full bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              onClick={cameraActive ? captureFromCamera : undefined}
              className={`h-full w-full object-cover ${cameraActive && !previewImage ? "block" : "hidden"}`}
            />

            {previewImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewImage}
                alt={language === "id" ? "Foto yang sedang dianalisis" : "Captured image for analysis"}
                className="h-full w-full object-cover"
              />
            )}

            {/* Center Targeting Reticle when camera is active */}
            {cameraActive && !previewImage && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-3"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="rounded-full bg-black/80 px-3 py-1.5 text-xs font-bold text-white border border-white/25">
                    {t.tapToCapture}
                  </span>
                  {liveColor && (
                    <span className="flex items-center gap-2 rounded-full bg-black/85 px-3 py-1.5 text-xs font-bold text-white border border-white/25">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/60"
                        style={{ backgroundColor: liveColor.hex }}
                      />
                      {language === "id" ? liveColor.nameId : liveColor.nameEn}
                    </span>
                  )}
                </div>

                <div className="h-24 w-24 rounded-2xl border-4 border-[#FACC15]/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.12)]" />
                <div className="h-4" />
              </div>
            )}

            {/* Camera Inactive Overlay */}
            {!cameraActive && !previewImage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center bg-[var(--color-card)]">
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-muted)] text-[var(--color-primary)]"
                  aria-hidden="true"
                >
                  <Camera size={36} weight="bold" />
                </div>
                {cameraError ? (
                  <p className="flex items-center gap-2 text-base font-bold text-[var(--color-destructive)]">
                    <WarningCircle size={22} weight="bold" aria-hidden="true" />
                    <span>{cameraError}</span>
                  </p>
                ) : (
                  <p className="max-w-xs text-base font-bold text-[var(--color-muted-foreground)]">
                    {t.readyPrompt}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="flex min-h-12 items-center gap-2 rounded-2xl bg-[var(--color-primary)] px-5 py-3 text-base font-bold text-[var(--color-on-primary)] transition-opacity hover:opacity-90"
                  >
                    <Camera size={22} weight="bold" aria-hidden="true" />
                    <span>{t.startCamera}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex min-h-12 items-center gap-2 rounded-2xl border-2 border-[var(--color-border)] bg-[var(--color-background)] px-5 py-3 text-base font-bold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-primary)]"
                  >
                    <UploadSimple size={22} weight="bold" aria-hidden="true" />
                    <span>{t.choosePhoto}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Live Spoken Result Panel (VoiceOver Assertive) */}
        <section
          aria-live="assertive"
          aria-atomic="true"
          className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border-2 border-[var(--color-border)] bg-[var(--color-card)] p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {latestResult?.colorHex && (
                <span
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full border-2 border-[var(--color-foreground)]"
                  style={{ backgroundColor: latestResult.colorHex }}
                />
              )}
              <h2 className="text-lg font-bold tracking-tight">
                {isAnalyzing
                  ? t.analyzing
                  : latestResult?.headline || t.modes[mode].label}
              </h2>
            </div>

            {latestResult && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-1 text-xs font-bold text-[var(--color-foreground)]">
                <Sparkle size={14} weight="fill" aria-hidden="true" />
                {latestResult.source === "huggingface-vision"
                  ? t.visionBadge
                  : t.sensorBadge}
              </span>
            )}
          </div>

          <p className={`${resultFontClass} font-normal text-[var(--color-card-foreground)]`}>
            {isAnalyzing
              ? language === "id"
                ? "Luma sedang memeriksa gambar untukmu. Tunggu sebentar..."
                : "Luma is inspecting the frame for you. One moment..."
              : latestResult?.summary || t.readyPrompt}
          </p>

          {/* Voice Playback Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {latestResult && (
              <>
                <button
                  type="button"
                  onClick={() => handleReplay(latestResult.summary, latestResult.language)}
                  className="flex min-h-11 items-center gap-2 rounded-xl border-2 border-[var(--color-primary)] bg-[var(--color-background)] px-4 py-2 text-sm font-bold text-[var(--color-foreground)] transition-opacity hover:opacity-90"
                >
                  <SpeakerHigh size={20} weight="bold" aria-hidden="true" />
                  <span>{t.replay}</span>
                </button>

                {isSpeaking && (
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setIsSpeaking(false);
                    }}
                    className="flex min-h-11 items-center gap-2 rounded-xl bg-[var(--color-destructive)] px-4 py-2 text-sm font-bold text-[var(--color-on-destructive)]"
                  >
                    <Stop size={20} weight="fill" aria-hidden="true" />
                    <span>{t.stopSpeech}</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() =>
                setSpeechRate((r) => (r === 1 ? 1.2 : r === 1.2 ? 0.85 : 1))
              }
              className="ml-auto flex min-h-11 items-center rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-background)] px-3.5 py-2 text-sm font-bold text-[var(--color-muted-foreground)]"
              aria-label={
                language === "id"
                  ? `Kecepatan suara ${speechRate} kali. Ketuk untuk ubah.`
                  : `Voice speed ${speechRate}x. Tap to change.`
              }
            >
              {speechRate}x
            </button>
          </div>
        </section>
      </main>

      {/* Bottom Thumb-Zone Control Dock */}
      <footer
        id="capture-controls"
        className="safe-bottom sticky bottom-0 z-20 border-t-2 border-[var(--color-border)] bg-[var(--color-background)]/95 px-4 pt-3 backdrop-blur-sm"
      >
        {/* 3 Large Mode Selectors */}
        <div
          role="group"
          aria-label={language === "id" ? "Pilih Mode Luma" : "Choose Luma Mode"}
          className="mb-3 grid grid-cols-3 gap-2"
        >
          {(
            [
              { id: "scene", Icon: Eye },
              { id: "read", Icon: Article },
              { id: "color", Icon: Palette },
            ] as const
          ).map(({ id, Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setMode(id);
                  triggerHaptic(15);
                }}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2 text-sm font-bold transition-colors ${
                  active
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                    : "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)]"
                }`}
              >
                <Icon size={22} weight={active ? "fill" : "bold"} aria-hidden="true" />
                <span className="truncate">{t.modes[id].label}</span>
              </button>
            );
          })}
        </div>

        {/* Giant Primary Capture CTA + Quick Photo Upload */}
        <div className="flex items-stretch gap-3">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={captureFromCamera}
            className="flex min-h-[72px] flex-1 items-center justify-center gap-3 rounded-2xl bg-[var(--color-accent)] px-6 py-4 text-xl font-bold text-[var(--color-on-accent)] transition-opacity active:opacity-85 disabled:opacity-60"
          >
            <Camera size={28} weight="fill" aria-hidden="true" />
            <span>{isAnalyzing ? t.analyzing : t.captureAction[mode]}</span>
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl border-2 border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)] transition-colors hover:border-[var(--color-primary)] disabled:opacity-60"
            aria-label={t.choosePhoto}
          >
            <UploadSimple size={28} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </footer>

      {/* History Drawer */}
      {historyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-dialog-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
        >
          <div className="safe-bottom flex max-h-[82dvh] w-full max-w-lg flex-col rounded-t-3xl border-2 border-[var(--color-border)] bg-[var(--color-card)] sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] p-4">
              <h2 id="history-dialog-title" className="text-xl font-bold">
                {t.historyTitle}
              </h2>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      try {
                        localStorage.removeItem(HISTORY_STORAGE_KEY);
                      } catch {
                        // Ignore
                      }
                    }}
                    className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--color-destructive)] px-3 py-2 text-sm font-bold text-[var(--color-destructive)]"
                  >
                    <Trash size={18} weight="bold" aria-hidden="true" />
                    <span>{t.clearHistory}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-background)]"
                  aria-label={language === "id" ? "Tutup riwayat" : "Close history"}
                >
                  <X size={22} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {history.length === 0 ? (
                <p className="py-10 text-center text-base font-bold text-[var(--color-muted-foreground)]">
                  {t.emptyHistory}
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {history.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-2xl border-2 border-[var(--color-border)] bg-[var(--color-background)] p-4"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-base font-bold">
                          {item.colorHex && (
                            <span
                              aria-hidden="true"
                              className="h-4 w-4 rounded-full border border-[var(--color-foreground)]"
                              style={{ backgroundColor: item.colorHex }}
                            />
                          )}
                          {item.headline}
                        </span>
                        <span className="text-xs font-bold text-[var(--color-muted-foreground)]">
                          {item.timestamp}
                        </span>
                      </div>
                      <p className="mb-3 text-base leading-relaxed text-[var(--color-foreground)]">
                        {item.summary}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleReplay(item.summary, item.language)}
                        className="flex min-h-11 items-center gap-2 rounded-xl border-2 border-[var(--color-primary)] px-4 py-2 text-sm font-bold"
                      >
                        <SpeakerHigh size={18} weight="bold" aria-hidden="true" />
                        <span>{t.replay}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
