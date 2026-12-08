"use client"

import { useState } from "react"
import { Button, Card, DotLoading, Space, Tag } from "antd-mobile"
import { ClockCircleOutline } from "antd-mobile-icons"
import type { Shift } from "@/lib/types"
import dynamic from "next/dynamic"
import {
  useAutoGeoLocation,
  type AutoGeoLocation,
} from "@/hooks/useAutoGeoAlerts"

const ClockMap = dynamic(() => import("@/components/careworker/ClockMap"), {
  ssr: false,
})

interface ClockScreenProps {
  currentShift: Shift | null
  shiftStateReady: boolean
  shiftStateError: boolean
  onRetryShiftState: () => void
  clockLoading: boolean
  initialLocation: AutoGeoLocation | null
  locationLoading: boolean
  perimeter: {
    centerLatitude: number
    centerLongitude: number
    radiusKm: number
    isActive: boolean
  } | null
  isWithinPerimeter: (location: AutoGeoLocation) => boolean
  handleClockAction: (
    action: "in" | "out",
    location: AutoGeoLocation,
  ) => void
}

export default function ClockScreen({
  currentShift,
  shiftStateReady,
  shiftStateError,
  onRetryShiftState,
  clockLoading,
  initialLocation,
  locationLoading,
  perimeter,
  isWithinPerimeter,
  handleClockAction,
}: ClockScreenProps) {
  const watchedLocation = useAutoGeoLocation()
  const location = watchedLocation ?? initialLocation
  const [showPerimeterError, setShowPerimeterError] = useState(false)

  const handleButtonClick = () => {
    if (!shiftStateReady || !location) return
    if (perimeter?.isActive && !isWithinPerimeter(location)) {
      setShowPerimeterError(true)
      return
    }
    setShowPerimeterError(false)
    handleClockAction(currentShift ? "out" : "in", location)
  }

  const shiftStartTime = currentShift
    ? new Date(currentShift.clockInTime).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : null
  const shiftHeading = shiftStateError
    ? "Unable to load shift status"
    : !shiftStateReady
      ? "Checking your shift status…"
      : currentShift
        ? "You’re on shift"
        : "Ready to begin?"

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
        }}
      >
        {location && perimeter ? (
          <ClockMap
            userLat={location.latitude}
            userLng={location.longitude}
            perimeterLat={perimeter.centerLatitude}
            perimeterLng={perimeter.centerLongitude}
            radius={perimeter.radiusKm}
          />
        ) : (
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "100%",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--adm-color-background)",
              color: "var(--adm-color-weak)",
              gap: 12,
            }}
          >
            <DotLoading color="primary" />
            <span>Loading map…</span>
          </div>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          right: 12,
          bottom: 12,
          left: 12,
          zIndex: 10,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <Card
          style={{
            width: "100%",
            maxWidth: 440,
            border: "1px solid var(--adm-color-border)",
            borderRadius: 24,
            background: "var(--adm-color-background)",
            boxShadow: "0 8px 32px rgb(0 0 0 / 16%)",
            pointerEvents: "auto",
          }}
          bodyStyle={{ padding: 20 }}
        >
          <Space direction="vertical" style={{ width: "100%" }}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
                width: "100%",
              }}
            >
              <div>
                <div
                  style={{
                    color: "var(--adm-color-weak)",
                    fontSize: 13,
                    marginBottom: 4,
                  }}
                >
                  Your shift
                </div>
                <strong style={{ fontSize: 19 }}>
                  {shiftHeading}
                </strong>
                {shiftStartTime && (
                  <div
                    style={{
                      color: "var(--adm-color-weak)",
                      fontSize: 13,
                      marginTop: 4,
                    }}
                  >
                    Started at {shiftStartTime}
                  </div>
                )}
              </div>
              <Tag
                color={
                  currentShift
                    ? "success"
                    : shiftStateReady
                      ? "default"
                      : "warning"
                }
                fill="outline"
              >
                {currentShift
                  ? "Clocked in"
                  : shiftStateError
                    ? "Unavailable"
                    : shiftStateReady
                      ? "Not started"
                      : "Checking"}
              </Tag>
            </div>

            {shiftStateError && (
              <div
                role="alert"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  color: "var(--adm-color-danger)",
                  fontSize: 13,
                }}
              >
                <span>Refresh before recording a clock action.</span>
                <Button size="small" fill="none" onClick={onRetryShiftState}>
                  Retry
                </Button>
              </div>
            )}

            {locationLoading && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: "var(--adm-color-weak)",
                  fontSize: 13,
                }}
              >
                <DotLoading />
                Getting your location
              </div>
            )}

            {showPerimeterError && (
              <div
                role="alert"
                style={{
                  color: "var(--adm-color-danger)",
                  fontSize: 14,
                  textAlign: "center",
                }}
              >
                You are outside the work zone.
              </div>
            )}

            <Button
              block
              color={currentShift ? "danger" : "primary"}
              loading={clockLoading}
              onClick={handleButtonClick}
              disabled={locationLoading || !location || !shiftStateReady}
              style={{
                height: 58,
                borderRadius: 18,
                fontSize: 17,
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <ClockCircleOutline fontSize={22} />
                {!shiftStateReady
                  ? "Checking status"
                  : currentShift
                    ? "Clock Out"
                    : "Clock In"}
              </span>
            </Button>
          </Space>
        </Card>
      </div>
    </div>
  )
}
