import { writable } from "svelte/store";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const THEME_STORAGE_KEY = "site_theme_preference";

const defaultPreference: ThemePreference = "system";

export const themePreference = writable<ThemePreference>(defaultPreference);
export const resolvedTheme = writable<ResolvedTheme>("dark");

function resolvePreference(preference: ThemePreference): ResolvedTheme {
  if (preference === "dark" || preference === "light") {
    return preference;
  }

  if (typeof window === "undefined") {
    return "dark";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function updateDocumentTheme(theme: ResolvedTheme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export function setThemePreference(preference: ThemePreference) {
  themePreference.set(preference);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    const nextResolved = resolvePreference(preference);
    resolvedTheme.set(nextResolved);
    updateDocumentTheme(nextResolved);
  }
}

export function initializeTheme() {
  if (typeof window === "undefined") {
    return () => { };
  }

  const savedPreference = window.localStorage.getItem(THEME_STORAGE_KEY);
  const initialPreference: ThemePreference =
    savedPreference === "light" || savedPreference === "dark" || savedPreference === "system"
      ? savedPreference
      : defaultPreference;

  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  const applyFromPreference = (preference: ThemePreference) => {
    const nextResolved = resolvePreference(preference);
    resolvedTheme.set(nextResolved);
    updateDocumentTheme(nextResolved);
  };

  themePreference.set(initialPreference);
  applyFromPreference(initialPreference);

  const onSystemThemeChange = () => {
    let activePreference: ThemePreference = defaultPreference;
    const unsubscribe = themePreference.subscribe((value) => {
      activePreference = value;
    });
    unsubscribe();

    if (activePreference === "system") {
      applyFromPreference("system");
    }
  };

  mediaQuery.addEventListener("change", onSystemThemeChange);

  const unsubscribePreference = themePreference.subscribe((value) => {
    applyFromPreference(value);
  });

  return () => {
    unsubscribePreference();
    mediaQuery.removeEventListener("change", onSystemThemeChange);
  };
}
