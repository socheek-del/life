// Draws the shareable "life in weeks" poster onto a canvas (1200 × 1800, portrait).

import { dayNum, gridModel } from "./grid";
import { completedYears, gridRows, lifeStats } from "./life";

export interface PosterData {
  name: string | null;
  birth: string;
  end: string;
  today: string;
  events: { title: string; kind: "chapter" | "milestone"; start: string; end: string | null; color: string }[];
}

export type PosterTheme = "light" | "dark";

const THEMES = {
  light: { bg: "#f3f4f5", ink: "#15181b", muted: "#646b72", ahead: "#dcdfe2", lived: "#2a2f34", accent: "#2f5d55", line: "#d3d7da" },
  dark: { bg: "#0d0f10", ink: "#eceef0", muted: "#9aa1a8", ahead: "#25292d", lived: "#d6dadd", accent: "#8cc1b3", line: "#2a2f33" },
};

export const POSTER_W = 1200;
export const POSTER_H = 1800;
const nf = new Intl.NumberFormat("en");
const monthYear = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
const my = (iso: string) => monthYear.format(new Date(`${iso}T00:00:00Z`));

export async function drawPoster(canvas: HTMLCanvasElement, d: PosterData, theme: PosterTheme) {
  await document.fonts?.ready;
  const t = THEMES[theme];
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const ctx = canvas.getContext("2d")!;
  const s = lifeStats(d.birth, d.end, d.today);
  const M = 96;

  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);

  ctx.fillStyle = t.muted;
  ctx.font = "500 22px Inter, system-ui, sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(spaced("A LIFE IN WEEKS"), M, M + 10);

  ctx.fillStyle = t.ink;
  ctx.font = "400 86px 'Instrument Serif', Georgia, serif";
  ctx.fillText(d.name || "One life", M, M + 104);

  ctx.fillStyle = t.muted;
  ctx.font = "400 26px Inter, system-ui, sans-serif";
  ctx.fillText(`${my(d.birth)} – ${s.overtime ? "still here" : `around ${my(d.end)}`}`, M, M + 150);

  // Big numbers.
  const top = M + 230;
  const cols = [
    [nf.format(s.lived.weeks), "WEEKS LIVED"],
    [nf.format(s.left.weeks), "WEEKS AHEAD"],
    [`${Math.round(s.progress * 100)}%`, "OF THE WAY"],
  ];
  const colW = (POSTER_W - 2 * M) / 3;
  cols.forEach(([n, l], i) => {
    const x = M + i * colW;
    ctx.fillStyle = t.ink;
    ctx.font = "300 72px Inter, system-ui, sans-serif";
    ctx.fillText(n, x, top);
    ctx.fillStyle = t.muted;
    ctx.font = "500 18px Inter, system-ui, sans-serif";
    ctx.fillText(spaced(l), x, top + 36);
    if (i) {
      ctx.fillStyle = t.line;
      ctx.fillRect(x - 28, top - 62, 1, 104);
    }
  });

  // Weeks grid.
  const rows = Math.max(gridRows(d.birth, d.end), gridRows(d.birth, d.today));
  const model = gridModel(d.birth, "weeks", rows);
  const gridTop = top + 110;
  const legendH = d.events.some((e) => e.kind === "chapter") ? 90 : 30;
  const availH = POSTER_H - gridTop - M - legendH;
  const labelW = 44;
  const pitch = Math.min((POSTER_W - 2 * M - labelW) / 52, availH / rows);
  const size = pitch * 0.8;
  const gridW = labelW + 52 * pitch;
  const left = (POSTER_W - gridW) / 2;
  const today = dayNum(d.today);
  const endN = dayNum(d.end);
  const chapters = d.events.filter((e) => e.kind === "chapter").map((e) => ({ ...e, s: dayNum(e.start), e: e.end ? dayNum(e.end) : today + 1 }));

  ctx.font = "500 16px Inter, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  for (let r = 0; r < rows; r++) {
    const y = gridTop + r * pitch;
    if (r % 10 === 0) {
      ctx.fillStyle = t.muted;
      ctx.fillText(String(r), left, y + size / 2);
    }
    for (let c = 0; c < 52; c++) {
      const st = model.start(r, c);
      if (st >= endN && st > today) continue;
      const en = model.end(r, c);
      const lived = en <= today;
      const now = st <= today && today < en;
      const ch = chapters.find((x) => x.s < en && st < x.e);
      ctx.globalAlpha = ch && !lived && !now ? 0.4 : 1;
      ctx.fillStyle = now ? t.accent : ch ? ch.color : lived ? t.lived : t.ahead;
      ctx.beginPath();
      ctx.roundRect(left + labelW + c * pitch, y, size, size, Math.min(3, size * 0.2));
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Legend: chapters.
  let lx = M;
  const ly = POSTER_H - M - legendH + 40;
  ctx.font = "400 20px Inter, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  for (const ch of chapters.slice(0, 8)) {
    const w = ctx.measureText(ch.title).width + 52;
    if (lx + w > POSTER_W - M) break;
    ctx.fillStyle = ch.color;
    ctx.beginPath();
    ctx.arc(lx + 8, ly, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = t.ink;
    ctx.fillText(ch.title, lx + 24, ly);
    lx += w;
  }

  ctx.fillStyle = t.muted;
  ctx.font = "500 18px Inter, system-ui, sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(spaced(`AGE ${completedYears(d.birth, d.today)}`), M, POSTER_H - M + 40);
  const site = spaced("LIFE.BEANROTI.COM");
  ctx.fillText(site, POSTER_W - M - ctx.measureText(site).width, POSTER_H - M + 40);
}

/** Canvas has no letter-spacing everywhere yet; thin spaces between capitals do the job. */
function spaced(s: string) {
  return s.split("").join(" ");
}
