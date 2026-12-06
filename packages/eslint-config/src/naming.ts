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
  "use-case-impl": "UseCaseImpl",
  "use-case": "UseCase",
  ...appSuffixes,
} as const;

type Kind = keyof typeof suffixes;

const kindPattern = new RegExp(`-(${Object.keys(suffixes).join("|")})\\.ts$`);

function nameOf(node: { type: string; name?: string; value?: unknown }) {
  return node.type === "Identifier" ? (node.name ?? "") : String(node.value);
}

export const exportSuffixRule: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Require values exported from suffixed source, repo, use-case, use-case-impl and app files to end with the matching suffix",
    },
    messages: {
      suffix:
        "{{name}} is exported from a -{{kind}} file; end its name with {{suffix}}.",
    },
    schema: [],
  },
  create(context) {
    const kind = kindPattern.exec(basename(context.filename))?.[1] as
      Kind | undefined;
    if (kind === undefined) {
      return {};
    }
    const suffix = suffixes[kind];

    function check(node: Rule.Node, name: string) {
      if (!name.endsWith(suffix)) {
        context.report({
          node,
          messageId: "suffix",
          data: { name, kind, suffix },
        });
      }
    }

    return {
      ExportNamedDeclaration(node) {
        const { declaration } = node;
        if (declaration?.type === "FunctionDeclaration") {
          check(node, declaration.id.name);
          return;
        }
        if (declaration?.type === "VariableDeclaration") {
          for (const variable of context.sourceCode.getDeclaredVariables(
            declaration,
          )) {
            check(node, variable.name);
          }
          return;
        }
        if (declaration !== null && declaration !== undefined) {
          return;
        }
        if (node.source !== null && node.source !== undefined) {
          return;
        }
        const scope = context.sourceCode.getScope(node);
        for (const specifier of node.specifiers) {
          const variable = scope.set.get(nameOf(specifier.local));
          const definition = variable?.defs[0]?.type;
          if (definition === "Variable" || definition === "FunctionName") {
            check(node, nameOf(specifier.exported));
          }
        }
      },
    };
  },
};

export function naming(plugin: ESLint.Plugin) {
  return defineConfig({
    name: "insaeng/naming",
    files: Object.keys(suffixes).map((kind) => `**/src/**/*-${kind}.ts`),
    plugins: { insaeng: plugin },
    rules: {
      "insaeng/export-suffix": "error",
    },
  });
}
