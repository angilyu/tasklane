import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useStore } from '@/store';
import { buildSeed, ME } from '@/data/seed';
import { useUi } from '@/store/ui';
import { TaskCheck } from '@/components/TaskCheck';
import { SearchBox } from '@/components/shell/SearchBox';
import { Modal } from '@/components/Modal';

beforeEach(() => {
  useStore.getState().loadWorkspace(buildSeed(), ME);
  useUi.setState({ celebration: 0, celebrationsEnabled: true });
});

function Check({ gid }: { gid: string }) {
  const task = useStore((s) => s.tasks[gid]);
  return <TaskCheck task={task} />;
}

describe('TaskCheck', () => {
  it('toggles completion and triggers a celebration', async () => {
    const gid = useStore.getState().createTask({ name: 'Ship it' });
    render(
      <MemoryRouter>
        <Check gid={gid} />
      </MemoryRouter>,
    );
    const box = screen.getByRole('checkbox', { name: 'Mark "Ship it" complete' });
    await userEvent.click(box);
    expect(useStore.getState().tasks[gid].completed).toBe(true);
    expect(useUi.getState().celebration).toBe(1);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark "Ship it" incomplete' }));
    expect(useStore.getState().tasks[gid].completed).toBe(false);
    expect(useUi.getState().celebration).toBe(1);
  });
});

describe('SearchBox', () => {
  it('shows grouped typeahead results', async () => {
    render(
      <MemoryRouter>
        <SearchBox />
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByRole('combobox', { name: 'Search' }), 'launch');
    const list = screen.getByRole('listbox', { name: 'Search suggestions' });
    expect(list).toHaveTextContent('Tasks');
    expect(list).toHaveTextContent('Projects');
    expect(screen.getByRole('option', { name: /^Q1 product launch$/ })).toBeInTheDocument();
  });
});

describe('Modal', () => {
  it('closes on Escape', async () => {
    let closed = false;
    render(
      <Modal open title="Dialog" onClose={() => (closed = true)}>
        <input aria-label="Field" />
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Dialog' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(closed).toBe(true);
  });
});
