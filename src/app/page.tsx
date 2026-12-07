"use client"

import Image from "next/image"
import Link from "next/link"
import {
  Button,
  Divider,
  Form,
  Input,
  Layout,
  Space,
  Typography,
  message,
} from "antd"
import {
  GlobalOutlined,
  LinkedinOutlined,
  MailOutlined,
  PhoneOutlined,
  TwitterOutlined,
} from "@ant-design/icons"
import { useUser } from "@auth0/nextjs-auth0"
import Logo from "../../public/logo.png"
import FeatureSection from "@/components/landing/FeatureSection"
import HeroSection from "@/components/landing/HeroSection"
import UserButton from "@/components/UserButton"
import styles from "@/components/landing/LandingPage.module.css"

const { Content, Footer } = Layout
const { Paragraph, Text, Title } = Typography

export default function LandingPage() {
  const { user } = useUser()
  const [form] = Form.useForm()
  const [messageApi, contextHolder] = message.useMessage()

  const handleSubmit = () => {
    messageApi.success("Thank you for your interest! We'll be in touch soon.")
    form.resetFields()
  }

  return (
    <Layout className={styles.page}>
      {contextHolder}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href="/" aria-label="CarePin home">
            <Image src={Logo} alt="" width={36} height={36} priority />
            <Title level={4} className={styles.brandName}>CarePin</Title>
          </Link>
          <nav className={styles.nav} aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#request-demo">Request a demo</a>
          </nav>
          <UserButton />
        </div>
      </header>

      <Content className={styles.content}>
        <HeroSection user={user} />
        <FeatureSection />

        <section id="request-demo" className={styles.demoSection}>
          <div className={styles.demoInner}>
            <div className={styles.demoCopy}>
              <Text className={styles.eyebrow}>MADE FOR CARE TEAMS</Text>
              <Title level={2}>Ready to make care tracking simple?</Title>
              <Paragraph>
                For healthcare organizations that prefer something simple.
                Tell us where to reach you and we’ll be in touch.
              </Paragraph>
            </div>
            <Form
              form={form}
              className={styles.demoForm}
              layout="vertical"
              onFinish={handleSubmit}
            >
              <Form.Item
                label="Work email"
                name="email"
                rules={[
                  { required: true, message: "Please enter your email" },
                  { type: "email", message: "Please enter a valid email" },
                ]}
              >
                <Input
                  size="large"
                  placeholder="you@organization.com"
                  prefix={<MailOutlined />}
                />
              </Form.Item>
              <Button
                className={styles.demoSubmit}
                type="primary"
                htmlType="submit"
                size="large"
              >
                Request Demo
              </Button>
            </Form>
          </div>
        </section>
      </Content>

      <Footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerMain}>
            <div className={styles.footerBrand}>
              <Link className={styles.brand} href="/" aria-label="CarePin home">
                <Image src={Logo} alt="" width={32} height={32} />
                <Title level={4} className={styles.brandName}>CarePin</Title>
              </Link>
              <Paragraph>
                Smart care worker management for modern healthcare
                organizations.
              </Paragraph>
              <Space size="middle" className={styles.socialLinks}>
                <span aria-hidden="true"><TwitterOutlined /></span>
                <span aria-hidden="true"><LinkedinOutlined /></span>
                <span aria-hidden="true"><GlobalOutlined /></span>
              </Space>
            </div>

            <div className={styles.footerColumn}>
              <Text strong>Product</Text>
              <a href="#features">Features</a>
              <a href="#request-demo">Request a demo</a>
            </div>

            <div className={styles.footerColumn}>
              <Text strong>Contact</Text>
              <a href="mailto:hello@CarePin.com">
                <MailOutlined /> hello@CarePin.com
              </a>
              <span><PhoneOutlined /> 1-800-SHIFT-01</span>
            </div>
          </div>

          <Divider />
          <div className={styles.footerBottom}>
            <Text type="secondary">© 2025 CarePin. All rights reserved.</Text>
            <div className={styles.legalLinks}>
              <span>Privacy Policy</span>
              <span>Terms of Service</span>
            </div>
          </div>
        </div>
      </Footer>
    </Layout>
  )
}
