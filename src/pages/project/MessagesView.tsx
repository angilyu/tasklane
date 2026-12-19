import { useMemo, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { useStore } from '@/store';
import { Avatar } from '@/components/Avatar';
import { timeAgo } from '@/lib/dates';
import type { Project } from '@/types';

export default function MessagesView({ project }: { project: Project }) {
  const messages = useStore((s) => s.messages);
  const users = useStore((s) => s.users);
  const me = useStore((s) => s.users[s.me]);
  const postMessage = useStore((s) => s.postMessage);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const list = useMemo(() => messages.filter((m) => m.project === project.gid), [messages, project.gid]);

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-[760px] px-6 py-6">
        <form
          className="card p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            postMessage(project.gid, title.trim(), text.trim());
            setTitle('');
            setText('');
          }}
        >
          <div className="flex gap-3">
            <Avatar user={me} size="md" />
            <div className="flex-1 space-y-2">
              <input
                className="input"
                aria-label="Message subject"
                placeholder={`Send a message to members of ${project.name}`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              {title && (
                <textarea
                  className="input min-h-[90px] py-2"
                  aria-label="Message body"
                  placeholder="Write your message"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              )}
              {title && (
                <div className="flex justify-end">
                  <button type="submit" className="btn btn-sm btn-primary">
                    Post
                  </button>
                </div>
              )}
            </div>
          </div>
        </form>
        <ul className="mt-6 space-y-4">
          {list.map((m) => (
            <li key={m.gid} className="card p-5">
              <div className="flex items-center gap-3">
                <Avatar user={users[m.author]} size="md" />
                <div>
                  <div className="text-sm font-medium">{users[m.author]?.name}</div>
                  <div className="text-xs text-ink-muted">{timeAgo(m.created_at)}</div>
                </div>
              </div>
              <h3 className="mt-3 text-base font-medium">{m.title}</h3>
              {m.text && <p className="mt-1 whitespace-pre-wrap text-sm text-ink-2">{m.text}</p>}
            </li>
          ))}
        </ul>
        {list.length === 0 && (
          <div className="mt-16 flex flex-col items-center text-center text-ink-muted">
            <MessageSquare className="h-10 w-10" />
            <p className="mt-3 text-sm">No messages yet. Start a conversation with your team.</p>
          </div>
        )}
      </div>
    </div>
  );
}
