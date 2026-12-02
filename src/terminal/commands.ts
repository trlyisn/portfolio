/**
 * The hidden terminal's command set. Pure: takes a line and the current context,
 * returns output lines plus at most one effect for the UI to carry out.
 */

export type Role = 'guest' | 'user' | 'root';

export interface TermContext {
  role: Role;
  /** Navigable tiles, in the same order (and numbering) as the status bar. */
  tiles: { id: string; title: string }[];
  editing: boolean;
}

export type Effect =
  | { kind: 'login' }
  | { kind: 'logout' }
  | { kind: 'clear' }
  | { kind: 'close' }
  | { kind: 'jump'; id: string }
  | { kind: 'edit'; on: boolean };

export interface Result {
  lines: string[];
  effect?: Effect;
}

interface Command {
  name: string;
  usage: string;
  about: string;
  /** Only these roles see it in `help` and completion. Omitted = everyone. */
  roles?: Role[];
  run: (args: string[], ctx: TermContext) => Result;
}

const COMMANDS: Command[] = [
  {
    name: 'help',
    usage: 'help',
    about: 'list commands',
    run: (_a, ctx) => {
      const rows = listed(ctx.role);
      const w = Math.max(...rows.map((c) => c.usage.length));
      return { lines: rows.map((c) => `${c.usage.padEnd(w)}  ${c.about}`) };
    },
  },
  {
    name: 'ls',
    usage: 'ls',
    about: 'list sections',
    run: (_a, ctx) => ({ lines: ctx.tiles.length ? ctx.tiles.map((t, i) => `${i}  ${t.title}`) : ['(empty)'] }),
  },
  {
    name: 'open',
    usage: 'open <n|name>',
    about: 'jump to a section',
    run: (args, ctx) => {
      const q = args.join(' ').toLowerCase();
      if (!q) return { lines: ['usage: open <n|name>'] };
      const t = /^\d+$/.test(q)
        ? ctx.tiles[Number(q)]
        : (ctx.tiles.find((x) => x.title.toLowerCase() === q) ?? ctx.tiles.find((x) => x.title.toLowerCase().startsWith(q)));
      if (!t) return { lines: [`open: ${q}: no such section`] };
      return { lines: [], effect: { kind: 'jump', id: t.id } };
    },
  },
  {
    name: 'whoami',
    usage: 'whoami',
    about: 'show current user',
    run: (_a, ctx) => ({ lines: [ctx.role] }),
  },
  {
    name: 'sudo',
    usage: 'sudo login',
    about: 'sign in with github',
    run: (args, ctx) => {
      if (args[0] !== 'login' || args.length > 1) return { lines: ['usage: sudo login'] };
      if (ctx.role !== 'guest') return { lines: [`already signed in as ${ctx.role}`] };
      return { lines: ['redirecting to github…'], effect: { kind: 'login' } };
    },
  },
  {
    name: 'login',
    usage: 'login',
    about: '',
    roles: [],
    run: () => ({ lines: ['login: permission denied (try: sudo login)'] }),
  },
  {
    name: 'edit',
    usage: 'edit [on|off]',
    about: 'toggle edit mode',
    roles: ['root'],
    run: (args, ctx) => {
      if (ctx.role !== 'root') return { lines: ['edit: permission denied'] };
      const a = args[0];
      if (a && a !== 'on' && a !== 'off') return { lines: ['usage: edit [on|off]'] };
      const on = a ? a === 'on' : !ctx.editing;
      return { lines: [`edit mode ${on ? 'on' : 'off'}`], effect: { kind: 'edit', on } };
    },
  },
  {
    name: 'logout',
    usage: 'logout',
    about: 'sign out',
    roles: ['user', 'root'],
    run: (_a, ctx) => (ctx.role === 'guest' ? { lines: ['logout: not signed in'] } : { lines: ['signed out'], effect: { kind: 'logout' } }),
  },
  { name: 'clear', usage: 'clear', about: 'clear the screen', run: () => ({ lines: [], effect: { kind: 'clear' } }) },
  { name: 'exit', usage: 'exit', about: 'close the terminal', run: () => ({ lines: [], effect: { kind: 'close' } }) },
];

function listed(role: Role): Command[] {
  return COMMANDS.filter((c) => !c.roles || c.roles.includes(role));
}

export function run(input: string, ctx: TermContext): Result {
  const [name, ...args] = input.trim().split(/\s+/);
  if (!name) return { lines: [] };
  const cmd = COMMANDS.find((c) => c.name === name.toLowerCase());
  if (!cmd) return { lines: [`${name}: command not found (try: help)`] };
  return cmd.run(args, ctx);
}

/** Tab completion: the completed line, or the input unchanged when there is no single match. */
export function complete(input: string, ctx: TermContext): string {
  const m = /^(\S*)(?:\s+(.*))?$/.exec(input.trimStart());
  if (!m) return input;
  const [, head, arg] = m;
  const pick = (opts: string[], prefix: string) => {
    const hits = opts.filter((o) => o.toLowerCase().startsWith(prefix.toLowerCase()));
    return hits.length === 1 ? hits[0] : undefined;
  };
  if (arg === undefined) {
    const hit = pick(listed(ctx.role).map((c) => c.name), head);
    return hit ? `${hit} ` : input;
  }
  const argOpts: Record<string, string[]> = {
    sudo: ['login'],
    open: ctx.tiles.map((t) => t.title),
    edit: ctx.role === 'root' ? ['on', 'off'] : [],
  };
  const hit = pick(argOpts[head.toLowerCase()] ?? [], arg);
  return hit ? `${head} ${hit}` : input;
}
