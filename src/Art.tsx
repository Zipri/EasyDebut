import React from "react";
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
export const paths = (piece: Piece) => {
  const fill = piece.color === "w" ? "#fffcf1" : "#20262b",
    stroke = "#14191b";
  return (
    <G
      stroke={stroke}
      fill={fill}
      strokeWidth={2.1}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Path d={shapes[piece.type]} />
      <Path
        d={accents[piece.type]}
        fill="none"
        stroke={piece.color === "w" ? stroke : "#e2e8de"}
        strokeWidth={1.8}
      />
      <Path d="M13 39H37L40 44H10Z" />
    </G>
  );
};
export const Figure = React.memo(
  ({ type, color, size }: Piece & { size: number }) => (
    <Svg width={size} height={size} viewBox="0 0 50 50">
      {paths({ type, color })}
    </Svg>
  ),
);
const checks = Array.from({ length: 64 }, (_, i) =>
  (i + Math.floor(i / 8)) % 2
    ? "M" + (i % 8) * 50 + " " + Math.floor(i / 8) * 50 + "h50v50h-50Z"
    : "",
).join("");
export const Tile = React.memo(
  ({ size, side, fen }: { size: number; side: Side; fen?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 400 400">
      <Path fill="#d9e0ca" d="M0 0H400V400H0Z" />
      <Path d={checks} fill="#759482" />
      {fen &&
        new Chess(fen)
          .board()
          .flat()
          .map((p) => {
            if (!p) return null;
            const i = indexOf(p.square, side);
            return (
              <G key={i} x={(i % 8) * 50} y={Math.floor(i / 8) * 50}>
                {paths(p)}
              </G>
            );
          })}
    </Svg>
  ),
);
export function Icon({
  name,
  color = "#ebeee8",
  size = 22,
}: {
  name: keyof typeof icons;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={icons[name]}
        strokeWidth={2}
        fill="none"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
const icons = {
  back: "M19 12H5M12 5L5 12L12 19",
  next: "M9 6L15 12L9 18",
  reset: "M4 5V11H10M4 11A8 8 0 1 1 6 18",
  hint: "M9 17Q9 15 7 13A7 7 0 1 1 17 13Q15 15 15 17ZM10 21H14",
  check: "M4 12L10 18L20 6",
  book: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  target:
    "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
};
