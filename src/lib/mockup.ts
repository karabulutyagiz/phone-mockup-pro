export type DeviceColor = "graphite" | "silver" | "sierra" | "rose";

export type BackgroundPreset = {
  id: string;
  name: string;
  surface: string;
  accent: string;
  glow: string;
};

export type DeviceTemplate = {
  id: string;
  name: string;
  subtitle: string;
  aspectRatio: number;
  screenInsetX: number;
  screenInsetTop: number;
  screenInsetBottom: number;
  screenRadius: number;
  islandWidth: number;
  islandHeight: number;
  islandTop: number;
};

export type Placement = {
  zoom: number;
  offsetX: number;
  offsetY: number;
};

export type LoadedAsset = {
  id: string;
  name: string;
  dataUrl: string;
  image: HTMLImageElement;
  placement: Placement;
};

export type RenderOptions = {
  width: number;
  height: number;
  device: DeviceTemplate;
  deviceColor: DeviceColor;
  background: BackgroundPreset;
  asset?: LoadedAsset;
  scaleBoost: number;
  showGuide: boolean;
};

export const DEVICE_TEMPLATES: DeviceTemplate[] = [
  {
    id: "iphone-16-pro",
    name: "iPhone 16 Pro",
    subtitle: "Titanium edge, balanced bezel",
    aspectRatio: 0.485,
    screenInsetX: 0.048,
    screenInsetTop: 0.03,
    screenInsetBottom: 0.034,
    screenRadius: 54,
    islandWidth: 0.23,
    islandHeight: 0.045,
    islandTop: 0.042,
  },
  {
    id: "iphone-16-pro-max",
    name: "iPhone 16 Pro Max",
    subtitle: "Tall hero composition",
    aspectRatio: 0.482,
    screenInsetX: 0.045,
    screenInsetTop: 0.028,
    screenInsetBottom: 0.032,
    screenRadius: 56,
    islandWidth: 0.235,
    islandHeight: 0.044,
    islandTop: 0.04,
  },
  {
    id: "iphone-15",
    name: "iPhone 15",
    subtitle: "Soft shell, modern finish",
    aspectRatio: 0.49,
    screenInsetX: 0.05,
    screenInsetTop: 0.031,
    screenInsetBottom: 0.035,
    screenRadius: 50,
    islandWidth: 0.22,
    islandHeight: 0.043,
    islandTop: 0.041,
  },
];

export const BACKGROUNDS: BackgroundPreset[] = [
  {
    id: "aurora",
    name: "Aurora Studio",
    surface: "#f5efe6",
    accent: "#f7b267",
    glow: "#6e8efb",
  },
  {
    id: "midnight",
    name: "Midnight Glass",
    surface: "#101728",
    accent: "#6bd6ff",
    glow: "#3456ff",
  },
  {
    id: "editorial",
    name: "Editorial Sand",
    surface: "#e9dccb",
    accent: "#c86b43",
    glow: "#4d6b6d",
  },
  {
    id: "mint",
    name: "Mint Signal",
    surface: "#dcefe6",
    accent: "#0d7c66",
    glow: "#6fa0ff",
  },
];

export const EXPORT_PRESETS = [
  { label: "Story 1080 x 1920", width: 1080, height: 1920 },
  { label: "Square 2000 x 2000", width: 2000, height: 2000 },
  { label: "Tall 1440 x 2560", width: 1440, height: 2560 },
  { label: "App Store 1290 x 2796", width: 1290, height: 2796 },
];

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function buildBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  background: BackgroundPreset,
) {
  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, background.surface);
  base.addColorStop(1, mix(background.surface, "#ffffff", 0.2));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  const glowA = ctx.createRadialGradient(width * 0.22, height * 0.18, 0, width * 0.22, height * 0.18, width * 0.42);
  glowA.addColorStop(0, alpha(background.accent, 0.34));
  glowA.addColorStop(1, alpha(background.accent, 0));
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, width, height);

  const glowB = ctx.createRadialGradient(width * 0.8, height * 0.78, 0, width * 0.8, height * 0.78, width * 0.5);
  glowB.addColorStop(0, alpha(background.glow, 0.32));
  glowB.addColorStop(1, alpha(background.glow, 0));
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = alpha("#ffffff", 0.34);
  ctx.lineWidth = Math.max(width, height) * 0.0015;
  for (let i = 0; i < 4; i += 1) {
    roundedRectPath(
      ctx,
      width * (0.05 + i * 0.012),
      height * (0.06 + i * 0.014),
      width * (0.9 - i * 0.024),
      height * (0.88 - i * 0.028),
      width * 0.05,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function getPhonePalette(color: DeviceColor) {
  switch (color) {
    case "silver":
      return { top: "#f2f3f7", mid: "#cfd5dc", bottom: "#9ca4ae", edge: "#ffffff" };
    case "sierra":
      return { top: "#b8c0d7", mid: "#8087a3", bottom: "#52576f", edge: "#d7deee" };
    case "rose":
      return { top: "#e8c9c4", mid: "#be918a", bottom: "#7d5d58", edge: "#f6e0dc" };
    default:
      return { top: "#787a80", mid: "#404247", bottom: "#17181d", edge: "#a8acb5" };
  }
}

export function getSmartPlacement(image: HTMLImageElement): Placement {
  const portraitBias = image.height > image.width ? 1.03 : 1.12;
  return {
    zoom: portraitBias,
    offsetX: 0,
    offsetY: 0,
  };
}

export function renderMockup(ctx: CanvasRenderingContext2D, options: RenderOptions) {
  const { width, height, device, deviceColor, background, asset, scaleBoost, showGuide } = options;
  ctx.clearRect(0, 0, width, height);
  buildBackground(ctx, width, height, background);

  const phoneHeight = height * 0.74 * scaleBoost;
  const phoneWidth = phoneHeight * device.aspectRatio;
  const phoneX = width / 2 - phoneWidth / 2;
  const phoneY = height / 2 - phoneHeight / 2;
  const phoneRadius = phoneWidth * 0.14;
  const screenX = phoneX + phoneWidth * device.screenInsetX;
  const screenY = phoneY + phoneHeight * device.screenInsetTop;
  const screenWidth = phoneWidth * (1 - device.screenInsetX * 2);
  const screenHeight = phoneHeight * (1 - device.screenInsetTop - device.screenInsetBottom);
  const screenRadius = Math.min(screenWidth, screenHeight) * 0.08;
  const palette = getPhonePalette(deviceColor);
  const frameInset = phoneWidth * 0.014;
  const innerShellX = phoneX + frameInset;
  const innerShellY = phoneY + frameInset;
  const innerShellWidth = phoneWidth - frameInset * 2;
  const innerShellHeight = phoneHeight - frameInset * 2;
  const innerShellRadius = phoneRadius * 0.92;

  ctx.save();
  ctx.shadowColor = alpha("#0b0d12", 0.28);
  ctx.shadowBlur = phoneWidth * 0.18;
  ctx.shadowOffsetY = phoneWidth * 0.09;
  roundedRectPath(ctx, phoneX, phoneY, phoneWidth, phoneHeight, phoneRadius);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.restore();

  ctx.save();
  const shell = ctx.createLinearGradient(phoneX, phoneY, phoneX + phoneWidth, phoneY + phoneHeight);
  shell.addColorStop(0, palette.top);
  shell.addColorStop(0.45, palette.mid);
  shell.addColorStop(1, palette.bottom);
  roundedRectPath(ctx, phoneX, phoneY, phoneWidth, phoneHeight, phoneRadius);
  ctx.fillStyle = shell;
  ctx.fill();
  ctx.lineWidth = Math.max(4, phoneWidth * 0.014);
  ctx.strokeStyle = alpha(palette.edge, 0.85);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  const innerShell = ctx.createLinearGradient(innerShellX, innerShellY, innerShellX, innerShellY + innerShellHeight);
  innerShell.addColorStop(0, alpha("#ffffff", 0.18));
  innerShell.addColorStop(0.2, alpha(palette.top, 0.34));
  innerShell.addColorStop(1, alpha("#020202", 0.26));
  roundedRectPath(ctx, innerShellX, innerShellY, innerShellWidth, innerShellHeight, innerShellRadius);
  ctx.fillStyle = innerShell;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundedRectPath(ctx, innerShellX, innerShellY, innerShellWidth, innerShellHeight, innerShellRadius);
  ctx.clip();
  const steelGlow = ctx.createLinearGradient(phoneX, phoneY + phoneHeight * 0.15, phoneX + phoneWidth, phoneY + phoneHeight * 0.85);
  steelGlow.addColorStop(0, alpha("#ffffff", 0.2));
  steelGlow.addColorStop(0.2, alpha("#ffffff", 0.03));
  steelGlow.addColorStop(0.5, alpha("#ffffff", 0));
  steelGlow.addColorStop(0.75, alpha("#ffffff", 0.06));
  steelGlow.addColorStop(1, alpha("#000000", 0.16));
  ctx.fillStyle = steelGlow;
  ctx.fillRect(innerShellX, innerShellY, innerShellWidth, innerShellHeight);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = alpha("#ffffff", 0.3);
  ctx.lineWidth = Math.max(1.5, phoneWidth * 0.003);
  roundedRectPath(
    ctx,
    phoneX + phoneWidth * 0.01,
    phoneY + phoneHeight * 0.008,
    phoneWidth * 0.98,
    phoneHeight * 0.984,
    phoneRadius * 0.97,
  );
  ctx.stroke();
  ctx.restore();

  ctx.save();
  const reflection = ctx.createLinearGradient(phoneX, phoneY, phoneX + phoneWidth * 0.8, phoneY + phoneHeight * 0.45);
  reflection.addColorStop(0, alpha("#ffffff", 0.34));
  reflection.addColorStop(0.5, alpha("#ffffff", 0.08));
  reflection.addColorStop(1, alpha("#ffffff", 0));
  roundedRectPath(ctx, phoneX + phoneWidth * 0.02, phoneY + phoneHeight * 0.01, phoneWidth * 0.38, phoneHeight * 0.88, phoneRadius * 0.55);
  ctx.fillStyle = reflection;
  ctx.fill();
  ctx.restore();

  ctx.save();
  const rimLight = ctx.createLinearGradient(phoneX, phoneY, phoneX + phoneWidth, phoneY);
  rimLight.addColorStop(0, alpha("#ffffff", 0.18));
  rimLight.addColorStop(0.18, alpha("#ffffff", 0));
  rimLight.addColorStop(0.82, alpha("#ffffff", 0));
  rimLight.addColorStop(1, alpha("#ffffff", 0.12));
  roundedRectPath(ctx, phoneX, phoneY, phoneWidth, phoneHeight, phoneRadius);
  ctx.strokeStyle = rimLight;
  ctx.lineWidth = Math.max(1.5, phoneWidth * 0.004);
  ctx.stroke();
  ctx.restore();

  drawButtons(ctx, phoneX, phoneY, phoneWidth, phoneHeight, palette);

  ctx.save();
  roundedRectPath(ctx, screenX, screenY, screenWidth, screenHeight, screenRadius);
  ctx.clip();
  ctx.fillStyle = "#050608";
  ctx.fillRect(screenX, screenY, screenWidth, screenHeight);

  if (asset) {
    drawCoverImage(ctx, asset, screenX, screenY, screenWidth, screenHeight);

    const overlay = ctx.createLinearGradient(screenX, screenY, screenX, screenY + screenHeight);
    overlay.addColorStop(0, alpha("#ffffff", 0.04));
    overlay.addColorStop(0.4, alpha("#ffffff", 0));
    overlay.addColorStop(1, alpha("#000000", 0.18));
    ctx.fillStyle = overlay;
    ctx.fillRect(screenX, screenY, screenWidth, screenHeight);
  } else {
    const empty = ctx.createLinearGradient(screenX, screenY, screenX + screenWidth, screenY + screenHeight);
    empty.addColorStop(0, alpha(background.accent, 0.24));
    empty.addColorStop(1, alpha(background.glow, 0.2));
    ctx.fillStyle = empty;
    ctx.fillRect(screenX, screenY, screenWidth, screenHeight);

    ctx.fillStyle = alpha("#ffffff", 0.84);
    ctx.font = `${Math.round(screenWidth * 0.06)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Drop visuals here", screenX + screenWidth / 2, screenY + screenHeight / 2);
    ctx.font = `${Math.round(screenWidth * 0.03)}px sans-serif`;
    ctx.fillStyle = alpha("#ffffff", 0.54);
    ctx.fillText("Smart crop prepares the first layout", screenX + screenWidth / 2, screenY + screenHeight / 2 + screenWidth * 0.08);
  }

  if (showGuide) {
    ctx.strokeStyle = alpha("#8ceec7", 0.9);
    ctx.lineWidth = Math.max(2, width * 0.0025);
    ctx.setLineDash([12, 12]);
    roundedRectPath(ctx, screenX, screenY, screenWidth, screenHeight, screenRadius);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  ctx.save();
  roundedRectPath(ctx, screenX, screenY, screenWidth, screenHeight, screenRadius);
  ctx.lineWidth = Math.max(2, phoneWidth * 0.008);
  ctx.strokeStyle = alpha("#1b1d21", 0.75);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  const screenGlass = ctx.createLinearGradient(screenX, screenY, screenX + screenWidth * 0.35, screenY + screenHeight * 0.5);
  screenGlass.addColorStop(0, alpha("#ffffff", 0.08));
  screenGlass.addColorStop(0.22, alpha("#ffffff", 0.02));
  screenGlass.addColorStop(0.5, alpha("#ffffff", 0));
  roundedRectPath(ctx, screenX + screenWidth * 0.02, screenY + screenHeight * 0.015, screenWidth * 0.36, screenHeight * 0.72, screenRadius * 0.5);
  ctx.fillStyle = screenGlass;
  ctx.fill();
  ctx.restore();
}

function drawButtons(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  palette: ReturnType<typeof getPhonePalette>,
) {
  ctx.save();
  const buttonFill = ctx.createLinearGradient(x, y, x + width * 0.03, y);
  buttonFill.addColorStop(0, alpha("#ffffff", 0.12));
  buttonFill.addColorStop(0.4, alpha(palette.edge, 0.95));
  buttonFill.addColorStop(1, alpha("#000000", 0.35));
  ctx.fillStyle = buttonFill;
  roundedRectPath(ctx, x - width * 0.009, y + height * 0.18, width * 0.012, height * 0.14, width * 0.008);
  ctx.fill();
  roundedRectPath(ctx, x - width * 0.009, y + height * 0.36, width * 0.012, height * 0.08, width * 0.008);
  ctx.fill();
  roundedRectPath(ctx, x - width * 0.009, y + height * 0.46, width * 0.012, height * 0.08, width * 0.008);
  ctx.fill();
  roundedRectPath(ctx, x + width * 0.997, y + height * 0.28, width * 0.012, height * 0.12, width * 0.008);
  ctx.fill();
  ctx.restore();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  asset: LoadedAsset,
  screenX: number,
  screenY: number,
  screenWidth: number,
  screenHeight: number,
) {
  const coverScale = Math.max(screenWidth / asset.image.width, screenHeight / asset.image.height) * asset.placement.zoom;
  const drawWidth = asset.image.width * coverScale;
  const drawHeight = asset.image.height * coverScale;
  const drawX = screenX + (screenWidth - drawWidth) / 2 + asset.placement.offsetX * screenWidth;
  const drawY = screenY + (screenHeight - drawHeight) / 2 + asset.placement.offsetY * screenHeight;
  ctx.drawImage(asset.image, drawX, drawY, drawWidth, drawHeight);
}

export function renderToCanvas(canvas: HTMLCanvasElement, options: RenderOptions) {
  canvas.width = options.width;
  canvas.height = options.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  renderMockup(ctx, options);
}

export function downloadCanvas(canvas: HTMLCanvasElement, fileName: string) {
  const url = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
}

export function clampPlacement(placement: Placement): Placement {
  return {
    zoom: clamp(placement.zoom, 1, 3),
    offsetX: clamp(placement.offsetX, -0.9, 0.9),
    offsetY: clamp(placement.offsetY, -0.9, 0.9),
  };
}

export function alpha(hex: string, opacity: number) {
  const normalized = hex.replace("#", "");
  const full = normalized.length === 3 ? normalized.split("").map((part) => `${part}${part}`).join("") : normalized;
  const red = Number.parseInt(full.slice(0, 2), 16);
  const green = Number.parseInt(full.slice(2, 4), 16);
  const blue = Number.parseInt(full.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function mix(colorA: string, colorB: string, amount: number) {
  const a = hexToRgb(colorA);
  const b = hexToRgb(colorB);
  const blend = {
    r: Math.round(a.r + (b.r - a.r) * amount),
    g: Math.round(a.g + (b.g - a.g) * amount),
    b: Math.round(a.b + (b.b - a.b) * amount),
  };
  return `rgb(${blend.r}, ${blend.g}, ${blend.b})`;
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const full = normalized.length === 3 ? normalized.split("").map((part) => `${part}${part}`).join("") : normalized;
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
