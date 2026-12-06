import { basename } from "node:path";
import type { ESLint, Rule } from "eslint";
import { defineConfig } from "eslint/config";

export const appSuffixes = {
  route: "Route",
  schema: "Schema",
  middleware: "Middleware",
  "error-handler": "ErrorHandler",
  server: "Server",
  runner: "Runner",
  config: "Config",
  command: "Command",
} as const;

const suffixes = {
  source: "Source",
  repo: "Repo",
  "use-case": "UseCase",
  ...appSuffixes,
} as const;

type Kind = keyof typeof suffixes;

const classSuffixes: Record<Kind, string> = {
  ...suffixes,
  "use-case": "UseCaseImpl",
};

const classOnlyKinds = new Set<string>([
  "source",
  "repo",
  "use-case",
  "route",
  "server",
  "runner",
  "config",
  "command",
]);

const kindPattern = new RegExp(`-(${Object.keys(suffixes).join("|")})\\.ts$`);

const repoInterfacePattern =
  /[\\/]src[\\/]domain[\\/][^\\/]+[\\/][^\\/]+-repo\.ts$/;

type ExportNode = Extract<Rule.Node, { type: "ExportNamedDeclaration" }>;
type ClassNode = Extract<Rule.Node, { type: "ClassDeclaration" }>;

interface Exported {
  name: string;
  node: { type: string };
}

function kindOf(filename: string) {
  return kindPattern.exec(basename(filename))?.[1] as Kind | undefined;
}

function classOnlyKindOf(filename: string) {
  const kind = kindOf(filename);
  return kind !== undefined &&
    classOnlyKinds.has(kind) &&
    !repoInterfacePattern.test(filename)
    ? kind
    : undefined;
}

function nameOf(node: { type: string; name?: string; value?: unknown }) {
  return node.type === "Identifier" ? (node.name ?? "") : String(node.value);
}

function exportsOf(context: Rule.RuleContext, node: ExportNode): Exported[] {
  const { declaration } = node;
  if (
    declaration?.type === "FunctionDeclaration" ||
    declaration?.type === "ClassDeclaration"
  ) {
    return [{ name: declaration.id.name, node: declaration }];
  }
  if (declaration?.type === "VariableDeclaration") {
    return context.sourceCode
      .getDeclaredVariables(declaration)
      .flatMap((variable) =>
        variable.defs.slice(0, 1).map((definition) => ({
          name: variable.name,
          node: definition.node,
        })),
      );
  }
  if (declaration != null || node.source != null) {
    return [];
  }
  const scope = context.sourceCode.getScope(node);
  return node.specifiers.flatMap((specifier) =>
    (scope.set.get(nameOf(specifier.local))?.defs.slice(0, 1) ?? []).map(
      (definition) => ({
        name: nameOf(specifier.exported),
        node: definition.node,
      }),
    ),
  );
}

function isClass(node: { type: string }): node is ClassNode {
  return node.type === "ClassDeclaration";
}

function isFunction(node: { type: string; init?: { type: string } | null }) {
  return (
    node.type === "FunctionDeclaration" ||
    node.init?.type === "ArrowFunctionExpression" ||
    node.init?.type === "FunctionExpression"
  );
}

function isErrorClass(node: ClassNode) {
  const { superClass } = node;
  const parent =
    superClass?.type === "MemberExpression" ? superClass.property : superClass;
  return (
    parent?.type === "Identifier" && /(Error|Exception)$/.test(parent.name)
  );
}

function implementsInterface(node: ClassNode) {
  return ((node as { implements?: unknown[] }).implements?.length ?? 0) > 0;
}

function exportRule(
  description: string,
  message: string,
  kindFor: (filename: string) => Kind | undefined,
  problem: (exported: Exported, kind: Kind) => Record<string, string> | false,
): Rule.RuleModule {
  return {
    meta: {
      type: "problem",
      docs: { description },
      messages: { message },
      schema: [],
    },
    create(context) {
      const kind = kindFor(context.filename);
      if (kind === undefined) {
        return {};
      }
      return {
        ExportNamedDeclaration(node) {
          for (const exported of exportsOf(context, node)) {
            const data = problem(exported, kind);
            if (data !== false) {
              context.report({
                node,
                messageId: "message",
                data: { name: exported.name, kind, ...data },
              });
            }
          }
        },
      };
    },
  };
}

export const exportSuffixRule = exportRule(
  "Require functions, constants and classes exported from suffixed files to end with the kind's suffix",
  "{{name}} is exported from a -{{kind}} file; end its name with {{suffix}}.",
  kindOf,
  ({ name, node }, kind) => {
    if (isClass(node)) {
      return (
        !isErrorClass(node) &&
        !name.endsWith(classSuffixes[kind]) && { suffix: classSuffixes[kind] }
      );
    }
    return (
      (node.type === "FunctionDeclaration" ||
        node.type === "VariableDeclarator") &&
      !name.endsWith(suffixes[kind]) && { suffix: suffixes[kind] }
    );
  },
);

export const classExportsRule = exportRule(
  "Forbid exported functions in files whose kind is a class",
  "{{name}} is a function exported from a -{{kind}} file; export a class implementing an interface.",
  classOnlyKindOf,
  ({ node }) => isFunction(node) && {},
);

export const classImplementsRule = exportRule(
  "Require exported classes in files whose kind is a class to implement an interface",
  "{{name}} is exported from a -{{kind}} file; add an implements clause naming its interface.",
  classOnlyKindOf,
  ({ node }) =>
    isClass(node) && !isErrorClass(node) && !implementsInterface(node) && {},
);

function isTypeOnly(node: object) {
  return (node as { exportKind?: string }).exportKind === "type";
}

function isTypeDeclaration(node: { type: string }) {
  return /^TS(Interface|TypeAlias)Declaration$/.test(node.type);
}

function isTypeImport(definition: { node: object; parent?: object | null }) {
  return [definition.node, definition.parent].some(
    (node) => (node as { importKind?: string } | null)?.importKind === "type",
  );
}

export const repoInterfaceExportsRule: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description: "Allow only types and interfaces in repo interface files",
    },
    messages: {
      value: "Repo interface files export only types and interfaces.",
    },
    schema: [],
  },
  create(context) {
    if (!repoInterfacePattern.test(context.filename)) {
      return {};
    }

    function report(node: Rule.Node) {
      context.report({ node, messageId: "value" });
    }

    return {
      ExportNamedDeclaration(node) {
        if (isTypeOnly(node)) {
          return;
        }
        if (node.declaration != null) {
          if (!isTypeDeclaration(node.declaration)) {
            report(node);
          }
          return;
        }
        const scope = context.sourceCode.getScope(node);
        for (const specifier of node.specifiers) {
          const definition = scope.set.get(nameOf(specifier.local))?.defs[0];
          const typeOnly =
            isTypeOnly(specifier) ||
            (node.source == null &&
              ((definition !== undefined &&
                isTypeDeclaration(definition.node)) ||
                (definition?.type === "ImportBinding" &&
                  isTypeImport(definition))));
          if (!typeOnly) {
            report(node);
          }
        }
      },
      ExportDefaultDeclaration: report,
      ExportAllDeclaration(node) {
        if (!isTypeOnly(node)) {
          report(node);
        }
      },
    };
  },
};

export const namingRules = {
  "export-suffix": exportSuffixRule,
  "class-exports": classExportsRule,
  "class-implements": classImplementsRule,
  "repo-interface-exports": repoInterfaceExportsRule,
};

export function naming(plugin: ESLint.Plugin) {
  return defineConfig({
    name: "insaeng/naming",
    files: Object.keys(suffixes).map((kind) => `**/src/**/*-${kind}.ts`),
    plugins: { insaeng: plugin },
    rules: {
      "insaeng/export-suffix": "error",
      "insaeng/class-exports": "error",
      "insaeng/class-implements": "error",
      "insaeng/repo-interface-exports": "error",
    },
  });
}
