import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  FolderPlus,
  HelpCircle,
  Keyboard,
  LogOut,
  Menu as MenuIcon,
  MessageSquarePlus,
  PartyPopper,
  Plus,
  RotateCcw,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { useMe, useStore } from '@/store';
import { useUi } from '@/store/ui';
import { Avatar } from '@/components/Avatar';
import { MenuItem, PopoverButton } from '@/components/Popover';
import { Logo } from '@/components/Logo';
import { SearchBox } from './SearchBox';
import { ShortcutsModal } from '@/components/modals/ShortcutsModal';

export function TopBar() {
  const me = useMe();
  const resetDemo = useStore((s) => s.resetDemo);
  const ui = useUi();
  const navigate = useNavigate();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 bg-side px-2 text-side-text">
      <div className="flex w-[232px] shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={ui.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={!ui.sidebarCollapsed}
          onClick={ui.toggleSidebar}
          className="flex h-8 w-8 items-center justify-center rounded-md text-side-muted hover:bg-side-hover hover:text-side-text"
        >
          <MenuIcon className="h-[18px] w-[18px]" />
        </button>
        <PopoverButton
          label="Create"
          className="ml-1 flex h-8 items-center gap-1.5 rounded-full border border-side-line bg-side-hover pl-1.5 pr-3 text-sm font-medium text-side-text hover:bg-side-active"
          content={(close) => (
            <div className="w-56">
              <MenuItem
                icon={<CheckCircle2 className="h-4 w-4" />}
                shortcut="Tab+Q"
                onClick={() => {
                  close();
                  ui.openQuickAdd();
                }}
              >
                Task
              </MenuItem>
              <MenuItem
                icon={<FolderPlus className="h-4 w-4" />}
                onClick={() => {
                  close();
                  ui.setCreateProjectOpen(true);
                }}
              >
                Project
              </MenuItem>
              <MenuItem
                icon={<MessageSquarePlus className="h-4 w-4" />}
                onClick={() => {
                  close();
                  ui.setMessageOpen(true);
                }}
              >
                Message
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem
                icon={<UserPlus className="h-4 w-4" />}
                onClick={() => {
                  close();
                  ui.setInviteOpen(true);
                }}
              >
                Invite
              </MenuItem>
            </div>
          )}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-coral-500 text-white">
            <Plus className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
          Create
        </PopoverButton>
      </div>

      <div className="flex flex-1 justify-center">
        <SearchBox />
      </div>

      <div className="flex w-[232px] shrink-0 items-center justify-end gap-1">
        <span className="mr-2 hidden xl:inline-flex">
          <Logo dark />
        </span>
        <button
          type="button"
          aria-label="Keyboard shortcuts"
          onClick={() => setShortcutsOpen(true)}
          className="flex h-8 w-8 items-center justify-center rounded-md text-side-muted hover:bg-side-hover hover:text-side-text"
        >
          <HelpCircle className="h-[18px] w-[18px]" />
        </button>
        <PopoverButton
          label="Account menu"
          align="end"
          className="rounded-full p-0.5 hover:ring-2 hover:ring-side-active"
          content={(close) => (
            <div className="w-64">
              <div className="flex items-center gap-3 px-3 pb-2 pt-1">
                <Avatar user={me} size="lg" />
                <div className="min-w-0">
                  <div className="truncate font-medium">{me?.name}</div>
                  <div className="truncate text-xs text-ink-muted">{me?.email}</div>
                </div>
              </div>
              <div className="menu-sep" />
              <MenuItem
                icon={<UserRound className="h-4 w-4" />}
                onClick={() => {
                  close();
                  navigate('/0/my-tasks/list');
                }}
              >
                My tasks
              </MenuItem>
              <MenuItem
                icon={<PartyPopper className="h-4 w-4" />}
                onClick={() => ui.setCelebrationsEnabled(!ui.celebrationsEnabled)}
              >
                Celebrations: {ui.celebrationsEnabled ? 'on' : 'off'}
              </MenuItem>
              <MenuItem
                icon={<Keyboard className="h-4 w-4" />}
                onClick={() => {
                  close();
                  setShortcutsOpen(true);
                }}
              >
                Keyboard shortcuts
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem
                icon={<RotateCcw className="h-4 w-4" />}
                onClick={() => {
                  close();
                  if (window.confirm('Reset all demo data? Your changes will be lost.')) {
                    resetDemo();
                    navigate('/0/home');
                    ui.toast('Demo data was reset');
                  }
                }}
              >
                Reset demo data
              </MenuItem>
              <MenuItem
                icon={<LogOut className="h-4 w-4" />}
                onClick={() => {
                  close();
                  ui.toast('This is a demo workspace, so there is nothing to log out of.');
                }}
              >
                Log out
              </MenuItem>
            </div>
          )}
        >
          <Avatar user={me} size="md" />
        </PopoverButton>
      </div>
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </header>
  );
}
