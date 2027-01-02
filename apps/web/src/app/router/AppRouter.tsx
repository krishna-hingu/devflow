import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../guards/ProtectedRoute';
import { AppShell } from '../layouts/AppShell';
import { PublicLayout } from '../layouts/PublicLayout';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from '../../features/auth/AuthPages';
import { OnboardingPage } from '../../features/auth/OnboardingPage';
import { LandingPage } from '../../features/landing/LandingPage';
import { PreferencesSettingsPage } from '../../features/settings/PreferencesSettingsPage';
import { ProfileSettingsPage } from '../../features/settings/ProfileSettingsPage';
import { SecuritySettingsPage } from '../../features/settings/SecuritySettingsPage';
import { RoutePlaceholderPage } from '../../features/shell/RoutePlaceholderPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
        </Route>

        <Route element={<ProtectedRoute requireOnboarded={false} />}>
          <Route element={<PublicLayout />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute requireOnboarded />}>
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Navigate to="/app/today" replace />} />
            <Route
              path="dashboard"
              element={
                <RoutePlaceholderPage
                  title="Today / Dashboard"
                  description="Daily execution summary derived from live workspace data."
                  phase="Phase 4"
                  showApiStatus
                />
              }
            />
            <Route
              path="today"
              element={
                <RoutePlaceholderPage
                  title="Today"
                  description="Prioritised view of what needs attention today."
                  phase="Phase 4"
                  showApiStatus
                />
              }
            />
            <Route
              path="projects"
              element={
                <RoutePlaceholderPage
                  title="Projects"
                  description="Workspace projects, milestones, progress, and repository links."
                  phase="Phase 3"
                />
              }
            />
            <Route
              path="projects/new"
              element={
                <RoutePlaceholderPage
                  title="New Project"
                  description="Create a project manually or draft one with AI in Phase 9."
                  phase="Phase 3"
                />
              }
            />
            <Route
              path="projects/:projectId"
              element={
                <RoutePlaceholderPage
                  title="Project Detail"
                  description="Overview, milestones, tasks, and activity for a single project."
                  phase="Phase 3"
                />
              }
            />
            <Route
              path="projects/:projectId/settings"
              element={
                <RoutePlaceholderPage
                  title="Project Settings"
                  description="Archive, repository link, and metadata configuration."
                  phase="Phase 3"
                />
              }
            />
            <Route
              path="tasks"
              element={
                <RoutePlaceholderPage
                  title="My Tasks"
                  description="List, Kanban, and Calendar views backed by shared task state."
                  phase="Phase 3–4"
                />
              }
            />
            <Route
              path="tasks/:taskId"
              element={
                <RoutePlaceholderPage
                  title="Task Detail"
                  description="Metadata, activity, linked pull requests, and focus history."
                  phase="Phase 3"
                />
              }
            />
            <Route
              path="focus"
              element={
                <RoutePlaceholderPage
                  title="Focus"
                  description="Server-authoritative focus timer and session history."
                  phase="Phase 5"
                />
              }
            />
            <Route
              path="activity"
              element={
                <RoutePlaceholderPage
                  title="Activity"
                  description="Append-only workspace timeline across tasks, focus, automations, and GitHub."
                  phase="Phase 6"
                />
              }
            />
            <Route
              path="automations"
              element={
                <RoutePlaceholderPage
                  title="Automations"
                  description="Safe trigger → condition → action rules with explainable run history."
                  phase="Phase 7"
                />
              }
            />
            <Route
              path="automations/new"
              element={
                <RoutePlaceholderPage
                  title="New Automation"
                  description="Create a schema-validated automation rule from templates."
                  phase="Phase 7"
                />
              }
            />
            <Route
              path="automations/:automationId"
              element={
                <RoutePlaceholderPage
                  title="Automation Detail"
                  description="Inspect rule configuration, preview behavior, and run history."
                  phase="Phase 7"
                />
              }
            />
            <Route
              path="integrations"
              element={
                <RoutePlaceholderPage
                  title="Integrations"
                  description="Connect a GitHub App with least-privilege permissions and webhook verification."
                  phase="Phase 8"
                />
              }
            />
            <Route
              path="insights"
              element={
                <RoutePlaceholderPage
                  title="Insights"
                  description="Throughput, cycle time, and focus trends computed from recorded history."
                  phase="Phase 6"
                />
              }
            />
            <Route
              path="notifications"
              element={
                <RoutePlaceholderPage
                  title="Notifications"
                  description="In-app notification centre with deduplication and read state."
                  phase="Phase 6"
                />
              }
            />
            <Route path="settings/profile" element={<ProfileSettingsPage />} />
            <Route path="settings/preferences" element={<PreferencesSettingsPage />} />
            <Route path="settings/security" element={<SecuritySettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
