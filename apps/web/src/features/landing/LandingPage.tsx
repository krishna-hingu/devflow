import { Link } from 'react-router-dom';
import { Activity, ArrowRight, BarChart3, FolderKanban, GitBranch, Timer, Zap } from 'lucide-react';
import { Badge, Button, Card } from '../../shared/ui';

const WORKFLOW_STEPS = [
  {
    icon: FolderKanban,
    title: 'Plan projects',
    description: 'Break goals into clear milestones and actionable tasks with honest progress.',
    phase: 'Phase 3',
  },
  {
    icon: Timer,
    title: 'Execute with focus',
    description: 'Run server-tracked focus sessions linked directly to the work in front of you.',
    phase: 'Phase 5',
  },
  {
    icon: GitBranch,
    title: 'Connect code activity',
    description: 'Link GitHub repositories via least-privilege webhooks and verified deliveries.',
    phase: 'Phase 8',
  },
  {
    icon: Zap,
    title: 'Automate routines',
    description: 'Build explainable trigger → condition → action rules with safe run history.',
    phase: 'Phase 7',
  },
  {
    icon: BarChart3,
    title: 'Review progress',
    description: 'Inspect throughput, cycle time, and focus totals derived only from real history.',
    phase: 'Phase 6',
  },
];

export function LandingPage() {
  return (
    <div className="w-full">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border-default devflow-grid-texture">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[680px] -translate-x-1/2 rounded-full bg-accent/12 blur-3xl"
        />
        <div className="relative mx-auto flex w-full max-w-[1200px] flex-col items-start gap-6 px-4 py-16 sm:px-6 sm:py-24">
          <Badge tone="accent">DevFlow v2 · Phase 2 Auth &amp; Workspace</Badge>
          <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-text-primary sm:text-5xl">
            Plan, focus, connect code, and automate from one developer workspace.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
            DevFlow brings project planning, task execution, focus tracking, GitHub activity, and
            explainable workflow automations into a single calm, workspace-scoped tool.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/register">
              <Button size="lg">
                <span>Get started</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg">
                Sign in
              </Button>
            </Link>
          </div>
          <p className="text-xs text-text-muted">
            Current build status: Phase 2 authentication, session security, and workspace onboarding
            are implemented. Projects, tasks, focus, GitHub sync, and AI planning follow in Phases
            3–9.
          </p>
        </div>
      </section>

      {/* Core Loop */}
      <section className="mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-8 flex flex-col gap-2">
          <h2 className="text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
            The core developer workflow loop
          </h2>
          <p className="text-sm text-text-secondary">
            Plan → Execute → Connect → Automate → Review. Every capability is built incrementally on
            a modular monolith.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <Card
                key={step.title}
                className="flex flex-col gap-3 p-5 transition-colors hover:border-border-strong"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-default bg-bg-elevated text-accent">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <Badge tone="neutral">{step.phase}</Badge>
                </div>
                <h3 className="text-base font-semibold text-text-primary">{step.title}</h3>
                <p className="text-sm leading-relaxed text-text-secondary">{step.description}</p>
              </Card>
            );
          })}

          <Card className="flex flex-col gap-3 border-accent/25 bg-accent-soft/20 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent/30 bg-accent-soft text-blue-300">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </div>
              <Badge tone="accent">Built now</Badge>
            </div>
            <h3 className="text-base font-semibold text-text-primary">Architecture foundation</h3>
            <p className="text-sm leading-relaxed text-text-secondary">
              Strict TypeScript monorepo with shared Zod contracts, Express 5 API skeleton,
              structured logs, Tailwind v4 tokens, and reduced-motion UI primitives.
            </p>
          </Card>
        </div>
      </section>
    </div>
  );
}
