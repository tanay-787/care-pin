"use client"

import type { ReactNode } from "react"
import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react"
import { Auth0Provider } from "@auth0/nextjs-auth0"
import { App, ConfigProvider, theme } from "antd"
import { ApolloWrapper } from "@/lib/apollo-wrapper"
import { antdTheme } from "@/theme"

const colorSchemeQuery = "(prefers-color-scheme: dark)"
const themePreferenceStorageKey = "carepin-theme-preference"
const themePreferenceChangeEvent = "carepin-theme-preference-change"

export type ThemePreference = "system" | "light" | "dark"

interface ThemePreferenceContextValue {
  colorScheme: "light" | "dark"
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
}

const ThemePreferenceContext = createContext<ThemePreferenceContextValue | null>(
  null,
)

function subscribeToColorScheme(onChange: () => void) {
  const mediaQuery = window.matchMedia(colorSchemeQuery)
  mediaQuery.addEventListener("change", onChange)
  return () => mediaQuery.removeEventListener("change", onChange)
}

function getColorScheme(): "light" | "dark" {
  return window.matchMedia(colorSchemeQuery).matches ? "dark" : "light"
}

function getServerColorScheme(): "light" | "dark" {
  return "light"
}

function subscribeToThemePreference(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(themePreferenceChangeEvent, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(themePreferenceChangeEvent, onChange)
  }
}

function getThemePreference(): ThemePreference {
  const preference = window.localStorage.getItem(themePreferenceStorageKey)
  return preference === "light" || preference === "dark"
    ? preference
    : "system"
}

function getServerThemePreference(): ThemePreference {
  return "system"
}

function saveThemePreference(preference: ThemePreference) {
  if (preference === "system") {
    window.localStorage.removeItem(themePreferenceStorageKey)
  } else {
    window.localStorage.setItem(themePreferenceStorageKey, preference)
  }
  window.dispatchEvent(new Event(themePreferenceChangeEvent))
}

export function useThemePreference() {
  const context = useContext(ThemePreferenceContext)
  if (!context) {
    throw new Error("useThemePreference must be used within Providers")
  }
  return context
}

export function Providers({ children }: { children: ReactNode }) {
  const systemColorScheme = useSyncExternalStore(
    subscribeToColorScheme,
    getColorScheme,
    getServerColorScheme,
  )
  const preference = useSyncExternalStore(
    subscribeToThemePreference,
    getThemePreference,
    getServerThemePreference,
  )
  const colorScheme =
    preference === "system" ? systemColorScheme : preference

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-prefers-color-scheme",
      colorScheme,
    )
  }, [colorScheme])

  return (
    <Auth0Provider>
      <ApolloWrapper>
        <ConfigProvider
          theme={{
            ...antdTheme,
            algorithm:
              colorScheme === "dark"
                ? theme.darkAlgorithm
                : theme.defaultAlgorithm,
          }}
        >
          <App
            className={colorScheme === "dark" ? "dark" : undefined}
            style={{ colorScheme, minHeight: "100vh" }}
          >
            <ThemePreferenceContext.Provider
              value={{
                colorScheme,
                preference,
                setPreference: saveThemePreference,
              }}
            >
              {children}
            </ThemePreferenceContext.Provider>
          </App>
        </ConfigProvider>
      </ApolloWrapper>
    </Auth0Provider>
  )
}
