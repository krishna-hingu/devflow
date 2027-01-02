import {
  Activity,
  BarChart3,
  Bell,
  CheckSquare,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Settings,
  Shield,
  Sliders,
  Timer,
  User,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  phase: string;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Today', to: '/app/today', icon: LayoutDashboard, phase: 'Phase 4' },
  { label: 'Projects', to: '/app/projects', icon: FolderKanban, phase: 'Phase 3' },
  { label: 'My Tasks', to: '/app/tasks', icon: CheckSquare, phase: 'Phase 3–4' },
  { label: 'Focus', to: '/app/focus', icon: Timer, phase: 'Phase 5' },
  { label: 'Activity', to: '/app/activity', icon: Activity, phase: 'Phase 6' },
  { label: 'Automations', to: '/app/automations', icon: Zap, phase: 'Phase 7' },
  { label: 'Insights', to: '/app/insights', icon: BarChart3, phase: 'Phase 6' },
  { label: 'Integrations', to: '/app/integrations', icon: GitBranch, phase: 'Phase 8' },
];

export const ACCOUNT_NAV_ITEMS: NavItem[] = [
  { label: 'Notifications', to: '/app/notifications', icon: Bell, phase: 'Phase 6' },
  { label: 'Profile', to: '/app/settings/profile', icon: User, phase: 'Phase 2' },
  { label: 'Preferences', to: '/app/settings/preferences', icon: Sliders, phase: 'Phase 2' },
  { label: 'Security', to: '/app/settings/security', icon: Shield, phase: 'Phase 2' },
];

export const SETTINGS_ICON = Settings;
