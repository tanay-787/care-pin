"use client"

import {
  Card,
  DotLoading,
  Empty,
  List,
  Tag,
} from "antd-mobile"
import {
  CalendarOutline,
  ClockCircleOutline,
  HistogramOutline,
  UnorderedListOutline,
} from "antd-mobile-icons"
import type { Shift } from "@/lib/types"

type WorkerHistoryItem = Omit<Shift, "duration"> & {
  durationLabel: string
  totalHours: number
}

interface HistoryScreenProps {
  workerStats: {
    totalShifts: number
    totalHours: string
    avgHoursPerShift: string
    thisWeekHours: string
  }
  workerHistory: WorkerHistoryItem[]
  shiftsLoading: boolean
}

function formatTime(timestamp: string | null) {
  if (!timestamp) return "In progress"
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  })
}

export default function HistoryScreen({
  workerStats,
  workerHistory,
  shiftsLoading,
}: HistoryScreenProps) {
  const statistics = [
    {
      label: "Total shifts",
      value: workerStats.totalShifts,
      icon: <UnorderedListOutline />,
      suffix: "",
    },
    {
      label: "Total hours",
      value: workerStats.totalHours,
      icon: <ClockCircleOutline />,
      suffix: "hrs",
    },
    {
      label: "Avg. per shift",
      value: workerStats.avgHoursPerShift,
      icon: <HistogramOutline />,
      suffix: "hrs",
    },
    {
      label: "This week",
      value: workerStats.thisWeekHours,
      icon: <CalendarOutline />,
      suffix: "hrs",
    },
  ]

  return (
    <div style={{ display: "grid", gap: 16, padding: "12px 12px 20px" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 8,
        }}
      >
        {statistics.map((statistic) => (
          <Card
            key={statistic.label}
            title={
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: "var(--adm-color-weak)",
                  fontSize: 13,
                }}
              >
                <span aria-hidden="true" style={{ color: "var(--adm-color-primary)" }}>
                  {statistic.icon}
                </span>
                {statistic.label}
              </div>
            }
            bodyStyle={{ padding: "4px 12px 12px" }}
          >
            <strong style={{ fontSize: 24, lineHeight: 1.2 }}>
              {statistic.value}
            </strong>
            {statistic.suffix && (
              <span
                style={{
                  marginLeft: 5,
                  color: "var(--adm-color-weak)",
                  fontSize: 12,
                }}
              >
                {statistic.suffix}
              </span>
            )}
          </Card>
        ))}
      </div>

      <List header="Shift history">
        {shiftsLoading ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              padding: 24,
              color: "var(--adm-color-weak)",
            }}
          >
            <DotLoading color="primary" />
            Loading shifts
          </div>
        ) : workerHistory.length > 0 ? (
          workerHistory.map((shift) => (
            <List.Item
              key={shift.id}
              title={new Date(shift.clockInTime).toLocaleDateString()}
              extra={
                <Tag
                  color={shift.status === "CLOCKED_IN" ? "success" : "default"}
                  fill="outline"
                >
                  {shift.status === "CLOCKED_IN" ? "Active" : "Completed"}
                </Tag>
              }
              description={
                <div style={{ display: "grid", gap: 4 }}>
                  <span>
                    In {formatTime(shift.clockInTime)} · Out{" "}
                    {formatTime(shift.clockOutTime)}
                  </span>
                  <span>Duration {shift.durationLabel}</span>
                  {shift.clockInNotes && (
                    <span>Clock-in note: {shift.clockInNotes}</span>
                  )}
                  {shift.clockOutNotes && (
                    <span>Clock-out note: {shift.clockOutNotes}</span>
                  )}
                  {shift.legacyNotes && (
                    <span>
                      Earlier note (action unknown): {shift.legacyNotes}
                    </span>
                  )}
                </div>
              }
            />
          ))
        ) : (
          <div style={{ padding: 20 }}>
            <Empty description="Your shift history will appear here after your first check-in." />
          </div>
        )}
      </List>
    </div>
  )
}
