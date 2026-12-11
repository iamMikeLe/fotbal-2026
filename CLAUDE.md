# fotbal-2026

A React 19 + Vite single-page app for organising casual football sessions: players sign up through a
public session link; the admin manages sessions and player debts. React Query, axios, Tailwind 4 + daisyUI; data from the
server-strapi API (`VITE_STRAPI_URL`, see `.env.example`); deployed to Vercel.

## Commands

- `npm ci` - install dependencies
- `npm run dev` - run the app locally (copy `.env.example` to `.env` and point it at a local Strapi)
- `npm run lint`, `npm run build` (runs `tsc -b`, then `vite build`) - the individual checks
- `npm test` - run the tests once (Vitest, jsdom, Testing Library)
- No format tooling exists yet
- `npm run lint && npm run build && npm test` - all of the above in order; must pass before a PR (the `/check` command runs it)

## Structure

```text
src/pages/           route screens; admin/* routes are wrapped in RequireAuth (see src/App.tsx)
src/components/      layout, auth guard, shared cards
src/lib/             api.ts (axios instances, mediaUrl), sessions.ts, debts.ts, auth.tsx
src/types.ts         shared types for the Strapi content types
public/              static assets
```

## Conventions

- Spell names out (`navigation`, not `nav`); common terms like `id`, `url` and short-lived locals are fine.
- No `utils` / `helpers` dumping grounds. A helper with one caller lives in the file that uses it.
- Use the type system the language offers; don't silence the type checker or linter without a
  one-line reason.
- Strapi calls live only in `src/lib/<resource>.ts`, through the `api` / `uploadApi` instances in
  `src/lib/api.ts`. Pages and components use them through React Query with shared keys
  (`["sessions"]`, ...); mutations invalidate what they change.
- Build a change: server-strapi first (schema, permissions; another repository), then `src/types.ts`
  and `src/lib/`, then components and pages.
- Public pages (`s/:id`, `past/:id`) use only what server-strapi grants the Public role: reads, plus
  player create and update. Admin pages are under `admin/*` behind `RequireAuth`.
- Text shown to users lives in `src/i18n/<area>.ts` as `{ en, cs }` messages (type `Messages` in
  `src/lib/useI18n.ts`); components read it with `const { t } = useI18n()` and `t(common, "key")`.
  A new string needs both languages (a missing one fails the build). English is the default.
  Pass `language` to `formatSessionWhen` on screens that are translated.
- `datetime-local` values go through `localToISO` / `isoToLocal`; media URLs through `mediaUrl()`.
- Examples: page with query and mutation `src/pages/AdminDebts.tsx`; API module
  `src/lib/sessions.ts`; hook `src/lib/useAuth.ts`; component
  `src/components/PaymentInfoCard.tsx`.
- Code style: double quotes and semicolons (no formatter is configured; match the file).
- Components and pages are default exports; `src/lib/` uses named exports.
- TypeScript runs without `strict`. New code still has no `any`, no `as` casts except `as const`
  (partial mocks in tests excepted), and no `@ts-ignore` / `@ts-expect-error` without a one-line reason.
- `useMemo` / `useCallback` only for measurably expensive work or memoized children.
- Styling: Tailwind 4 utility classes and daisyUI component classes in the component.

## Branches and commits

- Never commit or push to `main`. All work goes through PRs against `develop`.
- Branch, commit and PR title formats: `.claude/templates/git/`.
- Never force-push, never skip hooks, never amend a pushed commit.

## Workflow

- One task, one branch in its own worktree, one PR.
- Read the closest existing example of what you're adding before writing it, and match its shape.
- Ask about blocking questions instead of guessing. Only an explicit approval starts the work.
- Merging is always mine. Nothing is ever pushed to `main` or `develop` directly.
- Report real results. Never say a check passed unless you ran it and saw it pass.
- Running the app: point it at temporary data, never the repo's real data files, and stop every
  process you started before you report. Never stop a process you didn't start.
- Single tasks run through `/work-on`: structural changes get a plan from the `architect` agent;
  the `implementer` builds; the `task-reviewer` reviews with `review-rules`, at most 3 rounds.
  Commit, push and PR only after my reply at each checkpoint.
- Small, local changes (1-3 files, nothing structural) run through `/quick-fix`: one `implementer` in a
  worktree, a diff review by the main session with `review-rules`, then the same commit checkpoint.
  Features, structural changes and unclear tasks use `/work-on`; several independent tasks use waves.
- `/audit` scans the codebase and drafts verified `SEC-`, `FIX-`, `REF-`, `DOC-` and `TEST-` issues.
- Sprints run through `/backlog` (or `/audit`), `/plan-waves` and `/deliver`: one `wave-implementer` per issue,
  reviewed by the `wave-reviewer` with `review-rules`, at most 2 rounds. Wave-implementers commit, push
  their own task branch and open draft PRs without asking; comments on issues and PRs follow
  `/deliver`.

## Tests

- The gate is lint, build and `npm test`; a change is also checked in `npm run dev` against a
  local Strapi, never the production API.
- Tests sit next to the file they test, following the project's naming (`foo.ts` -> `foo.test.ts`, `Foo.tsx` -> `Foo.test.tsx`).
- New logic gets a test for the main path and at least one edge or failure case.
- Test behaviour through the public interface, not implementation details.
- Layers (default; setup-claude adapts them to the repo's tools):
  - unit: pure logic only;
  - integration: a module or screen used through its public interface, with external services
    (network, queues, third-party APIs) mocked at the boundary;
  - server: endpoints tested in-process against temporary data, never real files or databases;
  - end-to-end: a small smoke suite against the real app, added as its own task, not in every PR.
- Components, hooks and pages are tested with Testing Library through roles, labels and text, with
  MSW (or axios mocked at the `src/lib/` boundary) for Strapi calls.
- jsdom doesn't apply CSS, so purely visual states (hover, focus styling, layout) are checked by eye
  in the running app, not asserted in unit tests.
- Per feature: one test for the main success case and one for failure or an edge case. No snapshots,
  no tests of internal calls, no coverage targets.
- Never weaken, skip or delete a test to make it pass.

## Size

- The smallest change that fully solves the issue. No refactors outside it; list them as follow-ups.
- Aim for files around 100-150 lines.
- No code file (source, tests and styles alike) over 300 lines. Split it by responsibility. If
  there's a good reason to keep it whole (a list, a generated table), put a `large-file: <reason>`
  comment on its first line, in the file's comment syntax, and repeat the reason in the PR.
  A hook blocks commits and PRs that break this.

## Writing

- Docs, comments and PR text are short, plain and written for the team working on this product.
- Write about the product, not about how the work was organised.
