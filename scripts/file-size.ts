export const MAX_TOKENS = 5_000;

const BYTES_PER_TOKEN = 4;

// Nobody edits these by hand, so nobody can split them.
const GENERATED = [/(^|\/)package-lock\.json$/, /^drizzle\//];

export type SizedFile = { path: string; bytes: number };

export function estimateTokens(bytes: number) {
  return Math.ceil(bytes / BYTES_PER_TOKEN);
}

export function findOversizedFiles(files: SizedFile[]) {
  return files.filter(
    ({ path, bytes }) =>
      estimateTokens(bytes) > MAX_TOKENS &&
      !GENERATED.some((pattern) => pattern.test(path))
  );
}

export function splitAdvice(path: string) {
  if (/\.test\.tsx?$/.test(path)) {
    return "Split by behaviour: one test file per top-level `describe`. Move shared setup into a fixture file next to the tests.";
  }
  if (path.startsWith("app/routes/")) {
    return "Keep the loader, the action and the page layout in the route file. Move each section of the page (a tab, dialog, form or table) into its own component in `app/components/`, and move business logic into `app/modules/` or `app/lib/`.";
  }
  if (path.startsWith("app/modules/")) {
    return "Split the implementation into files in the module's `lib/`, one per concept. Keep the entry point's exports the same, so no caller changes. Read `app/modules/README.md` first.";
  }
  if (path.startsWith("app/lib/")) {
    return "This file probably holds a whole concept: consider making it a deep module in `app/modules/`, with a small entry point and the rest in `lib/`. Read `app/modules/README.md` first.";
  }
  if (/\.mdx?$/.test(path)) {
    return "Split by topic: keep an overview here, and link to one file per topic.";
  }
  return "Find the groups of functions or data that change together, and give each group its own file, named after what it does.";
}

export function formatReport(files: SizedFile[]) {
  const limit = MAX_TOKENS.toLocaleString("en-US");
  const details = files.map(({ path, bytes }) => {
    const tokens = estimateTokens(bytes).toLocaleString("en-US");
    return `  ${path} (about ${tokens} tokens)\n    ${splitAdvice(path)}`;
  });

  return `Commit blocked: these staged files are over ${limit} tokens (bytes / ${BYTES_PER_TOKEN}).

${details.join("\n\n")}

How to split a file:
  1. List what the file is responsible for. Each responsibility is a candidate file.
  2. Move one responsibility at a time, with its types and helpers. Do not change behaviour while you move code.
  3. Name each new file after what it holds, never \`utils2\` or \`part-2\`.
  4. Import from the new file directly. Do not leave a barrel file that re-exports everything.
  5. Run \`npm run check\`, stage every file you touched, and commit again.

Do not get under the limit by deleting comments or tests or by compressing code, and do not skip this hook with --no-verify. If the file cannot be split sensibly, stop and ask the user.`;
}
