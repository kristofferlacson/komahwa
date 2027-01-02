/**
 * Development database: real PostgreSQL binaries from the `embedded-postgres` package,
 * with the data kept in <root>/.data/pg. Start it with `npm run db`; it runs until it is stopped.
 *
 * - First run: creates the cluster and the database named in DATABASE_URL.
 * - Ctrl+C (SIGINT) or SIGTERM: asks PostgreSQL for a clean "fast" shutdown.
 * - After an unclean kill: a PostgreSQL that is still running on the data folder is stopped
 *   first, a stale postmaster.pid is removed, and (on Windows) server processes that outlived
 *   their killed PostgreSQL are ended, so the next start always works.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { isLocalDatabase } from '../src/connection.ts';
import { dataDir, loadDotEnv } from '../src/paths.ts';

loadDotEnv();

const url = new URL(process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:5433/panel');
const settings = {
  host: '127.0.0.1',
  port: Number(url.port || 5433),
  user: decodeURIComponent(url.username || 'postgres'),
  password: decodeURIComponent(url.password || 'postgres'),
  database: decodeURIComponent(url.pathname.replace(/^\//, '') || 'panel'),
  dir: path.join(dataDir(), 'pg'),
};

const log = (message: string) => console.log(`[db] ${message}`);

if (!isLocalDatabase(url.href)) {
  log(`The database is at ${url.hostname}, so there is none to start on this computer.`);
  // `npm run dev` stops everything as soon as one of its programs ends, so this one stays.
  setInterval(() => {}, 2 ** 31 - 1);
  await new Promise(() => {});
}

/** Path of pg_ctl inside the platform package that embedded-postgres installed. */
async function findPgCtl(): Promise<string> {
  const platform = os.platform() === 'win32' ? 'windows' : os.platform();
  const binaries = (await import(`@embedded-postgres/${platform}-${os.arch()}`)) as { pg_ctl: string };
  return binaries.pg_ctl;
}

function run(command: string, args: string[]): Promise<{ code: number; output: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let output = '';
    child.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (output += chunk.toString()));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? 1, output: output.trim() }));
  });
}

const pgCtl = await findPgCtl();
let stopping: Promise<void> | null = null;

/** Clean shutdown: PostgreSQL finishes its checkpoint, so the next start needs no recovery. */
function stopCleanly(): Promise<void> {
  stopping ??= run(pgCtl, ['stop', '-D', settings.dir, '-m', 'fast', '-w', '-t', '30']).then(({ code, output }) => {
    // Ctrl+C also reaches PostgreSQL directly, so it may already be gone when pg_ctl looks.
    if (code !== 0 && !/not running|does not exist/i.test(output)) log(`pg_ctl stop: ${output}`);
  });
  return stopping;
}

class DevPostgres extends EmbeddedPostgres {
  /**
   * embedded-postgres stops with `taskkill /f` on Windows, which is a crash as far as PostgreSQL
   * is concerned. Its exit hook calls stop(), so overriding it makes every exit path clean.
   */
  override stop(): Promise<void> {
    return stopCleanly();
  }

  /** The postgres child process that start() spawned. */
  get child(): ChildProcess | undefined {
    return Reflect.get(this, 'process') as ChildProcess | undefined;
  }
}

const postgres = new DevPostgres({
  databaseDir: settings.dir,
  port: settings.port,
  user: settings.user,
  password: settings.password,
  authMethod: 'scram-sha-256',
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  postgresFlags: ['-h', settings.host],
  onLog: (message) => {
    const text = message.trim();
    if (text) console.log(text);
  },
  onError: (error) => console.error(error),
});

interface ServerProcess {
  ProcessId: number;
  ParentProcessId: number;
  CommandLine: string | null;
}

/** Every postgres.exe on this machine, and the process ids that own a listener on our port. */
async function lookForServerProcesses(): Promise<{ procs: ServerProcess[]; owners: number[] }> {
  const script = [
    `$p = @(Get-CimInstance Win32_Process -Filter "Name='postgres.exe'" | Select-Object ProcessId,ParentProcessId,CommandLine)`,
    `$o = @(Get-NetTCPConnection -State Listen -LocalPort ${settings.port} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess)`,
    '@{ procs = $p; owners = $o } | ConvertTo-Json -Compress -Depth 3',
  ].join('; ');
  const { code, output } = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script]);
  if (code !== 0) throw new Error(output);
  const found = JSON.parse(output) as { procs?: ServerProcess[] | null; owners?: number[] | null };
  return { procs: found.procs ?? [], owners: found.owners ?? [] };
}

/**
 * Windows only. When PostgreSQL's main process is killed outright (which is what `npm run dev`
 * does to this script when one of its other programs fails), its helper processes can outlive it.
 * They keep the database's shared memory and its port, so a new PostgreSQL refuses to start with
 * "pre-existing shared memory block is still in use". Without their main process they can do no
 * work, so they are ended here. Whatever they had not finished is replayed from the write-ahead
 * log on the next start, the same as after a power cut.
 *
 * Only this data folder's leftovers are touched: helper processes of this project's own
 * PostgreSQL whose main process is gone, where that main process is the one named in the stale
 * postmaster.pid or the one still listed as owner of our port.
 */
async function endOrphanedServerProcesses(stalePostmasterPid: number | null): Promise<void> {
  if (process.platform !== 'win32') return;

  const ours = path.join(path.dirname(pgCtl), 'postgres.exe').replace(/\\/g, '/').toLowerCase();
  const orphans = async (): Promise<number[]> => {
    const { procs, owners } = await lookForServerProcesses();
    const alive = new Set(procs.map((proc) => proc.ProcessId));
    // A main process that is still running is not our business here: pg_ctl dealt with ours above.
    const gone = new Set([stalePostmasterPid, ...owners].filter((pid): pid is number => pid !== null && !alive.has(pid)));
    return procs
      .filter((proc) => gone.has(proc.ParentProcessId))
      .filter((proc) => {
        const command = (proc.CommandLine ?? '').replace(/\\/g, '/').toLowerCase();
        return command.includes(ours) && command.includes('--forkchild');
      })
      .map((proc) => proc.ProcessId);
  };

  let left: number[];
  try {
    left = await orphans();
  } catch (error) {
    log(`Could not check for leftover PostgreSQL processes: ${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  if (left.length === 0) return;

  log(`Ending ${left.length} PostgreSQL process${left.length === 1 ? '' : 'es'} left over from a run that was cut short (${left.join(', ')}).`);
  for (const pid of left) await run('taskkill', ['/PID', String(pid), '/F']);

  // Windows frees the shared memory and the port a moment after the last process is gone.
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    if ((await orphans().catch(() => [])).length === 0) return;
  }
  throw new Error(`PostgreSQL processes from an earlier run could not be ended: ${left.join(', ')}. End them in Task Manager (postgres.exe) and start again.`);
}

/** Deals with whatever an earlier, unclean exit left behind in the data folder. */
async function recoverFromUncleanExit(): Promise<void> {
  const pidFile = path.join(settings.dir, 'postmaster.pid');
  let stalePostmasterPid: number | null = null;

  if (fs.existsSync(pidFile)) {
    // The first line of postmaster.pid is the main process's id.
    const firstLine = Number(fs.readFileSync(pidFile, 'utf8').split(/\r?\n/)[0]);
    stalePostmasterPid = Number.isInteger(firstLine) && firstLine > 0 ? firstLine : null;

    const status = await run(pgCtl, ['status', '-D', settings.dir]);
    if (status.code === 0) {
      log('A PostgreSQL from an earlier run is still using the data folder. Stopping it first.');
      const stop = await run(pgCtl, ['stop', '-D', settings.dir, '-m', 'fast', '-w', '-t', '30']);
      if (stop.code !== 0) throw new Error(`Could not stop the earlier PostgreSQL: ${stop.output}`);
    }
    if (fs.existsSync(pidFile)) {
      log('Removing a stale postmaster.pid left by an unclean shutdown.');
      fs.rmSync(pidFile, { force: true });
    }
  }

  await endOrphanedServerProcesses(stalePostmasterPid);
}

async function ensureDatabase(): Promise<void> {
  const client = postgres.getPgClient('postgres', settings.host);
  await client.connect();
  try {
    const found = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [settings.database]);
    if (found.rowCount) return;
    await client.query(`CREATE DATABASE ${client.escapeIdentifier(settings.database)}`);
    log(`Created database "${settings.database}".`);
  } catch (error) {
    // 42P04: something else (for example `prisma db push`) created it in the same moment.
    if ((error as { code?: string }).code !== '42P04') throw error;
  } finally {
    await client.end();
  }
}

/**
 * Ends with a failure code by letting Node run out of work instead of calling process.exit():
 * the exit hook of embedded-postgres is asynchronous and prints a warning when it is cut short.
 * The timer only matters if something unexpected keeps the process alive.
 */
function exitWithFailure(): void {
  process.exitCode = 1;
  setTimeout(() => process.exit(1), 5_000).unref();
}

function reportExit(code: number | null): void {
  if (stopping) {
    log('PostgreSQL stopped.');
    return;
  }
  console.error(`[db] PostgreSQL exited unexpectedly (code ${code ?? 'unknown'}).`);
  exitWithFailure();
}

try {
  if (!fs.existsSync(path.join(settings.dir, 'PG_VERSION'))) {
    log(`First run: creating the database cluster in ${settings.dir}`);
    fs.mkdirSync(settings.dir, { recursive: true });
    await postgres.initialise();
  }
  await recoverFromUncleanExit();
  await postgres.start();
  await ensureDatabase();
  postgres.child?.on('exit', reportExit);
  log(`PostgreSQL is ready on ${settings.host}:${settings.port}, database "${settings.database}". Press Ctrl+C to stop.`);
} catch (error) {
  console.error(
    `[db] PostgreSQL did not start. Check that port ${settings.port} is free and that ${settings.dir} is writable.`,
    error ?? '',
  );
  await stopCleanly();
  exitWithFailure();
}
