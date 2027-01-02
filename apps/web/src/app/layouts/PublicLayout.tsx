import { Link, Outlet } from 'react-router-dom';
import { motion } from 'motion/react';
import { Button } from '../../shared/ui';
import { pageEntryVariants } from '../../shared/lib/motion';

export function PublicLayout() {
  return (
    <div className="min-h-screen w-full bg-bg-app text-text-primary flex flex-col">
      <header
        className="sticky top-0 border-b border-border-default bg-bg-app/95 backdrop-blur"
        style={{ zIndex: 'var(--z-sticky)' }}
      >
        <div className="mx-auto flex h-[60px] w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-bold text-white">
              DF
            </span>
            <span className="truncate text-sm font-semibold tracking-tight text-text-primary">
              DevFlow
            </span>
          </Link>

          <nav aria-label="Public navigation" className="flex items-center gap-2">
            <Link to="/app/today">
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
                App Shell
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">
                Get started
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 min-w-0">
        <motion.div variants={pageEntryVariants} initial="initial" animate="animate">
          <Outlet />
        </motion.div>
      </main>

      <footer className="border-t border-border-default bg-bg-surface/60">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-2 px-4 py-6 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>DevFlow — Developer Workflow Workspace (Phase 1 Foundation)</p>
          <p>Plan → Execute → Connect → Automate → Review</p>
        </div>
      </footer>
    </div>
  );
}
