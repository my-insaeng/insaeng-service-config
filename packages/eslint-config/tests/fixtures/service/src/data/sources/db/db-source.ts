export interface DbSourceOptions {
  url: string;
}

export type DbRow = Record<string, unknown>;

export class DbSourceError extends Error {}

export function createDbSource(options: DbSourceOptions) {
  return { url: options.url };
}

export async function queryDbSource(): Promise<DbRow[]> {
  return Promise.resolve([]);
}

const closeDbSource = () => undefined;

export { closeDbSource };
