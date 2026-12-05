export class ProblemError extends Error {}

export function problemErrorHandler(error: Error) {
  return { title: error.message };
}
