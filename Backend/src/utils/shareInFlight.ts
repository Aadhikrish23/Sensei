const inFlight = new Map<string, Promise<unknown>>();

// Requests for the same work while it is running wait for its one result, so
// a double click does not pay for the AI twice.
export const shareInFlight = <T>(key: string, work: () => Promise<T>): Promise<T> => {
  const running = inFlight.get(key) as Promise<T> | undefined;
  if (running) return running;

  const started = work().finally(() => inFlight.delete(key));
  inFlight.set(key, started);
  return started;
};
