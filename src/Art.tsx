import { classics } from "./classics";
import art from "./sets.json";
import { pigment, Theme } from "./theme";
import React, { useContext } from "react";
import { Appearance, boards } from "./theme";
import Svg, { Path, G } from "react-native-svg";
import { Chess, Piece } from "chess.js";
import { Side, indexOf } from "./lesson";

const shapes = {
  p: "M16 36 Q20 31 20 24 A8 8 0 1 1 30 24 Q30 31 34 36 L36 40 H14Z",
  r: "M11 8H18V14H22V8H28V14H32V8H39V19L34 23V34L37 39H13L16 34V23L11 19Z",
  n: "M12 39Q13 33 23 26L26 19Q20 21 18 26L10 28L7 22L17 10L16 4L24 8L29 5L30 10Q42 16 38 39Z",
  b: "M14 37Q19 35 19 29Q7 21 23 9A3 3 0 1 1 27 9Q43 21 31 29Q31 34 36 37L37 40H13Z",
  q: "M13 33L7 14L18 24L16 10L23 22L25 7L28 22L35 10L32 24L43 14L37 33L38 39H12Z",
  k: "M15 39L14 32C0 13 16 13 21 20Q16 12 23 12V10H19V6H23V3H27V6H31V10H27V12Q34 12 29 20C34 13 50 13 36 32L35 39Z",
};
const accents = {
  n: "M18 15h1 M30 15Q37 24 33 32",
  b: "M30 14L23 22 M20 29H30",
  q: "M15 31Q25 28 35 31M16 35H34",
  k: "M16 32Q25 28 34 32 M25 19V28",
  r: "M16 20H34M18 33H32",
  p: "M19 35H31",
};
const modern = {
  p: "M15 38L21 23L16 17L19 9H31L34 17L29 23L35 38Z",
  r: "M10 8H17V14H21V8H29V14H33V8H40V19L32 25L37 39H13L18 25L10 19Z",
  n: "M10 39L25 22L10 26L6 20L19 7H30L26 3L39 9L34 12L42 39Z",
  b: "M12 39L20 27L14 18L25 4L36 18L30 27L38 39Z",
  q: "M13 39L6 10L18 21L25 4L32 21L44 10L37 39Z",
  k: "M14 39L9 16H22V12H17V6H22V2H28V6H33V12H28V16H41L36 39Z",
};
const vintage = {
  p: "M13 39Q22 34 21 24H16V21H20A8 8 0 1 1 30 21H34V24H29Q28 34 37 39Z",
  r: "M10 6H16V12H22V6H28V12H34V6H40V18L33 22Q29 33 39 39H11Q21 33 17 22L10 18Z",
  n: "M11 39Q11 34 21 29Q27 25 26 19Q20 21 18 26L9 29Q5 26 6 22L16 10L15 4L22 7Q41 4 43 27L39 25L41 31L37 30L39 39Z",
  b: "M12 39Q22 33 19 29H15V26H18Q9 20 23 10A4 4 0 1 1 27 10Q41 20 32 26H35V29H31Q28 33 38 39Z",
  q: "M12 39Q20 32 7 15A3 3 0 1 1 10 13L18 23L15 11A3 3 0 1 1 18 10L22 22L24 8A3 3 0 1 1 26 8L28 22L32 10A3 3 0 1 1 35 11L32 23L40 13A3 3 0 1 1 43 15Q30 32 38 39Z",
  k: "M13 39Q18 34 12 29C1 17 12 10 21 18L23 14V10H19V6H23V2H27V6H31V10H27V14L29 18C38 10 49 17 38 29Q32 34 37 39Z",
};
const sets = [shapes, modern, vintage];
const styles = [
  art.spatial,
  art.fantasy,
  art.celtic,
  art.rhosgfx,
  art.eyes,
  art.freak,
  art.skulls,
];
const paths = (piece: Piece, set: number, theme: Theme) => {
  const fill = pigment(theme, piece.color, set),
    stroke = "#14191b",
    dark = piece.color === "b";
  if (set >= 10) {
    const [body, engraving] = classics[set - 10][piece.type];
    const ink = dark ? "#e2e8de" : stroke;
    const base =
      piece.type === "p" ? "M12 39H38L40 44H10Z" : "M10 39H40L43 44H7Z";
    return (
      <G
        fill={fill}
        stroke={stroke}
        strokeWidth={set === 11 || set === 14 ? 2.7 : set === 17 ? 1.7 : 2}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Path d={body} />
        <Path
          d={engraving}
          strokeWidth={
            set === 11 || set === 14 ? 2.4 : set === 17 ? 1.45 : 1.75
          }
          stroke={ink}
          fill="none"
        />
        <Path
          d={
            set === 12 || set === 15 || set === 17
              ? piece.type === "p"
                ? "M13 37H37A3.5 3.5 0 0 1 37 44H13A3.5 3.5 0 0 1 13 37Z"
                : "M10 37H40A3.5 3.5 0 0 1 40 44H10A3.5 3.5 0 0 1 10 37Z"
              : set === 11 || set === 14 || set === 16
                ? "M10 39H40V44H10Z"
                : base
          }
        />
        {dark && set !== 11 && set !== 14 && (
          <Path d="M14 39H36" stroke={ink} strokeWidth={1.4} />
        )}
      </G>
    );
  }
  if (set >= 3) {
    const layers = styles[set - 3][piece.type];
    const ink = dark ? "#eef3ff" : stroke;
    return (
      <G strokeLinejoin="round" strokeLinecap="round" fillRule="evenodd">
        {layers.map(({ d, w, fill: kind }, i) => {
          const body = kind === "color" || kind === "shade";
          const hair = kind === "hair";
          const line = hair
            ? dark
              ? fill
              : "#af8461"
            : set === 6
              ? stroke
              : ink;
          return (
            <Path
              key={i}
              d={d}
              fill={
                body
                  ? fill
                  : kind === "ink"
                    ? line
                    : kind === "light"
                      ? "#ffffff"
                      : "none"
              }
              fillRule="evenodd"
              stroke={w ? line : "none"}
              strokeWidth={w}
              opacity={kind === "shade" ? 0.6 : 1}
            />
          );
        })}
      </G>
    );
  }
  return (
    <G
      stroke={stroke}
      fill={fill}
      strokeWidth={set === 1 ? 2.5 : 2.1}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Path d={sets[set][piece.type]} />
      <Path
        d={accents[piece.type]}
        fill="none"
        stroke={piece.color === "w" ? stroke : "#e2e8de"}
        strokeWidth={1.8}
      />
      <Path
        d={
          set === 1
            ? "M10 39H40V44H10Z"
            : set === 2
              ? "M12 38H38Q43 38 42 44H8Q7 38 12 38Z"
              : "M13 39H37L40 44H10Z"
        }
      />
    </G>
  );
};
export const Figure = React.memo(
  ({
    type,
    color,
    size,
    styleId,
  }: Piece & { size: number; styleId?: number }) => {
    const theme = useContext(Appearance);
    return (
      <Svg width={size} height={size} viewBox="0 0 50 50">
        {paths({ type, color }, styleId ?? theme.set, theme)}
      </Svg>
    );
  },
);
const checks = Array.from({ length: 64 }, (_, i) =>
  (i + Math.floor(i / 8)) % 2
    ? "M" + (i % 8) * 50 + " " + Math.floor(i / 8) * 50 + "h50v50h-50Z"
    : "",
).join("");
// All miniature contours use absolute SVG coordinates on a 50-unit grid.
// Combine them by side to avoid mounting a group per piece on every card.
function translate(path: string, x: number, y: number) {
  return path.replace(
    /([MLHVQCA])([0-9 ]+)/g,
    (_, op: string, values: string) => {
      const v = values.trim().split(/ +/).map(Number);
      for (let i = op === "A" ? 5 : 0; i < v.length; i++) {
        v[i] +=
          op === "V" || (op === "A" && i === 6) || (op !== "A" && i % 2 === 1)
            ? y
            : x;
      }
      return op + v.join(" ");
    },
  );
}
const miniatures = new Map<string, Record<Side, string>>();
function miniature(fen: string, side: Side, set: number) {
  const kind = set < 3 ? set : 0;
  const key = fen.split(" ")[0] + side + kind;
  const cached = miniatures.get(key);
  if (cached) return cached;
  const paths = { w: "", b: "" };
  let n = 0;
  for (const c of fen.split(" ")[0]) {
    if (c === "/") continue;
    if (Number(c)) {
      n += Number(c);
      continue;
    }
    const square = side === "w" ? n : 63 - n;
    const piece = c.toLowerCase() as Piece["type"];
    paths[c === piece ? "b" : "w"] += translate(
      sets[kind][piece] + "M13 40H37V44H13Z",
      (square % 8) * 50,
      Math.floor(square / 8) * 50,
    );
    n++;
  }
  if (miniatures.size >= 160) miniatures.clear();
  miniatures.set(key, paths);
  return paths;
}
export const Tile = React.memo(
  ({ size, side, fen }: { size: number; side: Side; fen?: string }) => {
    const theme = useContext(Appearance);
    const { board, set } = theme;
    return (
      <Svg width={size} height={size} viewBox="0 0 400 400">
        <Path fill={boards[board].light} d="M0 0H400V400H0Z" />
        <Path d={checks} fill={boards[board].dark} />
        {fen &&
          size <= 72 &&
          (["w", "b"] as const).map((color) => (
            <Path
              key={color}
              d={miniature(fen, side, set)[color]}
              fill={pigment(theme, color)}
              stroke={color === "w" ? "#14191b" : "#eef3ff"}
              strokeWidth={2}
              strokeLinejoin="round"
            />
          ))}
        {fen &&
          size > 72 &&
          new Chess(fen)
            .board()
            .flat()
            .map((p) => {
              if (!p) return null;
              const i = indexOf(p.square, side);
              return (
                <G key={i} x={(i % 8) * 50} y={Math.floor(i / 8) * 50}>
                  {paths(p, set, theme)}
                </G>
              );
            })}
      </Svg>
    );
  },
);
export function Icon({
  name,
  color = "#ebeee8",
  filled = false,
  size = 22,
}: {
  filled?: boolean;
  name: keyof typeof icons;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={icons[name]}
        strokeWidth={2}
        fill={filled ? color : "none"}
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
const icons = {
  star: "M12 2.5L15 8.6L22 9.6L17 14.5L18.2 21.3L12 18.1L5.8 21.3L7 14.5L2 9.6L9 8.6Z",
  notation: "M4 5H20M4 12H20M4 19H20M8 3V7M16 10V14M10 17V21",
  search: "M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15L21 21",
  update: "M12 3V16M7 11L12 16L17 11M4 16V20H20V16",
  close: "M6 6L18 18M6 18L18 6",
  backup: "M4 13V20H20V13M12 3V15M7 10L12 15L17 10",
  shuffle:
    "M3 6H6C10 6 14 18 18 18H21M3 18H6Q8 18 10 15M14 9Q16 6 18 6H21M18 3L21 6L18 9M18 15L21 18L18 21",
  double: "M1 12l5 5L17 6 M10 15l2 2L23 6",
  stats: "M3 20V12H7V20ZM10 20V4H14V20ZM17 20V9H21V20Z",
  knight: "M5 21Q6 16 11 13L12 10L6 13L3 10L9 4V2L14 5Q21 7 19 21ZM9 8h.1",
  colors:
    "M12 3A9 9 0 1 0 12 21C17 21 9 14 17 14C24 14 21 3 12 3ZM7 11h.2M11 7h.2M16 9h.2",
  board: "M3 3H21V21H3ZM3 9H21M3 15H21M9 3V21M15 3V21",
  sound: "M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19",
  vibrate: "M8 4h8v16H8ZM4 8V16M20 8V16M1 10v4M23 10v4",
  bell: "M4 17H20L18 14V10A6 6 0 0 0 6 10V14ZM10 20Q12 23 14 20M12 2V4",
  sort: "M4 5H20M4 12H14M4 19H9M19 10V20L16 17M19 20L22 17",
  settings:
    "M3 6H8M12 6H21M3 18H13M17 18H21M3 12H15M19 12H21M8 6A2 2 0 1 0 12 6A2 2 0 1 0 8 6M15 12A2 2 0 1 0 19 12A2 2 0 1 0 15 12M13 18A2 2 0 1 0 17 18A2 2 0 1 0 13 18",
  back: "M19 12H5M12 5L5 12L12 19",
  next: "M9 6L15 12L9 18",
  reset: "M4 5V11H10M4 11A8 8 0 1 1 6 18",
  hint: "M9 17Q9 15 7 13A7 7 0 1 1 17 13Q15 15 15 17ZM10 21H14",
  check: "M4 12L10 18L20 6",
  book: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  target:
    "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
};
