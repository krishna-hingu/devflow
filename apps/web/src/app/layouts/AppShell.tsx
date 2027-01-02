import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Sliders,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../features/auth/authContextDef';
import { Badge, Button, Dropdown, IconButton } from '../../shared/ui';
import { cn } from '../../shared/lib/cn';
import { dialogBackdropVariants, drawerVariants, pageEntryVariants } from '../../shared/lib/motion';
import { CommandPalette } from './CommandPalette';
import { PRIMARY_NAV_ITEMS } from './navConfig';

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const { user, workspace, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const renderNavLinks = (collapsed: boolean, onSelect?: () => void) => (
    <nav aria-label="Workspace navigation" className="flex flex-col gap-1 px-2.5 py-3">
      {PRIMARY_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onSelect}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                collapsed && 'justify-center px-2',
                isActive
                  ? 'bg-accent-soft/80 text-white border border-accent/30'
                  : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary border border-transparent',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen w-full bg-bg-app text-text-primary flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 border-r border-border-default bg-bg-surface transition-[width] duration-200',
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]',
        )}
      >
        <div
          className={cn(
            'flex h-[60px] items-center border-b border-border-default px-3',
            sidebarCollapsed ? 'justify-center' : 'justify-between',
          )}
        >
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-bold text-white">
              DF
            </span>
            {!sidebarCollapsed && (
              <span className="truncate text-sm font-semibold tracking-tight text-text-primary">
                DevFlow
              </span>
            )}
          </Link>
          {!sidebarCollapsed && (
            <IconButton
              label="Collapse sidebar"
              size="sm"
              onClick={() => setSidebarCollapsed(true)}
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks(sidebarCollapsed)}</div>

        <div className="border-t border-border-default p-2.5">
          {sidebarCollapsed ? (
            <div className="flex justify-center">
              <IconButton
                label="Expand sidebar"
                size="sm"
                onClick={() => setSidebarCollapsed(false)}
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>
          ) : (
            <div className="rounded-lg border border-border-default bg-bg-elevated/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-text-secondary">
                  {workspace?.name ?? 'Workspace'}
                </span>
                <Badge tone="accent">Phase 2</Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
                Auth &amp; sessions enabled. Projects &amp; tasks begin in Phase 3.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 lg:hidden" style={{ zIndex: 'var(--z-drawer)' }}>
            <motion.div
              variants={dialogBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute inset-0 bg-black/70"
              aria-hidden="true"
            />
            <motion.aside
              variants={drawerVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative flex h-full w-[264px] max-w-[85vw] flex-col border-r border-border-strong bg-bg-surface shadow-lg"
            >
              <div className="flex h-[60px] items-center justify-between border-b border-border-default px-3.5">
                <Link
                  to="/"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-sm font-bold text-white">
                    DF
                  </span>
                  <span className="text-sm font-semibold text-text-primary">DevFlow</span>
                </Link>
                <IconButton
                  label="Close navigation menu"
                  size="sm"
                  onClick={() => setMobileDrawerOpen(false)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </IconButton>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderNavLinks(false, () => setMobileDrawerOpen(false))}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 flex h-[60px] items-center justify-between gap-2 border-b border-border-default bg-bg-app/95 px-3 backdrop-blur sm:px-5"
          style={{ zIndex: 'var(--z-sticky)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <IconButton
              label="Open navigation menu"
              className="lg:hidden"
              onClick={() => setMobileDrawerOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </IconButton>

            <span className="hidden sm:inline-flex">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCommandOpen(true)}
                className="min-w-[200px] justify-between text-text-muted"
              >
                <span className="flex items-center gap-2">
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Jump to route...</span>
                </span>
                <kbd className="rounded border border-border-default bg-bg-app px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
                  Ctrl K
                </kbd>
              </Button>
            </span>
            <span className="sm:hidden">
              <IconButton label="Open command palette" onClick={() => setCommandOpen(true)}>
                <Search className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <IconButton label="Notifications" onClick={() => navigate('/app/notifications')}>
              <Bell className="h-4 w-4" aria-hidden="true" />
            </IconButton>

            <Dropdown
              label="Account menu"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-haspopup="menu"
                  onClick={toggle}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-border-default bg-bg-surface px-2.5 text-sm text-text-primary hover:border-border-strong cursor-pointer"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-bg-elevated text-xs font-medium text-text-secondary">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="hidden sm:inline max-w-[140px] truncate text-xs font-medium text-text-secondary">
                    {user?.name ?? 'Account'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
                </button>
              )}
              items={[
                {
                  id: 'profile',
                  label: 'Profile',
                  icon: <User className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => navigate('/app/settings/profile'),
                },
                {
                  id: 'preferences',
                  label: 'Preferences',
                  icon: <Sliders className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => navigate('/app/settings/preferences'),
                },
                {
                  id: 'security',
                  label: 'Security',
                  icon: <Shield className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => navigate('/app/settings/security'),
                },
                {
                  id: 'logout',
                  label: 'Sign out',
                  danger: true,
                  icon: <LogOut className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => {
                    void logout().then(() => navigate('/login', { replace: true }));
                  },
                },
              ]}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 py-6 sm:px-6">
          <motion.div variants={pageEntryVariants} initial="initial" animate="animate">
            <Outlet />
          </motion.div>
        </main>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  );
}
