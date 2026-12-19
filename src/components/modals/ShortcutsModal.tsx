import { Modal } from '@/components/Modal';

const SHORTCUTS: [string, string][] = [
  ['Tab + Q', 'Quick add a task'],
  ['⌘/Ctrl + K', 'Search'],
  ['Enter', 'In a task row: create the next task'],
  ['⌘/Ctrl + Enter', 'Mark the open or selected task complete'],
  ['Esc', 'Close the task pane, menus and dialogs'],
  ['Shift / ⌘ + click', 'Select multiple tasks in a list'],
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <dl className="divide-y divide-line">
        {SHORTCUTS.map(([keys, label]) => (
          <div key={keys} className="flex items-center justify-between py-2">
            <dt className="text-sm text-ink-2">{label}</dt>
            <dd>
              <kbd className="rounded border border-line-strong bg-canvas-subtle px-1.5 py-0.5 font-mono text-xs">{keys}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
