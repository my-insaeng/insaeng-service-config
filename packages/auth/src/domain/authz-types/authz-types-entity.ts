export type AuthzType =
  | { kind: "string" }
  | { kind: "long" }
  | { kind: "boolean" }
  | { kind: "set"; element: AuthzType }
  | { kind: "record"; attributes: AuthzAttribute[] }
  | { kind: "entity"; name: string }
  | { kind: "extension"; name: string };

export interface AuthzAttribute {
  name: string;
  type: AuthzType;
  required: boolean;
}

export interface AuthzEntityType {
  name: string;
  attributes: AuthzAttribute[];
}

export interface AuthzNamespace {
  name: string;
  entityTypes: AuthzEntityType[];
  actions: string[];
}

export interface AuthzSchema {
  namespaces: AuthzNamespace[];
}
