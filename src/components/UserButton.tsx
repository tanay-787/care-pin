"use client"

import {
  Avatar,
  Button,
  Dropdown,
  message,
  Space,
  Switch,
  Typography,
} from "antd"
import type { MenuProps } from "antd"
import {
  DesktopOutlined,
  LogoutOutlined,
  MoonOutlined,
  SunOutlined,
  UserOutlined,
} from "@ant-design/icons"
import { useUser } from "@auth0/nextjs-auth0"
import { useMutation, useQuery } from "@apollo/client"
import Link from "next/link"
import { useThemePreference } from "@/app/providers"
import { GET_CURRENT_USER, UPDATE_AUTO_GEO } from "@/lib/graphql-queries"

const { Text } = Typography

interface UserButtonProps {
  size?: "small" | "large" | "default"
}

const UserButton = ({ size = "default" }: UserButtonProps) => {
  const { user, error, isLoading: auth0Loading } = useUser()
  const { data: dbUserData, loading: dbLoading } = useQuery(GET_CURRENT_USER, {
    skip: !user,
  })
  const [messageApi, contextHolder] = message.useMessage()
  const [updateAutoGeo] = useMutation(UPDATE_AUTO_GEO, {
    update(cache, { data }) {
      const updatedUser = data?.updateAutoGeo
      if (!updatedUser) return

      cache.writeQuery({
        query: GET_CURRENT_USER,
        data: { getCurrentUser: updatedUser },
      })
    },
  })
  const { colorScheme, preference, setPreference } = useThemePreference()

  const appearanceItems: MenuProps["items"] = [
    {
      key: "theme-switch",
      label: (
        <div
          onClick={(event) => event.stopPropagation()}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
            minWidth: 190,
          }}
        >
          <div>
            <Text>Dark mode</Text>
            <Text type="secondary" style={{ display: "block", fontSize: 12 }}>
              {preference === "system"
                ? `Using system (${colorScheme})`
                : "Manual preference"}
            </Text>
          </div>
          <Switch
            size="small"
            checked={colorScheme === "dark"}
            aria-label="Toggle dark mode"
            onChange={(checked) => setPreference(checked ? "dark" : "light")}
          />
        </div>
      ),
    },
    {
      key: "system-theme",
      icon: <DesktopOutlined />,
      label: "Use system theme",
      disabled: preference === "system",
    },
  ]

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "system-theme") {
      setPreference("system")
    }
  }

  const appearanceControl = (
    <Dropdown
      menu={{ items: appearanceItems, onClick: handleMenuClick }}
      placement="bottomRight"
      trigger={["click"]}
    >
      <Button
        type="text"
        aria-label="Appearance settings"
        title="Appearance settings"
        icon={colorScheme === "dark" ? <MoonOutlined /> : <SunOutlined />}
      />
    </Dropdown>
  )

  if (auth0Loading || dbLoading) {
    return (
      <Space size="small">
        {appearanceControl}
        <Button type="text" loading shape="circle" icon={<UserOutlined />} />
      </Space>
    )
  }

  if (error || !user) {
    return (
      <Space size="small">
        {appearanceControl}
        <Button type="primary" href="/auth/login">
          Sign In
        </Button>
      </Space>
    )
  }

  const dbUser = dbUserData?.getCurrentUser
  const isCareWorker = dbUser?.role === "CARE_WORKER"
  const autoEnabled = dbUser?.autoGeoAlerts ?? false

  const toggleAutoGeo = (enabled: boolean) => {
    void updateAutoGeo({ variables: { enabled } })
      .then(() => {
        messageApi.success(`Location alerts ${enabled ? "enabled" : "disabled"}`)
      })
      .catch((updateError: unknown) => {
        console.error("Failed to update automatic location alerts:", updateError)
        messageApi.error("Failed to update alert settings")
      })
  }

  const initials = user.name
    ? user.name
        .split(" ")
        .map((name) => name[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : user.email
      ? user.email[0].toUpperCase()
      : "?"

  const menuItems: MenuProps["items"] = [
    {
      key: "user-info",
      disabled: true,
      label: (
        <Space>
          <Avatar size="large" icon={<UserOutlined />} src={user.picture}>
            {initials}
          </Avatar>
          <div>
            <Text strong>{user.userName || user.email}</Text>
            {user.email && (
              <Text type="secondary" style={{ display: "block" }}>
                {user.email}
              </Text>
            )}
          </div>
        </Space>
      ),
    },
    {
      type: "divider",
    },
    ...appearanceItems,
    {
      type: "divider",
    },
    ...(isCareWorker
      ? [
          {
            key: "auto-geo",
            label: (
              <div
                onClick={(event) => event.stopPropagation()}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  minWidth: 160,
                }}
              >
                <Text>Auto Alerts</Text>
                <Switch
                  size="small"
                  checked={autoEnabled}
                  onChange={toggleAutoGeo}
                />
              </div>
            ),
          },
          { type: "divider" as const },
        ]
      : []),
    {
      key: "logout",
      icon: <LogoutOutlined />,
      danger: true,
      label: <Link href="/auth/logout">Logout</Link>,
    },
  ]

  return (
    <>
      {contextHolder}
      <Dropdown
        menu={{ items: menuItems, onClick: handleMenuClick }}
        placement="bottomRight"
        arrow
      >
        <Button
          type="text"
          size="large"
          shape="circle"
          aria-label="User menu"
          icon={
            user.picture ? (
              <Avatar size={size} src={user.picture} />
            ) : (
              <Avatar size={size} icon={<UserOutlined />}>
                {initials}
              </Avatar>
            )
          }
        />
      </Dropdown>
    </>
  )
}

export default UserButton
