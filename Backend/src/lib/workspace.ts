// Which workspace the running request belongs to. New rows take their
// workspace_id from the app.workspace_id setting of the connection (the column
// default), so a pool only has to set it on each checkout. Hina's pool does
// that for a mounted module; this one does it standalone.
import { AsyncLocalStorage } from "node:async_hooks";
import pg from "pg";

const current = new AsyncLocalStorage<string>();

export const runInWorkspace = <T>(workspaceId: string, work: () => T): T =>
  current.run(workspaceId, work);

export const currentWorkspace = () => current.getStore();

export class WorkspacePool extends pg.Pool {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  connect(callback?: any): any {
    // Read now: a queued checkout is completed in somebody else's context.
    const workspace = currentWorkspace() ?? "";
    const set = (client: pg.PoolClient) =>
      client.query("select set_config('app.workspace_id', $1, false)", [workspace]);

    if (callback) {
      return super.connect((error, client, done) => {
        if (error || !client) return callback(error, client, done);
        set(client).then(
          () => callback(undefined, client, done),
          (failure: Error) => {
            done(failure);
            callback(failure, undefined, () => {});
          },
        );
      });
    }
    return super.connect().then(async (client) => {
      try {
        await set(client);
      } catch (failure) {
        client.release(failure as Error);
        throw failure;
      }
      return client;
    });
  }
}
