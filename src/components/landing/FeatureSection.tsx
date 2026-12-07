"use client"

import type { StaticImageData } from "next/image"
import Image from "next/image"
import { Card, Col, Row, Typography } from "antd"
import { CheckCircleOutlined } from "@ant-design/icons"
import FeatureOne from "../../../public/feature-one.png"
import FeatureTwo from "../../../public/feature-two.png"
import FeatureThree from "../../../public/feature-three.png"
import styles from "@/components/landing/LandingPage.module.css"

const { Paragraph, Text, Title } = Typography

export type Feature = {
  id: string
  title: string
  description: string
  bullets?: string[]
  image: StaticImageData
  alt?: string
}

export default function FeatureSection({
  features = defaultFeatures,
  heading = "Everything your team needs to stay in sync",
  subheading = "Simple, transparent tools built around the realities of care work.",
}: {
  features?: Feature[]
  heading?: string
  subheading?: string
}) {
  return (
    <section id="features" className={styles.featuresSection}>
      <div className={styles.sectionInner}>
        <div className={styles.sectionHeading}>
          <Text className={styles.eyebrow}>CARE, WITHOUT THE GUESSWORK</Text>
          <Title level={2}>{heading}</Title>
          <Paragraph>{subheading}</Paragraph>
        </div>
        <Row gutter={[20, 20]} align="stretch">
          {features.map((feature, index) => (
            <Col key={feature.id} xs={24} md={12} lg={8}>
              <Card className={styles.featureCard} variant="borderless">
                <div className={styles.featureImage}>
                  <Image
                    src={feature.image}
                    alt={feature.alt ?? feature.title}
                    fill
                    sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw"
                  />
                </div>
                <Text className={styles.featureNumber}>
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <Title level={4} className={styles.featureTitle}>
                  {feature.title}
                </Title>
                <Paragraph className={styles.featureDescription}>
                  {feature.description}
                </Paragraph>
                {feature.bullets && (
                  <ul className={styles.featureBullets}>
                    {feature.bullets.map((bullet) => (
                      <li key={bullet}>
                        <CheckCircleOutlined aria-hidden="true" />
                        <Text>{bullet}</Text>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    </section>
  )
}

const defaultFeatures: Feature[] = [
  {
    id: "f-1",
    title: "Know when care begins",
    description:
      "Care workers tap to check in on arrival. See who is where, when they arrived, and if they are running late.",
    bullets: [
      "One-tap check-in",
      "Instant notifications",
      "Real-time location updates",
    ],
    image: FeatureOne,
    alt: "Care worker location check-in",
  },
  {
    id: "f-2",
    title: "Reports when you need them",
    description:
      "Get a clear view of who worked where and for how long, ready for payroll, compliance, or daily operations.",
    bullets: [
      "One-click reports",
      "Simple daily summaries",
      "Easy payroll export",
    ],
    image: FeatureTwo,
    alt: "CarePin analytics dashboard",
  },
  {
    id: "f-3",
    title: "Fits into the workday",
    description:
      "Care workers use the phones they already have. No special equipment or complicated setup required.",
    bullets: [
      "Works on iPhone and Android",
      "Set up in minutes",
      "Simple, clean interface",
    ],
    image: FeatureThree,
    alt: "CarePin mobile experience",
  },
]
