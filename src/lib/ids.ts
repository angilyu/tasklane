let counter = 0;

/** Numeric-looking ids, similar in spirit to API gids. */
export function newGid(): string {
  counter = (counter + 1) % 1000;
  const time = Date.now().toString();
  const rand = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, '0');
  return `${time}${counter.toString().padStart(3, '0')}${rand}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
