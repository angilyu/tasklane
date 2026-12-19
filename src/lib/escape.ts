import { useEffect, useRef } from 'react';

type Handler = () => void;
const stack: { id: number; handler: React.MutableRefObject<Handler> }[] = [];
let nextId = 0;
let installed = false;

function install() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || stack.length === 0) return;
    const top = stack[stack.length - 1];
    e.preventDefault();
    e.stopPropagation();
    top.handler.current();
  });
}

/** Register an Escape handler; the most recently mounted active layer wins. */
export function useEscape(handler: Handler, active = true) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return;
    install();
    const id = ++nextId;
    stack.push({ id, handler: ref });
    return () => {
      const i = stack.findIndex((s) => s.id === id);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [active]);
}
