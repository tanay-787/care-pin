"use client"

import Image from "next/image"
import { NavBar } from "antd-mobile"
import UserButton from "@/components/UserButton"
import Logo from "../../../public/logo.png"

export default function WorkerNavBar() {
  return (
    <NavBar
      backIcon={false}
      right={<UserButton />}
      left={
        <div
          style={{
            display: "flex",
            alignItems: "start",
            gap: 8,
            color: "var(--adm-color-text)",
            fontWeight: 700,
          }}
        >
          <Image src={Logo} alt="" width={28} height={28} priority />
          CarePin
        </div>
      }
      style={{
        borderBottom: "1px solid var(--adm-color-border)",
        background: "var(--adm-color-background)",
      }}
    >
    </NavBar>
  )
}
