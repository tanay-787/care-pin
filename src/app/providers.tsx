"use client"

import type { ReactNode } from "react"
import { Auth0Provider } from "@auth0/nextjs-auth0"
import { App, ConfigProvider } from "antd"
import { ApolloWrapper } from "@/lib/apollo-wrapper"
import { antdTheme } from "@/theme"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Auth0Provider>
      <ApolloWrapper>
        <ConfigProvider theme={antdTheme}>
          <App>{children}</App>
        </ConfigProvider>
      </ApolloWrapper>
    </Auth0Provider>
  )
}
