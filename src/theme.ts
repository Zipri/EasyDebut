import React from "react";
export const boards = [
  { title: "Шалфей", light: "#d9e0ca", dark: "#759482" },
  { title: "Орех", light: "#ebd4b0", dark: "#ae7956" },
  { title: "Океан", light: "#d0deea", dark: "#6488a6" },
  { title: "Графит", light: "#bbc0c6", dark: "#686e79" },
  { title: "Слива", light: "#e4d7e3", dark: "#947899" },
  { title: "Песок", light: "#f4e3bf", dark: "#c09c63" },
];
export const pieces = ["Классика", "Геометрия", "Ретро"];
export const defaults = { board: 0, set: 0 };
export type Theme = typeof defaults;
export function readTheme(value?: Partial<Theme>): Theme {
  const index = (n: unknown, length: number) =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n < length
      ? n
      : 0;
  return {
    board: index(value?.board, boards.length),
    set: index(value?.set, pieces.length),
  };
}
export const Appearance = React.createContext(defaults);
