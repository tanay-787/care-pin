"use client";

import { FC, useState } from "react";
import {
  Button,
  Alert,
  Card,
  DatePicker,
  Form,
  Grid,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import type { Shift, User } from "@/lib/types";
import { useQuery } from "@apollo/client";
import { GET_SHIFT_LOGS } from "@/lib/graphql-queries";
import { formatShiftDuration } from "@/lib/shift-state";

const { Text } = Typography;
const { useBreakpoint } = Grid;

interface ShiftLogsTabProps {
  workers: User[];
  selectedWorker: string | null;
  onSelectWorker: (id: string | null) => void;
  onCorrectOpenShift: (
    shiftId: string,
    clockOutTime: string,
    reason: string,
  ) => Promise<void>;
  formatDuration: (
    startTime: string | number,
    endTime: string | number | null,
  ) => string;
}

interface CorrectionFormValues {
  clockOutTime: {
    valueOf: () => number;
    toISOString: () => string;
  };
  reason: string;
}

const ShiftLogsTab: FC<ShiftLogsTabProps> = ({
  workers,
  selectedWorker,
  onSelectWorker,
  onCorrectOpenShift,
  formatDuration,
}) => {
  const screens = useBreakpoint();
  const isMobile = !screens.md;
  const [correctingShift, setCorrectingShift] = useState<Shift | null>(null);
  const [isSubmittingCorrection, setIsSubmittingCorrection] = useState(false);
  const [form] = Form.useForm<CorrectionFormValues>();
  const [messageApi, contextHolder] = message.useMessage();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);
  const {
    data: shiftLogsData,
    loading,
    error,
  } = useQuery(GET_SHIFT_LOGS, {
    variables: { page, pageSize, userId: selectedWorker },
    notifyOnNetworkStatusChange: true,
  });
  const shifts: Shift[] = shiftLogsData?.getShiftLogs?.items ?? [];
  const totalCount: number = shiftLogsData?.getShiftLogs?.totalCount ?? 0;
  const formattedShifts = shifts.map((shift) => ({
    ...shift,
    workerName: shift.user.name || "Unknown Worker",
    clockInTimeFormatted: new Date(shift.clockInTime).toLocaleString(),
    clockOutTimeFormatted: shift.clockOutTime
      ? new Date(shift.clockOutTime).toLocaleString()
      : "Still clocked in",
    durationFormatted:
      shift.duration === null
        ? formatDuration(shift.clockInTime, null)
        : formatShiftDuration(shift.duration),
  }));

  const handleWorkerChange = (workerId: string | undefined) => {
    setPage(1);
    onSelectWorker(workerId ?? null);
  };

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    setPage(nextPageSize === pageSize ? nextPage : 1);
    setPageSize(nextPageSize);
  };

  const openCorrection = (shift: Shift) => {
    form.resetFields();
    setCorrectingShift(shift);
  };

  const submitCorrection = async (values: CorrectionFormValues) => {
    if (!correctingShift || !values.clockOutTime) return;

    const clockOutMilliseconds = values.clockOutTime.valueOf();
    if (clockOutMilliseconds <= Date.parse(correctingShift.clockInTime)) {
      messageApi.error("Clock-out time must be after clock-in.");
      return;
    }
    if (clockOutMilliseconds > Date.now()) {
      messageApi.error("Clock-out time cannot be in the future.");
      return;
    }

    setIsSubmittingCorrection(true);
    try {
      await onCorrectOpenShift(
        correctingShift.id,
        values.clockOutTime.toISOString(),
        values.reason.trim(),
      );
      messageApi.success("Shift corrected and closed.");
      setCorrectingShift(null);
    } catch (error) {
      messageApi.error(
        error instanceof Error ? error.message : "Unable to correct this shift.",
      );
    } finally {
      setIsSubmittingCorrection(false);
    }
  };

  return (
    <>
      {contextHolder}
      <Card
      title="All Shift Logs"
      size={isMobile ? "small" : "medium"}
      styles={{ body: { padding: isMobile ? 0 : "24px" } }}
      >
        {error && (
          <Alert
            type="error"
            showIcon
            message="Unable to load shift logs."
            style={{ margin: isMobile ? "12px 12px 0" : "0 0 16px" }}
          />
        )}
        <Space style={{ marginBottom: 16, padding: isMobile ? "12px 12px 0" : 0 }}>
          <Select
            placeholder="Filter by worker"
            style={{ width: isMobile ? "100%" : 200 }}
            allowClear
            value={selectedWorker ?? undefined}
            onChange={handleWorkerChange}
          >
            {workers.map((worker) => (
              <Select.Option key={worker.id} value={worker.id}>
                {worker.name}
              </Select.Option>
            ))}
          </Select>
        </Space>

        <Table
          dataSource={formattedShifts}
          rowKey="id"
          scroll={{ x: "max-content" }}
          loading={loading}
          pagination={{
            current: page,
            pageSize,
            total: totalCount,
            showSizeChanger: true,
            pageSizeOptions: ["4", "10", "20", "50"],
            onChange: handlePageChange,
            size: isMobile ? "small" : "medium",
          }}
          size={isMobile ? "small" : "middle"}
          expandable={{
            rowExpandable: (shift) =>
              Boolean(
                shift.corrections?.length ||
                  shift.clockInNotes ||
                  shift.clockOutNotes ||
                  shift.legacyNotes,
              ),
            expandedRowRender: (shift) => (
              <div style={{ display: "grid", gap: 12 }}>
                {shift.clockInNotes && (
                  <div>
                    <Text strong>Clock-in note</Text>
                    <div>{shift.clockInNotes}</div>
                  </div>
                )}
                {shift.clockOutNotes && (
                  <div>
                    <Text strong>Clock-out note</Text>
                    <div>{shift.clockOutNotes}</div>
                  </div>
                )}
                {shift.legacyNotes && (
                  <div>
                    <Text strong>Earlier note (action unknown)</Text>
                    <div>{shift.legacyNotes}</div>
                  </div>
                )}
                {shift.corrections?.map((correction) => (
                  <div key={correction.id}>
                    <Text strong>
                      Clock-out corrected by{" "}
                      {correction.actor.name || correction.actor.email}
                    </Text>
                    <div>
                      Recorded at {new Date(correction.createdAt).toLocaleString()}
                    </div>
                    <div>
                      Previous clock-out:{" "}
                      {correction.previousClockOutTime
                        ? new Date(
                            correction.previousClockOutTime,
                          ).toLocaleString()
                        : "Not recorded (shift was open)"}
                    </div>
                    <div>
                      Corrected clock-out:{" "}
                      {new Date(correction.correctedClockOutTime).toLocaleString()}
                    </div>
                    <div>Reason: {correction.reason}</div>
                  </div>
                ))}
              </div>
            ),
          }}
          columns={[
            {
              title: "Worker",
              dataIndex: "workerName",
              render: (name: string) => <Text strong>{name}</Text>,
            },
            { title: "Clock In", dataIndex: "clockInTimeFormatted" },
            {
              title: "Clock Out",
              dataIndex: "clockOutTimeFormatted",
              render: (time: string) =>
                time === "Still clocked in" ? (
                  <Tag color="green">Still Working</Tag>
                ) : (
                  time
                ),
            },
            { title: "Duration", dataIndex: "durationFormatted" },
            {
              title: "Status",
              dataIndex: "status",
              render: (status: string) => (
                <Tag color={status === "CLOCKED_IN" ? "green" : "default"}>
                  {status}
                </Tag>
              ),
            },
            {
              title: "Actions",
              key: "actions",
              render: (_: unknown, shift: Shift) =>
                shift.clockOutTime === null ? (
                  <Button type="link" onClick={() => openCorrection(shift)}>
                    Correct clock-out
                  </Button>
                ) : null,
            },
          ]}
        />
      </Card>

      <Modal
        title="Correct an open shift"
        open={correctingShift !== null}
        okText="Correct and close shift"
        confirmLoading={isSubmittingCorrection}
        onOk={() => form.submit()}
        onCancel={() => {
          if (!isSubmittingCorrection) setCorrectingShift(null);
        }}
        closable={!isSubmittingCorrection}
        mask={{ closable: !isSubmittingCorrection }}
        keyboard={!isSubmittingCorrection}
        destroyOnHidden
      >
        {correctingShift && (
          <>
            <p>
              Enter the actual clock-out time. Times use your local timezone.
            </p>
            <p>
              <Text strong>{correctingShift.user.name || "Worker"}</Text>
              {" · Clocked in "}
              {new Date(correctingShift.clockInTime).toLocaleString()}
            </p>
            <Form
              form={form}
              layout="vertical"
              preserve={false}
              onFinish={submitCorrection}
            >
              <Form.Item
                name="clockOutTime"
                label="Actual clock-out time"
                rules={[
                  {
                    required: true,
                    message: "Select the actual clock-out time.",
                  },
                ]}
              >
                <DatePicker
                  showTime
                  format="YYYY-MM-DD HH:mm"
                  style={{ width: "100%" }}
                  disabledDate={(date) => {
                    const clockIn = Date.parse(correctingShift.clockInTime);
                    return (
                      date.endOf("day").valueOf() < clockIn ||
                      date.startOf("day").valueOf() > Date.now()
                    );
                  }}
                />
              </Form.Item>
              <Form.Item
                name="reason"
                label="Correction reason"
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    max: 500,
                    message: "Enter a reason (up to 500 characters).",
                  },
                ]}
              >
                <Input.TextArea rows={4} maxLength={500} showCount />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </>
  );
};

export default ShiftLogsTab;
