// Copied from Hina (packages/contract/src/index.ts, contract 1), which has no
// published package. Types, and the one error class Hina recognises by shape.
/**
 * Hina module contract v1 (draft). Types only; the prose spec is docs/module-contract.md.
 * Structural types are used on purpose so this package has no runtime dependencies.
 */

export const CONTRACT_VERSION = '1' as const;

/**
 * Throw this (or any object with `hinaProblem: true`, a 4xx `status` and a `code`) from a route or tool to answer with a
 * problem+json response that carries your status, code and detail. Anything else a module throws becomes a generic 500 so
 * internals never leak. Only 4xx are honoured: a 5xx is always generic.
 */
export class ProblemError extends Error {
  readonly hinaProblem = true as const;
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail?: string,
    readonly title?: string,
    /** Extra members for the problem document (for example `{ errors: [{ field: 'displayName', message: 'too long' }] }`). */
    readonly extensions?: Readonly<Record<string, unknown>>,
  ) {
    super(detail ?? title ?? code);
  }
}

export type ModuleKind = 'module' | 'bundle';
export type Capability = 'jobs' | 'files' | 'redis' | 'ai' | 'realtime' | 'scheduler' | 'desktop' | 'alerts';
export type ToolEffect = 'read' | 'write';
/** auto: harmless (a write done at once, so it must have an undo); confirm: user says yes first; secure: read-back plus extra check; blocked: never from the brain. */
export type RiskTier = 'auto' | 'confirm' | 'secure' | 'blocked';

export interface ToolDeclaration {
  /** `<module-id>.<verb>_<noun>` */
  readonly name: string;
  readonly description: string;
  readonly effect: ToolEffect;
  readonly risk: RiskTier;
  readonly undoable?: boolean;
  readonly requires?: readonly 'desktop'[];
  /** JSON Schema. Never contains userId or workspaceId. */
  readonly input: Record<string, unknown>;
  /** Sample utterances used to test the brain's routing (at least 3). */
  readonly examples?: readonly string[];
}

export interface ModuleManifest {
  readonly contract: typeof CONTRACT_VERSION;
  /** Lowercase letters and digits only; also the DB schema name, route prefix and tool-name prefix. */
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly version: string;
  readonly kind: ModuleKind;
  readonly engines: { readonly hina: string };
  readonly server: { readonly entry: string };
  readonly database?: {
    readonly schema: string;
    readonly migrations: string;
    readonly sharedTables?: readonly string[];
  };
  readonly requires?: readonly Capability[];
  readonly config?: readonly {
    readonly key: string;
    readonly required: boolean;
    readonly secret?: boolean;
    readonly description?: string;
  }[];
  readonly tools?: readonly ToolDeclaration[];
  /** Moves an existing standalone account into this module (`hina module import`). */
  readonly import?: { readonly entry: string };
  /** Standalone products that may "Sign in with Hina". Ids are the module id or start with `<id>-`. */
  readonly clients?: readonly { readonly id: string; readonly name: string; readonly redirectUris: readonly string[] }[];
  readonly web?: {
    readonly entry: string;
    /** `full`: the shell gives the screens the whole content width instead of a reading column. */
    readonly layout?: 'default' | 'full';
    readonly basePath: string;
    readonly nav: readonly { readonly label: string; readonly path: string; readonly icon?: string }[];
  };
  readonly standalone: { readonly supported: boolean; readonly port?: number };
  readonly children?: readonly string[];
}

/** The only source of identity inside a module. Never read these from a request body, query or tool input. */
export interface AuthInfo {
  readonly userId: string;
  readonly workspaceId: string;
  readonly roles: readonly string[];
  /** What the person called themselves, for greetings. Absent in development and test identities: never identify anyone by it. */
  readonly displayName?: string;
}

export interface Logger {
  info(message: string, fields?: Record<string, unknown>): void;
  warn(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
  child(fields: Record<string, unknown>): Logger;
}

export interface JobsApi {
  /** Run `handler` on a 5-field cron schedule (minute hour day month weekday). */
  schedule(name: string, cron: string, handler: () => Promise<void>): void;
  /** Register the handler that runs jobs queued under `name`. */
  handle(name: string, handler: (payload: unknown) => Promise<void>): void;
  enqueue(name: string, payload: unknown): Promise<void>;
}

export interface Alert {
  /** The module's own name for it; setting the same key again replaces it. */
  readonly key: string;
  /** reminder and alarm come back when ignored; timer rings once; news is only told. Reminders and news are silent at night. */
  readonly kind: 'reminder' | 'alarm' | 'timer' | 'news';
  readonly title: string;
  /** What Hina says aloud; the title unless given. */
  readonly say?: string;
  readonly at: Date;
  readonly repeat?: 'daily' | 'weekdays' | 'weekly';
}
/** done: it is dealt with; stop: heard, but still open; later: again in a while. */
export type AlertAnswer = 'done' | 'stop' | 'later';
export interface AlertState {
  readonly key: string;
  readonly kind: Alert['kind'];
  /** When it rings next. */
  readonly at: Date;
  readonly ended: boolean;
  readonly rangAt?: Date;
}

/** Reaching the person at a moment, also with every window closed and Hina asleep. Declare `requires: ['alerts']`. */
export interface AlertsApi {
  set(auth: AuthInfo, alert: Alert): Promise<void>;
  /** Ring this one again at `at`. False when there is no such alert. */
  later(auth: AuthInfo, key: string, at: Date): Promise<boolean>;
  cancel(auth: AuthInfo, key: string): Promise<void>;
  list(auth: AuthInfo): Promise<AlertState[]>;
  /** The person answered "done". Runs in their workspace. */
  onDone(handler: (auth: AuthInfo, key: string) => Promise<void>): void;
}

export interface FilesApi {
  put(key: string, data: Uint8Array, contentType?: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
}

/** Client for the shared Python AI service, scoped to `/ai/<module-id>/...`. */
export interface AiApi {
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface SqlResult<R = Record<string, unknown>> {
  readonly rows: R[];
  readonly rowCount: number | null;
}

export interface SqlClient {
  query<R = Record<string, unknown>>(text: string, params?: readonly unknown[]): Promise<SqlResult<R>>;
}

/** A pool bound to this module's own database role. ORMs build their adapter from it (`new PrismaPg(db.pool)`). */
export interface SqlPool extends SqlClient {
  connect(): Promise<SqlClient & { release(): void }>;
}

/**
 * The module's database access. The role behind it can only see this module's schema, and row-level security
 * (installed by the host on every user table) limits every query to the workspace passed to `withWorkspace`.
 */
export interface ModuleDb {
  readonly schema: string;
  readonly pool: SqlPool;
  /**
   * For ORMs that insist on their own `pg` copy (Prisma's adapter checks `instanceof Pool`): pass your `pg.Pool` class and get
   * a pool of that class, bound to this module's role and workspace-aware like `pool`. The host closes it on unmount.
   * `new PrismaPg(ctx.db.createPool(pg.Pool), { schema: ctx.db.schema })`
   */
  createPool<P>(PoolClass: new (config: Record<string, unknown>) => P): P;
  /**
   * For jobs, which run outside any request: calls `fn` once per workspace, one after another, with that workspace set, so
   * `pool` and `createPool` queries inside `fn` see only that workspace's rows. A failure in one workspace is logged and the
   * rest still run.
   */
  forEachWorkspace(fn: (workspaceId: string) => Promise<void>): Promise<void>;
  /** Runs `fn` in one transaction scoped to the caller's workspace. Queries outside it see no user rows. */
  withWorkspace<T>(auth: AuthInfo, fn: (client: SqlClient) => Promise<T>): Promise<T>;
}

/** How a bundle reaches the apps it groups: through their read tools only (docs/module-contract.md, section 10). */
export interface ChildrenApi {
  /** The children that are installed and on, in the manifest's order, with the read tools each offers. */
  list(): { readonly id: string; readonly name: string; readonly tools: readonly string[] }[];
  /** Runs a child's read tool as the signed-in person. Rejects when the tool is not a child's, fails or is too slow (5 seconds unless given). */
  read(auth: AuthInfo, tool: string, input?: unknown, opts?: { readonly timeoutMs?: number }): Promise<{ readonly data: unknown; readonly untrusted?: readonly string[] }>;
}

/** Everything is injected. Modules never read process.env or open their own DB pool. */
export interface ModuleContext {
  readonly moduleId: string;
  readonly config: Readonly<Record<string, string | undefined>>;
  readonly logger: Logger;
  readonly db: ModuleDb;
  /** Reads the identity the host attached to the request. Throws a 401 problem when there is none. */
  readonly auth: { getAuth(req: unknown): AuthInfo };
  readonly jobs: JobsApi;
  readonly files: FilesApi;
  readonly alerts: AlertsApi;
  readonly ai: AiApi;
  readonly clock: () => Date;
  readonly random: () => number;
  /** Only on the owner's PC: start this module's own app with something to launch. Declare `requires: ['desktop']`. */
  readonly desktop?: {
    /** Has this app told Hina where it is? Check before proposing a launch. */
    ready(): Promise<boolean>;
    open(opts: { launch: string }): Promise<void>;
  };
  /** Bundles only. */
  readonly children?: ChildrenApi;
}

export interface ToolCall<I = unknown> {
  readonly auth: AuthInfo;
  readonly input: I;
}

export interface ReadTool {
  readonly effect: 'read';
  run(call: ToolCall): Promise<{ readonly data: unknown; readonly untrusted?: readonly string[] }>;
}

/**
 * Writes are two-phase and the host owns the steps: it stores the proposal, binds it to the user and workspace,
 * expires it, makes `confirm` idempotent and logs both phases. The module only supplies the code-built
 * description and the write itself.
 */
export interface WriteTool {
  readonly effect: 'write';
  /** Validate against the user's data and describe exactly what Confirm will do. Writes nothing. */
  propose(call: ToolCall): Promise<{ readonly description: string; readonly prepared?: unknown }>;
  /** Do the write once. `prepared` is whatever `propose` returned. */
  confirm(call: ToolCall & { readonly prepared?: unknown }): Promise<{ readonly result: unknown; readonly undoToken?: string }>;
  undo?(call: { readonly auth: AuthInfo; readonly undoToken: string }): Promise<void>;
}

export type ToolImplementation = ReadTool | WriteTool;

/** What a module shows on Hina's home. Short and cheap: it is read every time the home opens. */
export interface Overview {
  /** One line, such as "12 games in your backlog". At most 120 characters. */
  readonly headline: string;
  /** Up to 5 rows, most useful first. */
  readonly items?: readonly { readonly title: string; readonly detail?: string }[];
  /** Up to 3 things that need the person, such as "2 new episodes". */
  readonly attention?: readonly string[];
  /** Up to 3 buttons on Hina's full view; `say` is the sentence sent to Hina when one is pressed. */
  readonly actions?: readonly { readonly label: string; readonly say: string }[];
  /** One line Hina may say when the pointer rests on her. */
  readonly remark?: string;
}

/** Minimal Express-compatible handler so this package needs no express dependency. */
export type RequestHandlerLike = (req: never, res: never, next: never) => unknown;

export interface HinaModule {
  /** Mounted at `/m/<id>` by the host; at `/` when standalone. An Express Router. */
  readonly router: RequestHandlerLike;
  /** Keyed by declared tool name. Must match the manifest exactly. */
  readonly tools: Readonly<Record<string, ToolImplementation>>;
  /** Optional. Runs in the caller's workspace, like a read tool; writes nothing. */
  overview?(call: { readonly auth: AuthInfo }): Promise<Overview>;
  health(): Promise<{ readonly ok: boolean; readonly details?: Record<string, unknown> }>;
  onShutdown(): Promise<void>;
}

export type CreateModule = (ctx: ModuleContext) => HinaModule | Promise<HinaModule>;
