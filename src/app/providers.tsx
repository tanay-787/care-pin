"use client"

import type { ReactNode } from "react"
import { useSyncExternalStore } from "react"
import { Auth0Provider } from "@auth0/nextjs-auth0"
import { App, ConfigProvider, theme } from "antd"
import { ApolloWrapper } from "@/lib/apollo-wrapper"
import { antdTheme } from "@/theme"

const colorSchemeQuery = "(prefers-color-scheme: dark)"

function subscribeToColorScheme(onChange: () => void) {
  const mediaQuery = window.matchMedia(colorSchemeQuery)
  mediaQuery.addEventListener("change", onChange)
  return () => mediaQuery.removeEventListener("change", onChange)
}

function getColorScheme() {
  return window.matchMedia(colorSchemeQuery).matches ? "dark" : "light"
}

function getServerColorScheme() {
  return "light"
}

export function Providers({ children }: { children: ReactNode }) {
  const colorScheme = useSyncExternalStore(
    subscribeToColorScheme,
    getColorScheme,
    getServerColorScheme,
  )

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
            {children}
          </App>
        </ConfigProvider>
      </ApolloWrapper>
    </Auth0Provider>
  )
}
