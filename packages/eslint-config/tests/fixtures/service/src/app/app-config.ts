export interface AppConfig {
  port: number;
}

export function loadAppConfig(): AppConfig {
  return { port: 3000 };
}

export const defaultAppConfig: AppConfig = { port: 3000 };
