/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SchedulerProvider, useScheduler } from './context/SchedulerContext';
import { AuthScreen } from './components/AuthScreen';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { JobsView } from './components/JobsView';
import { ExecutionsView } from './components/ExecutionsView';
import { LogsView } from './components/LogsView';
import { TemplatesView } from './components/TemplatesView';
import { NotificationsDrawer, NotificationsView } from './components/NotificationsView';
import { AdminView } from './components/AdminView';
import { JobFormModal } from './components/JobFormModal';
import { ExecutionDrawer } from './components/ExecutionDrawer';
import { ToastHost } from './components/ToastHost';

const AppContent: React.FC = () => {
  const { currentUser, route, canManageAdmin } = useScheduler();

  if (!currentUser) {
    return (
      <>
        <AuthScreen />
        <ToastHost />
      </>
    );
  }

  const renderRoute = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardView />;
      case 'jobs':
        return <JobsView />;
      case 'executions':
        return <ExecutionsView />;
      case 'logs':
        return <LogsView />;
      case 'templates':
        return <TemplatesView />;
      case 'notifications':
        return <NotificationsView />;
      case 'admin':
        return canManageAdmin ? <AdminView /> : <DashboardView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <>
      <AppShell>{renderRoute()}</AppShell>
      <JobFormModal />
      <ExecutionDrawer />
      <NotificationsDrawer />
      <ToastHost />
    </>
  );
};

export default function App() {
  return (
    <SchedulerProvider>
      <AppContent />
    </SchedulerProvider>
  );
}
