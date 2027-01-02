import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { Dialog, Input } from '../../shared/ui';
import { ACCOUNT_NAV_ITEMS, PRIMARY_NAV_ITEMS } from './navConfig';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  const items = useMemo(() => {
    const all = [
      ...PRIMARY_NAV_ITEMS.map((item) => ({ ...item, group: 'Workspace' })),
      ...ACCOUNT_NAV_ITEMS.map((item) => ({ ...item, group: 'Account' })),
      {
        label: 'Public Landing Page',
        to: '/',
        icon: ArrowRight,
        phase: 'Phase 1',
        group: 'Public',
      },
    ];
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmed) || item.group.toLowerCase().includes(trimmed),
    );
  }, [query]);

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Command Palette"
      description="Quickly jump to routes. Project and task search will connect to the API in Phase 3–4."
    >
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page..."
            aria-label="Filter navigation commands"
            className="pl-9"
          />
        </div>
        <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-text-muted">No matching routes.</p>
          ) : (
            items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => {
                    navigate(item.to);
                    handleClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-text-secondary hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="shrink-0 text-xs text-text-muted">{item.group}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </Dialog>
  );
}
