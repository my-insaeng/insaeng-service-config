import type { UsersSchemaInput } from "./users-schema.js";

export function UsersPage(props: { users: UsersSchemaInput }) {
  return (
    <ul>
      {Object.values(props.users).map((name) => (
        <li>{name}</li>
      ))}
    </ul>
  );
}
