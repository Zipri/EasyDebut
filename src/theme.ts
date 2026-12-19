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
  strength: 1,
};
export type Theme = typeof defaults;
export function readTheme(value?: Partial<Theme>): Theme {
  const index = (n: unknown, length: number) =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n < length
      ? n
      : 0;
  return {
    w: index(value?.w, palette.w.length),
    b: index(value?.b, palette.b.length),
    cells: value?.cells !== false,
    vibration: value?.vibration !== false,
    strength: [0, 1, 2].includes(value?.strength ?? -1) ? value!.strength! : 1,
    board: index(value?.board, boards.length),
    set: index(value?.set, pieces.length),
  };
}
export const Appearance = React.createContext(defaults);
