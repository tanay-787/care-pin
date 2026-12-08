'use client';

import { useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useApolloClient } from '@apollo/client';
import {
  Typography,
  Layout,
  Menu,
  Drawer,
  theme,
  Form,
  DatePicker,
  Spin,
  message,
  Grid,
  Button,
} from 'antd';
import {
  GET_ALL_USERS,
  GET_MANAGER_OVERVIEW,
  GET_SHIFT_LOGS,
  CORRECT_OPEN_SHIFT,
  GET_LOCATION_PERIMETER,
  UPDATE_LOCATION_PERIMETER,
} from '@/lib/graphql-queries';
import dynamic from 'next/dynamic';
import {
  UserOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  TeamOutlined,
  BarChartOutlined,
  MenuUnfoldOutlined,
  RedoOutlined,
} from '@ant-design/icons';
import type { User } from '@/lib/types';

import DashboardNavBar from './NavBar';
import OverviewTab from '@/components/manager/OverviewTab';
import StaffTab from '@/components/manager/StaffTab';
import ShiftLogsTab from '@/components/manager/ShiftLogsTab';
import LocationSettingsTab from '@/components/manager/LocationSettingsTab';
import { useDashboardSection } from '@/hooks/useDashboardSection';

const { useForm } = Form;
const { Header, Content, Footer, Sider } = Layout;
const { useBreakpoint } = Grid;
const managerSections = ['overview', 'staff', 'analytics', 'settings'] as const;

const getLocalDayRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  return {
    startTime: start.toISOString(),
    endTime: end.toISOString(),
  };
};

const ManagerDashboard = ({ user }: { user: User }) => {
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [activeTab, setActiveTab] = useDashboardSection(managerSections, 'overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState<string | null>(null);
  const [form] = useForm();
  const [todayRange, setTodayRange] = useState(getLocalDayRange);
  const apolloClient = useApolloClient();
  const { token } = theme.useToken();
  const { colorBgContainer, borderRadiusLG } = token;
  const [messageApi, contextHolder] = message.useMessage();

  // GraphQL queries and mutations
  const {
    data: usersData,
    loading: usersLoading,
    error: usersError,
    refetch: refetchUsers,
  } = useQuery(GET_ALL_USERS);
  const {
    data: overviewData,
    loading: shiftsLoading,
    error: shiftsError,
    refetch: refetchOverview,
  } = useQuery(GET_MANAGER_OVERVIEW, {
    variables: todayRange,
    pollInterval: 30_000,
    skipPollAttempt: () =>
      typeof document !== 'undefined' &&
      document.visibilityState !== 'visible',
  });
  const { data: perimeterData, loading: perimeterLoading } = useQuery(GET_LOCATION_PERIMETER);
  const [updatePerimeter] = useMutation(UPDATE_LOCATION_PERIMETER);
  const [correctOpenShiftMutation] = useMutation(CORRECT_OPEN_SHIFT, {
    refetchQueries: [GET_MANAGER_OVERVIEW, GET_SHIFT_LOGS],
    awaitRefetchQueries: true,
  });

  const allUsers = usersData?.getAllUsers || [];
  const activeShifts = overviewData?.getActiveShifts || [];
  const todayShifts = overviewData?.getShiftsInRange || [];
  const perimeterSettings = perimeterData?.getLocationPerimeter;

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Function to handle data refreshing
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const currentRange = getLocalDayRange();
    setTodayRange(currentRange);
    try {
      await Promise.all([
        refetchUsers(),
        refetchOverview(currentRange),
        apolloClient.refetchQueries({ include: [GET_SHIFT_LOGS] }),
      ]);
    } catch (error) {
      messageApi.error('Failed to refresh data');
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchUsers, refetchOverview, apolloClient, messageApi]);

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );
    const timeout = window.setTimeout(
      () => setTodayRange(getLocalDayRange()),
      Math.max(nextMidnight.getTime() - now.getTime() + 1000, 1),
    );

    return () => window.clearTimeout(timeout);
  }, [todayRange.startTime]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        void handleRefresh();
      }
    };

    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () =>
      document.removeEventListener('visibilitychange', refreshWhenVisible);
  }, [handleRefresh]);

  // Helper function to format duration
  const formatDuration = (
    startTime: string | number,
    endTime: string | number | null
  ) => {
    const start =
      typeof startTime === 'string'
        ? new Date(startTime).getTime()
        : startTime;
    const end = endTime
      ? typeof endTime === 'string'
        ? new Date(endTime).getTime()
        : endTime
      : Date.now();

    if (end < start) return 'Invalid Duration'; // Should not happen with correct data

    const diff = end - start;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    if (!endTime) return `${hours}h ${minutes}m ${seconds}s (ongoing)`;

    return `${hours}h ${minutes}m`;
  };

  // Calculate statistics from real data
  const workers =
    usersData?.getAllUsers?.filter((u: any) => u.role === 'CARE_WORKER') || [];
  const currentlyWorking = workers.filter((worker: any) =>
    activeShifts.some((shift: { userId: string }) => shift.userId === worker.id),
  );
  const totalWorkers = workers.length;

  const avgHoursPerDay =
    todayShifts.reduce((acc: number, shift: any) => {
      if (shift.duration !== null) {
        return acc + shift.duration / 60;
      }
      return acc;
    }, 0) / Math.max(todayShifts.length, 1);

  const handleViewWorkerLogs = (workerId: string) => {
    setSelectedWorker(workerId);
    setActiveTab('analytics');
  };

  const handleCorrectOpenShift = async (
    shiftId: string,
    clockOutTime: string,
    reason: string,
  ) => {
    await correctOpenShiftMutation({
      variables: { shiftId, clockOutTime, reason },
    });
  };

  const handleUpdatePerimeter = async () => {
    try {
      // Get the current values directly from the form instance
      const formValues = form.getFieldsValue();

      console.log(form.getFieldsValue());

      await updatePerimeter({
        variables: {
          radiusKm: formValues.radius,
          address: formValues.centerAddress,
          centerLatitude: formValues.centerLat,
          centerLongitude: formValues.centerLng,
          isActive: true,
        },
        refetchQueries: [{ query: GET_LOCATION_PERIMETER }],
      });
      messageApi.success('Perimeter settings updated successfully');
      console.log(perimeterSettings);
      // router.refresh();
    } catch (error) {
      messageApi.error('Failed to update perimeter settings');
    }
  };

  const siderStyle: React.CSSProperties = {
    overflow: 'auto',
    height: '100vh',
    position: 'sticky',
    insetInlineStart: 0,
    top: 0,
    bottom: 0,
    zIndex: 1000,
  };

  if (usersLoading || shiftsLoading || perimeterLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>Loading dashboard...</div>
      </div>
    );
  }

  const menuItems = [
    {
      key: 'overview',
      icon: <BarChartOutlined />,
      label: 'Overview',
    },
    {
      key: 'staff',
      icon: <TeamOutlined />,
      label: 'Staff',
    },
    {
      key: 'analytics',
      icon: <ClockCircleOutlined />,
      label: 'Analytics',
    },
    {
      key: 'settings',
      icon: <EnvironmentOutlined />,
      label: 'Settings',
    },
  ];

  const handleNavigation = ({ key }: { key: string }) => {
    setActiveTab(key as (typeof managerSections)[number]);
    setMobileMenuOpen(false);
  };

  const navigationMenu = (
    <Menu
      mode="inline"
      selectedKeys={[activeTab]}
      items={menuItems}
      onClick={handleNavigation}
    />
  );

  const lastUpdated = overviewData?.serverTime
    ? new Date(overviewData.serverTime).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;
  const refreshError = usersError || shiftsError;
  const refreshStatus = refreshError
    ? 'Could not refresh dashboard data'
    : isRefreshing || shiftsLoading
      ? 'Updating…'
      : lastUpdated
        ? `Updated ${lastUpdated}`
        : 'Waiting for first update';

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewTab
            currentlyWorking={currentlyWorking}
            workers={totalWorkers}
            todayShifts={todayShifts}
            avgHoursPerDay={avgHoursPerDay}
            activeShifts={activeShifts}
            onViewWorkerLogs={handleViewWorkerLogs}
            formatDuration={formatDuration}
          />
        );
      case 'staff':
        return <StaffTab users={allUsers} onViewWorkerLogs={handleViewWorkerLogs} />;
      case 'analytics':
        return (
          <ShiftLogsTab
            workers={workers}
            selectedWorker={selectedWorker}
            onSelectWorker={setSelectedWorker}
            onCorrectOpenShift={handleCorrectOpenShift}
            formatDuration={formatDuration}
          />
        );
      case 'settings':
        return (
          <LocationSettingsTab
            perimeterSettings={perimeterSettings}
            form={form}
            onUpdatePerimeter={handleUpdatePerimeter}
          />
        );
      default:
        return (
          <OverviewTab
            currentlyWorking={currentlyWorking}
            workers={totalWorkers}
            todayShifts={todayShifts}
            avgHoursPerDay={avgHoursPerDay}
            activeShifts={activeShifts}
            onViewWorkerLogs={handleViewWorkerLogs}
            formatDuration={formatDuration}
          />
        );
    }
  };

  return (
    <>
      {contextHolder}
      <Layout style={{ minHeight: '100vh' }}>
        {!isMobile && (
          <Sider
            theme="light"
            collapsible
            collapsed={collapsed}
            onCollapse={setCollapsed}
            style={{
              ...siderStyle,
              background: colorBgContainer,
              borderRight: `1px solid ${token.colorBorderSecondary}`,
            }}
            width={224}
            collapsedWidth={80}
          >
            <div style={{ height: 16 }} />
            {navigationMenu}
          </Sider>
        )}
        <Layout>
          <div style={{ width: '100%', background: colorBgContainer, display: 'flex', alignItems: 'center' }}>
            <DashboardNavBar
              backIcon={isMobile ? <MenuUnfoldOutlined /> : null}
              onBack={isMobile ? () => setMobileMenuOpen(true) : undefined}
            />
          </div>
          <Content style={{ margin: isMobile ? '8px 8px 0' : '24px 16px 0', overflow: 'initial' }}>
            <div
              style={{
                padding: isMobile ? 12 : 24,
                minHeight: 360,
                background: colorBgContainer,
                borderRadius: borderRadiusLG,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  marginBottom: 16,
                }}
              >
                <Typography.Text
                  type={refreshError ? 'danger' : 'secondary'}
                  aria-live="polite"
                >
                  {refreshStatus}
                </Typography.Text>
                <Button
                  icon={<RedoOutlined />}
                  onClick={handleRefresh}
                  loading={isRefreshing}
                  size={isMobile ? 'small' : 'middle'}
                >
                  Refresh
                </Button>
              </div>
              {renderContent()}
            </div>
          </Content>
        </Layout>
        <Drawer
          title="Navigation"
          placement="left"
          open={isMobile && mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          styles={{ body: { padding: 0 } }}
        >
          {navigationMenu}
        </Drawer>
      </Layout>
    </>
  );
};

export default ManagerDashboard;
