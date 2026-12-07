import type React from "react"
import type { Metadata } from "next"
import { AntdRegistry } from '@ant-design/nextjs-registry';
import "./globals.css"
import { Providers } from "./providers"

export const metadata: Metadata = {
  title: "Care Worker Shift Tracking",
  description: "Track care worker shifts with location-based check-ins",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body>
        <AntdRegistry>
          <Providers>{children}</Providers>
        </AntdRegistry>
      </body>
    </html>
  )
}
