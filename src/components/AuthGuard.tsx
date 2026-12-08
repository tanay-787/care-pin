'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Spin, Modal, Button, Typography, Result, Space, Radio, Card, Alert } from 'antd';
import { UserOutlined, CrownOutlined } from '@ant-design/icons';
import { useUser } from '@auth0/nextjs-auth0';
import { useQuery, useMutation } from '@apollo/client';
import { GET_CURRENT_USER, CREATE_OR_UPDATE_USER } from '@/lib/graphql-queries';
import type { User } from '@/lib/types'

const { Paragraph, Text } = Typography;

type UserRole = 'MANAGER' | 'CARE_WORKER';

interface AuthGuardProps {
  managerDashboard: (user: User) => React.ReactNode;
  careWorkerDashboard: (user: User) => React.ReactNode;
}

const AuthGuard: React.FC<AuthGuardProps> = ({ managerDashboard, careWorkerDashboard }) => {
  const router = useRouter();
  const { user: auth0User, error: auth0Error, isLoading: auth0Loading } = useUser(); // Auth0 user

  const {
    data: currentUserData,
    loading: userLoading,
    error: currentUserError,
    refetch: refetchCurrentUser,
  } = useQuery<{ getCurrentUser: User | null }>(GET_CURRENT_USER, {
    skip: !auth0User,
  });

  const [createOrUpdateUser, { loading: updateRoleLoading, error: updateRoleError }] =
    useMutation(CREATE_OR_UPDATE_USER);

  const [selectedRole, setSelectedRole] = useState<UserRole>();
  const userFromDB = currentUserData?.getCurrentUser;
  const userRole = userFromDB?.role;
  const isAuthorized = userRole === 'MANAGER' || userRole === 'CARE_WORKER';
  const showRoleSelectionModal = Boolean(auth0User && userFromDB && !userRole);

  useEffect(() => {
    if (!auth0Loading && !auth0User && !auth0Error) {
      router.replace('/auth/login');
      return;
    }

    if (
      !auth0Loading &&
      auth0User &&
      !userLoading &&
      !currentUserError &&
      !currentUserData?.getCurrentUser
    ) {
      router.replace('/auth/login');
    }
  }, [
    auth0Loading,
    auth0Error,
    auth0User,
    currentUserData,
    currentUserError,
    router,
    userLoading,
  ]);

  const handleSetRole = async () => {
    if (!selectedRole || !auth0User || updateRoleLoading) return;

    try {
      await createOrUpdateUser({
        variables: {
          email: auth0User.email,
          name: auth0User.name || auth0User.email,
          role: selectedRole,
        },
      });
      await refetchCurrentUser();
    } catch (error) {
      console.error('Error setting user role:', error);
    }
  };

  if (auth0Error) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f2f5" }}>
        <Result
          status="error"
          title="Authentication Error"
          subTitle={auth0Error.message}
          extra={
            <Button type="primary" onClick={() => router.replace('/auth/login')}>
              Try Login Again
            </Button>
          }
        />
      </div>
    );
  }

  if (auth0Loading || userLoading || updateRoleLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f0f2f5" }}>
        <Spin size="large" />
        <Typography.Text style={{ marginTop: 20, fontSize: 16, color: "rgba(0, 0, 0, 0.6)" }}>
          {auth0Loading ? "Checking authentication status..." : userLoading ? "Fetching your profile information..." : "Updating your role..."}
        </Typography.Text>
      </div>
    );
  }

  if (currentUserError) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f2f5" }}>
        <Result
          status="error"
          title="Unable to load your profile"
          subTitle={currentUserError.message}
          extra={
            <Button
              type="primary"
              onClick={() => {
                void refetchCurrentUser().catch((error) =>
                  console.error("Failed to reload the current user:", error),
                );
              }}
            >
              Retry
            </Button>
          }
        />
      </div>
    );
  }

  if (!auth0User || !userFromDB) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f2f5" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (showRoleSelectionModal) {
    return (
      <div style={{ minHeight: "100vh", background: "#f0f2f5" }}>
        <Modal
          title={
            <Space>
              <UserOutlined />
              <span>Choose Your Role</span>
            </Space>
          }
          open={showRoleSelectionModal} // Use the state variable here
          onOk={handleSetRole} // Use the handler here
          okText="Continue"
          okButtonProps={{
            loading: updateRoleLoading, // Use mutation loading state
            disabled: !selectedRole || updateRoleLoading, // Disable if no role selected or loading
          }}
          closable={false}
          maskClosable={false}
          keyboard={false}
          width={500}
          centered
        >
          <Space direction="vertical" size="large" style={{ width: "100%" }}>
            <Paragraph style={{ fontSize: 16, textAlign: "center", margin: 0 }}>
              Welcome! Please select your role to access the appropriate dashboard.
            </Paragraph>

            <Radio.Group
              value={selectedRole}
              onChange={(event) => setSelectedRole(event.target.value as UserRole)}
              style={{ width: "100%" }}
            >
              <Space direction="vertical" size="middle" style={{ width: "100%" }}>
                <Card
                  style={{
                    cursor: "pointer",
                    border: selectedRole === "MANAGER" ? "2px solid #1890ff" : "1px solid #d9d9d9",
                  }}
                  onClick={() => setSelectedRole("MANAGER")} // Set state on card click
                >
                  <Radio value="MANAGER" style={{ marginBottom: 8 }}>
                    <Space>
                      <CrownOutlined style={{ color: "#1890ff" }} />
                      <Text strong style={{ fontSize: 16 }}>
                        Manager
                      </Text>
                    </Space>
                  </Radio>
                  <Paragraph type="secondary" style={{ margin: 0, paddingLeft: 24 }}>
                    Access staff management, analytics, location settings, and shift logs
                  </Paragraph>
                </Card>

                <Card
                  style={{
                    cursor: "pointer",
                    border: selectedRole === "CARE_WORKER" ? "2px solid #1890ff" : "1px solid #d9d9d9",
                  }}
                  onClick={() => setSelectedRole("CARE_WORKER")} // Set state on card click
                >
                  <Radio value="CARE_WORKER" style={{ marginBottom: 8 }}>
                    <Space>
                      <UserOutlined style={{ color: "#52c41a" }} />
                      <Text strong style={{ fontSize: 16 }}>
                        Care Worker
                      </Text>
                    </Space>
                  </Radio>
                  <Paragraph type="secondary" style={{ margin: 0, paddingLeft: 24 }}>
                    Clock in/out, track shifts, view your work history, and manage your schedule
                  </Paragraph>
                </Card>
              </Space>
            </Radio.Group>

            <Alert
              message="Note: You can contact your administrator if you need to change your role later."
              type="info"
              showIcon
            />
            {updateRoleError && (
              <Alert
                message="Unable to update your role"
                description={updateRoleError.message}
                type="error"
                showIcon
              />
            )}
          </Space>
        </Modal>
      </div>
    );
  }

  if (isAuthorized) {
    if (userRole === 'MANAGER') {
      return <>{managerDashboard(userFromDB)}</>;
    } else if (userRole === 'CARE_WORKER') {
      return <>{careWorkerDashboard(userFromDB)}</>;
    }
  }

  if (userRole) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f2f5" }}>
        <Result
          status="403"
          title="Access Denied"
          subTitle="You do not have the necessary role to access this page."
          extra={<Button type="primary" onClick={() => router.push('/')}>Back Home</Button>}
        />
      </div>
    );
  }

  return null;
};

export default AuthGuard;
