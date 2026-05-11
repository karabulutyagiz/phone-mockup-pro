"use client";

import { ChangeEvent, PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  BACKGROUNDS,
  clampPlacement,
  DEVICE_TEMPLATES,
  DeviceColor,
  downloadCanvas,
  EXPORT_PRESETS,
  getSmartPlacement,
  LoadedAsset,
  renderToCanvas,
} from "@/lib/mockup";

const PREVIEW_WIDTH = 1080;
const PREVIEW_HEIGHT = 1350;

const DEVICE_COLORS: Array<{ id: DeviceColor; label: string; swatch: string }> = [
  { id: "graphite", label: "Graphite", swatch: "#45484f" },
  { id: "silver", label: "Silver", swatch: "#d7dce3" },
  { id: "sierra", label: "Sierra", swatch: "#8a91ae" },
  { id: "rose", label: "Rose", swatch: "#d6a39b" },
];

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readImage(file: File) {
  return new Promise<LoadedAsset>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("file-read-failed"));
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        resolve({
          id: uid(),
          name: file.name.replace(/\.[^.]+$/, ""),
          dataUrl: reader.result as string,
          image,
          placement: getSmartPlacement(image),
        });
      };
      image.onerror = () => reject(new Error("image-load-failed"));
      image.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [assets, setAssets] = useState<LoadedAsset[]>([]);
  const [activeAssetId, setActiveAssetId] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState(DEVICE_TEMPLATES[0].id);
  const [deviceColor, setDeviceColor] = useState<DeviceColor>("graphite");
  const [backgroundId, setBackgroundId] = useState(BACKGROUNDS[0].id);
  const [exportWidth, setExportWidth] = useState(1080);
  const [exportHeight, setExportHeight] = useState(1920);
  const [scaleBoost, setScaleBoost] = useState(1);
  const [showGuide, setShowGuide] = useState(false);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const activeAsset = useMemo(
    () => assets.find((asset) => asset.id === activeAssetId),
    [assets, activeAssetId],
  );
  const activeDevice = useMemo(
    () => DEVICE_TEMPLATES.find((device) => device.id === deviceId) ?? DEVICE_TEMPLATES[0],
    [deviceId],
  );
  const activeBackground = useMemo(
    () => BACKGROUNDS.find((background) => background.id === backgroundId) ?? BACKGROUNDS[0],
    [backgroundId],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderToCanvas(canvas, {
      width: PREVIEW_WIDTH,
      height: PREVIEW_HEIGHT,
      device: activeDevice,
      deviceColor,
      background: activeBackground,
      asset: activeAsset,
      scaleBoost,
      showGuide,
    });
  }, [activeAsset, activeBackground, activeDevice, deviceColor, scaleBoost, showGuide]);

  function updatePlacement(patch: Partial<LoadedAsset["placement"]>) {
    if (!activeAssetId) return;
    setAssets((current) =>
      current.map((asset) =>
        asset.id === activeAssetId
          ? {
              ...asset,
              placement: clampPlacement({
                ...asset.placement,
                ...patch,
              }),
            }
          : asset,
      ),
    );
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    const loaded = await Promise.all(files.map((file) => readImage(file)));
    setAssets((current) => [...loaded, ...current]);
    setActiveAssetId((current) => current ?? loaded[0]?.id ?? null);
    event.target.value = "";
  }

  function resetSmartCrop() {
    if (!activeAsset) return;
    updatePlacement(getSmartPlacement(activeAsset.image));
  }

  function removeAsset(id: string) {
    setAssets((current) => {
      const nextAssets = current.filter((asset) => asset.id !== id);
      setActiveAssetId((currentActive) =>
        currentActive === id ? nextAssets[0]?.id ?? null : currentActive,
      );
      return nextAssets;
    });
  }

  function exportSingle(asset = activeAsset) {
    const canvas = exportCanvasRef.current;
    if (!canvas || !asset) return;
    renderToCanvas(canvas, {
      width: exportWidth,
      height: exportHeight,
      device: activeDevice,
      deviceColor,
      background: activeBackground,
      asset,
      scaleBoost,
      showGuide: false,
    });
    downloadCanvas(canvas, `${asset.name || "mockup"}-${activeDevice.id}-${exportWidth}x${exportHeight}.png`);
  }

  async function exportBatch() {
    for (const asset of assets) {
      exportSingle(asset);
      await new Promise((resolve) => window.setTimeout(resolve, 180));
    }
  }

  function onCanvasPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (!activeAsset) return;
    dragRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onCanvasPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    if (!dragRef.current || !activeAsset) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const deltaX = (event.clientX - dragRef.current.x) / bounds.width;
    const deltaY = (event.clientY - dragRef.current.y) / bounds.height;
    dragRef.current = { x: event.clientX, y: event.clientY };
    updatePlacement({
      offsetX: activeAsset.placement.offsetX + deltaX * 1.3,
      offsetY: activeAsset.placement.offsetY + deltaY * 1.3,
    });
  }

  function onCanvasPointerEnd(event: PointerEvent<HTMLCanvasElement>) {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#163354_0%,#0c1626_38%,#08111f_100%)] px-4 py-4 text-white md:px-6 md:py-6">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-[1700px] flex-col overflow-hidden rounded-[32px] border border-white/10 bg-white/6 shadow-[0_30px_120px_rgba(2,8,23,0.55)] backdrop-blur-xl">
        <header className="border-b border-white/10 px-5 py-4 md:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <p className="mb-2 font-[family:var(--font-display)] text-xs uppercase tracking-[0.35em] text-[#f7b267]">Mockup Studio Pro</p>
              <h1 className="font-[family:var(--font-display)] text-3xl font-semibold tracking-[-0.04em] text-white md:text-5xl">
                iPhone framed mockup editor with clean PNG export.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300 md:text-base">
                Smart crop gives you the first placement, then you drag, zoom and export single or batch visuals in any size you want.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => exportSingle()}
                disabled={!activeAsset}
                className="rounded-full bg-[#f7b267] px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-[#ffc98f] disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-white/50"
              >
                PNG indir
              </button>
              <button
                type="button"
                onClick={exportBatch}
                disabled={!assets.length}
                className="rounded-full border border-white/15 bg-white/8 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/14 disabled:cursor-not-allowed disabled:text-white/40"
              >
                Toplu export
              </button>
            </div>
          </div>
        </header>

        <div className="grid flex-1 gap-px bg-white/10 lg:grid-cols-[320px_minmax(0,1fr)_360px]">
          <section className="space-y-6 bg-[#0d1727] px-5 py-5 md:px-6">
            <Panel title="Gorseller">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[28px] border border-dashed border-white/15 bg-white/5 px-5 py-8 text-center transition hover:border-[#f7b267] hover:bg-white/8">
                <span className="font-[family:var(--font-display)] text-lg">Gorsel ekle</span>
                <span className="mt-2 text-sm text-slate-400">Birden fazla PNG, JPG veya WebP yukleyebilirsin.</span>
                <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
              </label>
              <div className="mt-4 space-y-3">
                {assets.length ? (
                  assets.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => setActiveAssetId(asset.id)}
                      className={`flex w-full items-center gap-3 rounded-[20px] border px-3 py-3 text-left transition ${
                        asset.id === activeAssetId ? "border-[#f7b267] bg-white/12" : "border-white/10 bg-white/5 hover:bg-white/8"
                      }`}
                    >
                      <img src={asset.dataUrl} alt={asset.name} className="h-14 w-14 rounded-2xl object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">{asset.name}</span>
                        <span className="block text-xs text-slate-400">Smart crop hazir</span>
                      </span>
                      <span
                        onClick={(event) => {
                          event.stopPropagation();
                          removeAsset(asset.id);
                        }}
                        className="rounded-full border border-white/10 px-2 py-1 text-xs text-slate-300 hover:bg-white/10"
                      >
                        Sil
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="rounded-[20px] border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-400">
                    Mockup icine koymak istedigin ekran goruntulerini yuklediginde burada listelenir.
                  </p>
                )}
              </div>
            </Panel>

            <Panel title="Cihaz">
              <div className="grid gap-3">
                {DEVICE_TEMPLATES.map((device) => (
                  <button
                    key={device.id}
                    type="button"
                    onClick={() => setDeviceId(device.id)}
                    className={`rounded-[22px] border px-4 py-4 text-left transition ${
                      device.id === deviceId ? "border-[#8ceec7] bg-white/12" : "border-white/10 bg-white/5 hover:bg-white/8"
                    }`}
                  >
                    <span className="block font-semibold text-white">{device.name}</span>
                    <span className="mt-1 block text-sm text-slate-400">{device.subtitle}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                {DEVICE_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => setDeviceColor(color.id)}
                    className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${
                      color.id === deviceColor ? "border-white/60 bg-white/12 text-white" : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/8"
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color.swatch }} />
                    {color.label}
                  </button>
                ))}
              </div>
            </Panel>
          </section>

          <section className="relative flex min-h-[500px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(247,178,103,0.15),transparent_30%),radial-gradient(circle_at_bottom,rgba(105,184,255,0.18),transparent_32%),linear-gradient(180deg,#0b1320,#0d1727)] px-4 py-6 md:px-8">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:34px_34px] opacity-20" />
            <div className="relative w-full max-w-[860px] rounded-[36px] border border-white/10 bg-white/5 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur">
              <canvas
                ref={canvasRef}
                width={PREVIEW_WIDTH}
                height={PREVIEW_HEIGHT}
                onPointerDown={onCanvasPointerDown}
                onPointerMove={onCanvasPointerMove}
                onPointerUp={onCanvasPointerEnd}
                onPointerCancel={onCanvasPointerEnd}
                className="block aspect-[4/5] w-full cursor-grab rounded-[28px] bg-black/20 active:cursor-grabbing"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-300">
                <span>Canvas uzerinde tutup surukleyerek ic goruntuyu manuel yerlestir.</span>
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-[#8ceec7]">
                  {exportWidth} x {exportHeight}
                </span>
              </div>
            </div>
          </section>

          <section className="space-y-6 bg-[#0d1727] px-5 py-5 md:px-6">
            <Panel title="Arka Plan">
              <div className="grid grid-cols-2 gap-3">
                {BACKGROUNDS.map((background) => (
                  <button
                    key={background.id}
                    type="button"
                    onClick={() => setBackgroundId(background.id)}
                    className={`rounded-[24px] border p-3 text-left transition ${
                      background.id === backgroundId ? "border-[#f7b267]" : "border-white/10 hover:bg-white/6"
                    }`}
                    style={{
                      background: `radial-gradient(circle at top left, ${background.accent}55, transparent 40%), radial-gradient(circle at bottom right, ${background.glow}55, transparent 42%), ${background.surface}`,
                    }}
                  >
                    <span className="block font-semibold text-slate-950">{background.name}</span>
                  </button>
                ))}
              </div>
            </Panel>

            <Panel title="Yerlesim">
              <div className="space-y-4">
                <RangeField
                  label="Zoom"
                  value={activeAsset?.placement.zoom ?? 1}
                  min={1}
                  max={3}
                  step={0.01}
                  disabled={!activeAsset}
                  onChange={(value) => updatePlacement({ zoom: value })}
                />
                <RangeField
                  label="Yatay"
                  value={activeAsset?.placement.offsetX ?? 0}
                  min={-0.9}
                  max={0.9}
                  step={0.01}
                  disabled={!activeAsset}
                  onChange={(value) => updatePlacement({ offsetX: value })}
                />
                <RangeField
                  label="Dikey"
                  value={activeAsset?.placement.offsetY ?? 0}
                  min={-0.9}
                  max={0.9}
                  step={0.01}
                  disabled={!activeAsset}
                  onChange={(value) => updatePlacement({ offsetY: value })}
                />
                <RangeField
                  label="Frame scale"
                  value={scaleBoost}
                  min={0.9}
                  max={1.08}
                  step={0.01}
                  onChange={setScaleBoost}
                />
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={resetSmartCrop}
                    disabled={!activeAsset}
                    className="flex-1 rounded-full border border-white/15 bg-white/8 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/14 disabled:cursor-not-allowed disabled:text-white/40"
                  >
                    Smart crop yenile
                  </button>
                  <label className="flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-3 text-sm text-slate-300">
                    <input type="checkbox" checked={showGuide} onChange={(event) => setShowGuide(event.target.checked)} />
                    Guide
                  </label>
                </div>
              </div>
            </Panel>

            <Panel title="PNG Export">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="rounded-[22px] border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                  Genislik
                  <input
                    type="number"
                    min={320}
                    value={exportWidth}
                    onChange={(event) => setExportWidth(Number(event.target.value) || 1080)}
                    className="mt-2 w-full bg-transparent text-lg font-semibold text-white outline-none"
                  />
                </label>
                <label className="rounded-[22px] border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                  Yukseklik
                  <input
                    type="number"
                    min={320}
                    value={exportHeight}
                    onChange={(event) => setExportHeight(Number(event.target.value) || 1920)}
                    className="mt-2 w-full bg-transparent text-lg font-semibold text-white outline-none"
                  />
                </label>
              </div>
              <div className="mt-4 grid gap-3">
                {EXPORT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setExportWidth(preset.width);
                      setExportHeight(preset.height);
                    }}
                    className="rounded-[20px] border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-white/8"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </Panel>
          </section>
        </div>
      </div>
      <canvas ref={exportCanvasRef} className="hidden" />
    </main>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-[family:var(--font-display)] text-sm uppercase tracking-[0.24em] text-slate-400">{title}</h2>
      </div>
      <div className="rounded-[30px] border border-white/10 bg-white/6 p-4">{children}</div>
    </section>
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className={`block ${disabled ? "opacity-40" : ""}`}>
      <span className="mb-2 flex items-center justify-between text-sm text-slate-300">
        <span>{label}</span>
        <span>{value.toFixed(2)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-[#f7b267]"
      />
    </label>
  );
}
