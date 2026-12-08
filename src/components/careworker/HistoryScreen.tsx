"use client"

import { useState } from "react"
import { useQuery } from "@apollo/client"
import {
  Button,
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
import { GET_MY_SHIFT_LOGS, GET_MY_SHIFT_SUMMARY } from "@/lib/graphql-queries"
import { formatShiftDuration } from "@/lib/shift-state"

type WorkerHistoryItem = Omit<Shift, "duration"> & {
  durationLabel: string
}

interface WorkerShiftSummary {
  totalShiftCount: number
  completedShiftCount: number
  totalCompletedDurationMinutes: number
  lastSevenDaysDurationMinutes: number
}

interface WorkerShiftLogPage {
  items: Shift[]
  totalCount: number
}

const PAGE_SIZE = 10

function formatTime(timestamp: string | null) {
  if (!timestamp) return "In progress"
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  })
}

export default function HistoryScreen() {
  const [page, setPage] = useState(1)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState(false)
  const {
    data: summaryData,
    loading: summaryLoading,
    error: summaryError,
  } = useQuery<{ getMyShiftSummary: WorkerShiftSummary }>(
    GET_MY_SHIFT_SUMMARY,
    { fetchPolicy: "network-only" },
  )
  const {
    data: historyData,
    loading: historyLoading,
    error: historyError,
    fetchMore,
  } = useQuery<
    { serverTime: string; getMyShiftLogs: WorkerShiftLogPage },
    { page: number; pageSize: number }
  >(GET_MY_SHIFT_LOGS, {
    variables: { page: 1, pageSize: PAGE_SIZE },
    fetchPolicy: "network-only",
    notifyOnNetworkStatusChange: true,
  })

  const shifts = historyData?.getMyShiftLogs.items ?? []
  const totalCount = historyData?.getMyShiftLogs.totalCount ?? 0
  const serverNow = historyData?.serverTime
    ? Date.parse(historyData.serverTime)
    : null
  const workerHistory: WorkerHistoryItem[] = shifts.map((shift) => {
    const elapsedMinutes =
      serverNow === null
        ? null
        : Math.max(
            0,
            Math.floor((serverNow - Date.parse(shift.clockInTime)) / 60_000),
          )

    return {
      ...shift,
      durationLabel:
        shift.duration !== null
          ? formatShiftDuration(shift.duration)
          : elapsedMinutes === null
            ? "In progress"
            : formatShiftDuration(elapsedMinutes),
    }
  })

  const summary = summaryData?.getMyShiftSummary
  const availableSummary =
    summary && !summaryError && !summaryLoading ? summary : null
  const workerStats = {
    totalShifts: availableSummary
      ? availableSummary.totalShiftCount
      : summaryLoading
        ? "…"
        : "—",
    totalHours: availableSummary
      ? (availableSummary.totalCompletedDurationMinutes / 60).toFixed(1)
      : summaryLoading
        ? "…"
        : "—",
    avgHoursPerShift: availableSummary
      ? (
          availableSummary.completedShiftCount > 0
            ? availableSummary.totalCompletedDurationMinutes /
              60 /
              availableSummary.completedShiftCount
            : 0
        ).toFixed(1)
      : summaryLoading
        ? "…"
        : "—",
    thisWeekHours: availableSummary
      ? (availableSummary.lastSevenDaysDurationMinutes / 60).toFixed(1)
      : summaryLoading
        ? "…"
        : "—",
  }
  const hasMore = shifts.length < totalCount

  const loadMoreShifts = async () => {
    if (!hasMore || isLoadingMore) return

    const nextPage = page + 1
    setIsLoadingMore(true)
    setLoadMoreError(false)
    try {
      const result = await fetchMore({
        variables: { page: nextPage, pageSize: PAGE_SIZE },
        updateQuery: (previous, { fetchMoreResult }) => {
          if (!fetchMoreResult) return previous

          return {
            ...previous,
            serverTime: fetchMoreResult.serverTime,
            getMyShiftLogs: {
              ...fetchMoreResult.getMyShiftLogs,
              items: [
                ...previous.getMyShiftLogs.items,
                ...fetchMoreResult.getMyShiftLogs.items,
              ],
            },
          }
        },
      })
      if (result.error) throw result.error
      setPage(nextPage)
    } catch {
      setLoadMoreError(true)
    } finally {
      setIsLoadingMore(false)
    }
  }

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
      label: "Last 7 days",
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

      {summaryError && (
        <p role="alert">Unable to load your shift summary.</p>
      )}

      <List header="Shift history">
        {historyLoading ? (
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
        ) : historyError ? (
          <div role="alert" style={{ padding: 20 }}>
            Unable to load your shift history.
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
      {loadMoreError && (
        <p role="alert">Unable to load more shifts. Please try again.</p>
      )}
      {workerHistory.length > 0 && hasMore && (
        <Button
          block
          loading={isLoadingMore}
          disabled={isLoadingMore}
          onClick={loadMoreShifts}
        >
          Load more shifts
        </Button>
      )}
    </div>
  )
}
