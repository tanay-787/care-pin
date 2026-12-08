"use client"

import { useState } from "react"
import Image from "next/image"
import { Button, Modal, Space, Typography } from "antd"
import { PlayCircleOutlined } from "@ant-design/icons"
import { useRouter } from "next/navigation"
import HeroImage from "../../../public/hero-img.png"
import styles from "@/components/landing/LandingPage.module.css"

const { Paragraph, Text, Title } = Typography

interface HeroSectionProps {
  user: any | undefined
}

export default function HeroSection({ user }: HeroSectionProps) {
  const router = useRouter()
  const [isDemoOpen, setIsDemoOpen] = useState(false)

  return (
    <>
      <section className={styles.heroSection}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            {/*<Text className={styles.eyebrow}>SIMPLE CHECK-INS. BETTER CARE.</Text>*/}
            <Title level={1} className={styles.heroTitle}>
              Care checkins,
              <br />
              <span>managed.</span>
            </Title>
            <Paragraph className={styles.heroDescription}>
              Simple location tracking that just works, so you can focus on
              what matters most - providing great care.
            </Paragraph>
            <Space size="middle" wrap className={styles.heroActions}>
              <Button
                type="primary"
                size="large"
                onClick={() => router.push("/dashboard")}
              >
                {user ? "To Dashboard" : "Get Started"}
              </Button>
              <Button
                size="large"
                icon={<PlayCircleOutlined />}
                onClick={() => setIsDemoOpen(true)}
              >
                Try Demo
              </Button>
            </Space>
          </div>

          <div className={styles.heroVisual}>
            <div className={styles.heroImageFrame}>
              <Image
                src={HeroImage}
                alt="CarePin care worker check-in experience"
                preload
                sizes="(max-width: 760px) 100vw, 52vw"
                className={styles.heroImage}
              />
            </div>
            <div className={styles.heroCaption}>
              <span className={styles.captionDot} />
              Check-ins made clear for everyone
            </div>
          </div>
        </div>
      </section>

      <Modal
        title="Demo credentials"
        open={isDemoOpen}
        onCancel={() => setIsDemoOpen(false)}
        footer={
          <Button type="primary" onClick={() => setIsDemoOpen(false)}>
            Close
          </Button>
        }
      >
        <Paragraph>
          Use these demo credentials to sign in and explore both dashboards.
          Click a value to copy it to your clipboard.
        </Paragraph>
        <div className={styles.credentials}>
          <div className={styles.credentialCard}>
            <Title level={5}>Manager</Title>
            <div>
              <Text strong>Email: </Text>
              <Text copyable={{ text: "manager1@test.com" }}>
                manager1@test.com
              </Text>
            </div>
            <div>
              <Text strong>Password: </Text>
              <Text copyable={{ text: "manager@1" }}>manager@1</Text>
            </div>
          </div>
          <div className={styles.credentialCard}>
            <Title level={5}>Care worker</Title>
            <div>
              <Text strong>Email: </Text>
              <Text copyable={{ text: "worker1@test.com" }}>
                worker1@test.com
              </Text>
            </div>
            <div>
              <Text strong>Password: </Text>
              <Text copyable={{ text: "worker@1" }}>worker@1</Text>
            </div>
          </div>
        </div>
      </Modal>
    </>
  )
}
