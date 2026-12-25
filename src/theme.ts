import React from "react";
export const boards = [
  { title: "Шалфей", light: "#d9e0ca", dark: "#759482" },
  { title: "Орех", light: "#ebd4b0", dark: "#ae7956" },
  { title: "Океан", light: "#d0deea", dark: "#6488a6" },
  { title: "Графит", light: "#bbc0c6", dark: "#686e79" },
  { title: "Слива", light: "#e4d7e3", dark: "#947899" },
  { title: "Песок", light: "#f4e3bf", dark: "#c09c63" },
];
export const pieces = [
  "Классика",
  "Геометрия",
  "Ретро",
  "Космос",
  "Фэнтези",
  "Кельты",
  "Карамель",
  "Глазастики",
  "Чудики",
  "Черепа",
  "Турнир",
  "Блиц",
  "Фарфор",
  "Клуб",
  "Спринт",
  "Лига",
  "Дебют",
  "Вена",
];
export const palette = {
  w: [
    ["Слоновая кость", "#fffcf1"],
    ["Мёд", "#ffcf61"],
    ["Персик", "#ffad86"],
    ["Сакура", "#ffb5d3"],
    ["Лаванда", "#d4c2ff"],
    ["Лёд", "#9fddff"],
    ["Мята", "#82f4d0"],
    ["Лайм", "#d1f488"],
  ],
  b: [
    ["Уголь", "#20262b"],
    ["Кофе", "#603724"],
    ["Гранат", "#982337"],
    ["Вишня", "#891453"],
    ["Аметист", "#602f96"],
    ["Кобальт", "#164397"],
    ["Бирюза", "#00575d"],
    ["Изумруд", "#18522b"],
  ],
};
export function pigment(theme: Theme, side: "b" | "w", set = theme.set) {
  const id = theme[side];
  return set === 2 && id === 0
    ? side === "b"
      ? "#412922"
      : "#ffeac5"
    : palette[side][id][1];
}

export const defaults = {
  board: 0,
  set: 0,
  w: 0,
  b: 0,
  vibration: true,
  cells: true,
  pick: 40,
  cell: 20,
  correct: 60,
  miss: 70,
  sound: true,
  volume: 55,
  errorSound: true,
  coordinates: true,
  captures: 2,
  speed: 100,
  remind: false,
  autoUpdateCheck: true,
  minute: 1140,
  openingsOrder: 0,
  variantsOrder: 0,
  randomSide: 0,
  randomLevel: 0,
  randomAll: false,
};
export type Theme = typeof defaults;
export function readTheme(
  value?: Partial<Theme> & { strength?: number },
): Theme {
  const index = (n: unknown, length: number) =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n < length
      ? n
      : 0;
  const number = (n: unknown, fallback: number, min = 0, max = 100) =>
    typeof n === "number" && Number.isInteger(n) && n >= min && n <= max
      ? n
      : fallback;
  const previous = number(value?.strength, 1, 0, 2);
  const old = (base: number) =>
    Math.min(100, Math.round(base * [0.55, 1, 1.5][previous]));
  return {
    randomSide: index(value?.randomSide, 4),
    randomLevel: index(value?.randomLevel, 4),
    randomAll: value?.randomAll === true,
    openingsOrder: index(value?.openingsOrder, 3),
    variantsOrder: index(value?.variantsOrder, 3),
    pick: number(value?.pick, old(40)),
    cell: number(value?.cell, old(20)),
    correct: number(value?.correct, old(60)),
    miss: number(value?.miss, old(70)),
    sound: value?.sound !== false,
    volume: number(value?.volume, 55),
    errorSound: value?.errorSound !== false,
    coordinates: value?.coordinates !== false,
    captures: number(value?.captures, defaults.captures, 0, 2),
    speed: number(value?.speed, 100, 50, 200),
    remind: value?.remind === true,
    autoUpdateCheck: value?.autoUpdateCheck !== false,
    minute: number(value?.minute, 1140, 0, 1439),
    w: index(value?.w, palette.w.length),
    b: index(value?.b, palette.b.length),
    cells: value?.cells !== false,
    vibration: value?.vibration !== false,
    board: index(value?.board, boards.length),
    set: index(value?.set, pieces.length),
  };
}
export const Appearance = React.createContext(defaults);
