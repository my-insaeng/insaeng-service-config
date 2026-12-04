export interface User {
  readonly id: string;
  readonly name: string;
}

export async function greet(load: () => Promise<User>): Promise<string> {
  const user = await load();
  return `Hello, ${user.name}`;
}
