import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Search } from 'lucide-react';
import { useStore } from '@/store';
import { searchAll } from '@/lib/selectors';
import { Avatar } from '@/components/Avatar';
import { ProjectIcon } from '@/components/ProjectIcon';
import { taskUrl } from '@/hooks/useTaskPane';
import { cn } from '@/lib/cn';

interface Option {
  key: string;
  href: string;
  node: React.ReactNode;
}

export function SearchBox() {
  const tasks = useStore((s) => s.tasks);
  const projects = useStore((s) => s.projects);
  const users = useStore((s) => s.users);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const focus = () => {
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener('tasklane:focus-search', focus);
    return () => window.removeEventListener('tasklane:focus-search', focus);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const results = useMemo(() => searchAll({ tasks, projects, users }, q), [tasks, projects, users, q]);

  const groups = useMemo(() => {
    const out: { title: string; options: Option[] }[] = [];
    if (results.tasks.length)
      out.push({
        title: 'Tasks',
        options: results.tasks.slice(0, 5).map((t) => ({
          key: t.gid,
          href: taskUrl(t.gid, t),
          node: (
            <>
              <CheckCircle2 className={cn('h-4 w-4 shrink-0', t.completed ? 'text-brand-green' : 'text-ink-faint')} />
              <span className="min-w-0 flex-1 truncate">{t.name}</span>
              {t.memberships[0] && (
                <span className="truncate text-xs text-ink-muted">{projects[t.memberships[0].project]?.name}</span>
              )}
            </>
          ),
        })),
      });
    if (results.projects.length)
      out.push({
        title: 'Projects',
        options: results.projects.slice(0, 4).map((p) => ({
          key: p.gid,
          href: `/0/project/${p.gid}`,
          node: (
            <>
              <ProjectIcon icon={p.icon} color={p.color} size="xs" />
              <span className="truncate">{p.name}</span>
            </>
          ),
        })),
      });
    if (results.users.length)
      out.push({
        title: 'People',
        options: results.users.slice(0, 4).map((u) => ({
          key: u.gid,
          href: `/0/search?q=${encodeURIComponent(u.name)}&tab=people`,
          node: (
            <>
              <Avatar user={u} size="xs" />
              <span className="truncate">{u.name}</span>
              <span className="truncate text-xs text-ink-muted">{u.email}</span>
            </>
          ),
        })),
      });
    return out;
  }, [results, projects]);

  const flat = groups.flatMap((g) => g.options);
  const goSearch = () => {
    if (!q.trim()) return;
    setOpen(false);
    inputRef.current?.blur();
    navigate(`/0/search?q=${encodeURIComponent(q.trim())}`);
  };

  let idx = -1;
  return (
    <div ref={boxRef} className="relative w-full max-w-[560px]">
      <div
        className={cn(
          'flex h-8 items-center gap-2 border px-3 transition-colors',
          open
            ? 'rounded-t-xl border-white bg-white text-ink'
            : 'rounded-full border-side-line bg-side-hover text-side-text hover:bg-side-active',
        )}
      >
        <Search className={cn('h-4 w-4 shrink-0', open ? 'text-ink-muted' : 'text-side-muted')} />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={open && q.trim().length > 0}
          aria-controls="search-typeahead"
          aria-label="Search"
          placeholder="Search"
          value={q}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, flat.length));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const opt = active > 0 ? flat[active - 1] : null;
              if (opt) {
                setOpen(false);
                inputRef.current?.blur();
                navigate(opt.href);
              } else goSearch();
            } else if (e.key === 'Escape') {
              e.stopPropagation();
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-current placeholder:opacity-70 focus:outline-none"
        />
        {!open && <kbd className="hidden text-2xs text-side-muted lg:inline">⌘K</kbd>}
      </div>
      {open && (
        <div
          id="search-typeahead"
          role="listbox"
          aria-label="Search suggestions"
          className="absolute inset-x-0 top-8 z-50 rounded-b-xl bg-white pb-2 text-ink shadow-pop"
        >
          {q.trim() ? (
            <>
              <button
                type="button"
                role="option"
                aria-selected={active === 0}
                onMouseEnter={() => setActive(0)}
                onClick={goSearch}
                className={cn('menu-item', active === 0 && 'bg-canvas-hover')}
              >
                <Search className="h-4 w-4 text-ink-muted" />
                <span>
                  See all results for <strong>{q.trim()}</strong>
                </span>
              </button>
              {groups.map((g) => (
                <div key={g.title}>
                  <div className="px-3 pb-1 pt-2 text-2xs font-medium uppercase tracking-wide text-ink-muted">
                    {g.title}
                  </div>
                  {g.options.map((o) => {
                    idx += 1;
                    const my = idx + 1;
                    return (
                      <button
                        key={o.key}
                        type="button"
                        role="option"
                        aria-selected={active === my}
                        onMouseEnter={() => setActive(my)}
                        onClick={() => {
                          setOpen(false);
                          navigate(o.href);
                        }}
                        className={cn('menu-item', active === my && 'bg-canvas-hover')}
                      >
                        {o.node}
                      </button>
                    );
                  })}
                </div>
              ))}
              {groups.length === 0 && <p className="px-3 py-3 text-sm text-ink-muted">No matches yet. Press Enter to search.</p>}
            </>
          ) : (
            <p className="px-3 py-3 text-sm text-ink-muted">Search tasks, projects and people. Tip: press ⌘K anywhere.</p>
          )}
        </div>
      )}
    </div>
  );
}
