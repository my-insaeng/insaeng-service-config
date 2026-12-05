export async function runMigration(): Promise<void> {
  return Promise.resolve();
}

export const migrationCount = 1;

export const { migrationTable, migrationSource } = {
  migrationTable: "pgmigrations",
  migrationSource: "migrations",
};

function resetMigrations() {
  return undefined;
}

export { resetMigrations, resetMigrations as resetMigrationSource };
