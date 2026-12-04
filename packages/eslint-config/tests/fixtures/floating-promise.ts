async function save(value: string): Promise<string> {
  return Promise.resolve(value);
}

export function handle(value: string): void {
  save(value);
}
