"use client"

import type { ReactNode } from "react"
import Image from "next/image"
import { Button, Space, Typography, theme } from "antd"
import Logo from "../../../public/logo.png"
import UserButton from "../UserButton"

const { Text, Title } = Typography

interface DashboardNavBarProps {
  backIcon?: ReactNode
  onBack?: () => void
}

const DashboardNavBar = ({ backIcon, onBack }: DashboardNavBarProps) => {
  const { token } = theme.useToken()

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 10,
        width: "100%",
        borderBottom: `1px solid ${token.colorBorderSecondary}`,
        background: token.colorBgContainer,
      }}
    >
      <div
        style={{
          display: "flex",
          minHeight: 64,
          alignItems: "center",
          gap: 12,
          padding: "8px 16px",
        }}
      >
        {backIcon && (
          <Button
            type="text"
            icon={backIcon}
            onClick={onBack}
            aria-label="Open navigation"
          />
        )}
        <Image src={Logo} alt="" width={32} height={32} priority />
        <Space direction="vertical" size={0}>
          <Title level={5} style={{ margin: 0, lineHeight: 1.2 }}>
            CarePin
          </Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Dashboard
          </Text>
        </Space>
        <div style={{ marginLeft: "auto" }}>
          <UserButton />
        </div>
      </div>
    </header>
  )
}

export default DashboardNavBar
