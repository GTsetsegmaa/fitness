# How this project is built: the AI-built milestone loop

Each feature is built in one small slice at a time. Claude writes all of the code, tests and docs.
I decide what gets built, approve each plan, try the result on my phone and merge it. (I learn the
hands-on mechanics in a separate side project, so this app can move at full speed.)

```mermaid
flowchart TD
    S([SPEC.md: what we're building]) --> P

    subgraph LOOP [Repeat for every slice]
        P[1. Plan<br/>Claude proposes, I approve or change it] --> B[2. Build<br/>Claude writes code + tests on a branch]
        B --> V{3. Verify<br/>lint, types, tests, CI,<br/>try it on my phone}
        V -- fails --> B
        V -- passes --> M[4. Merge + document<br/>PR, review, dev log / ADR]
    end

    M --> N{More slices in<br/>this milestone?}
    N -- yes --> P
    N -- no --> D([Milestone done: deployed and used at the gym])
```

## The steps

| # | Step | Who | Output |
|---|---|---|---|
| 1 | **Plan** | Claude proposes, I approve or change it | A short plan: files, data changes, tests |
| 2 | **Build** | Claude | Code + tests on a feature branch, pushed, with a PR open |
| 3 | **Verify** | Automated checks + me | Passing checks; the feature works on my phone |
| 4 | **Merge + document** | Me, with Claude's summary | A merged PR, plus a dev log entry or ADR |

## Step by step

### 1. Plan
- Start from the milestone in `SPEC.md`. Pick **one slice** that works end to end, from screen to database.
- Claude proposes a plan before any code is written, and waits for my approval.
- Push back on the plan. Fixing a plan is much cheaper than fixing code.

### 2. Build
- Claude works on a branch (`feat/<slice-name>`), writes the code **and the tests** following
  `CLAUDE.md`, then pushes the branch and opens a pull request.
- Keep slices small. If a diff is too big to review in one sitting, the slice is too big.

### 3. Verify
```bash
npm run check                        # lint + typecheck + tests, all in one
docker compose up -d --build         # does the real container still work?
```
- CI (GitHub Actions) runs the same checks, plus `next build` and `docker build`, on every push and PR.
- I open the app on my phone and use the feature the way I would at the gym.
- If anything fails, go back to **Build**. Never merge something red.

### 4. Merge + document
- Claude runs `/code-review` for a second opinion and fixes what matters.
- Claude summarizes the change in plain language in the PR. I merge it.
- Add a short entry to the dev log (what was built, what broke, what was learned).
- If we made a real decision (a library, a tradeoff), write an ADR in `docs/decisions/`.

## What Claude may do without asking
Anything git or a normal edit can undo: code, tests, docs, local commits, running checks, and
pushing feature branches with a PR. Anything that can't be undone needs my OK first: merging,
pushing to `main`, deploys, deleting data or untracked files, and anything that could expose a
secret.

## Definition of done (every slice)
- [ ] Lint, type check and tests pass locally and in CI
- [ ] Works on my phone
- [ ] PR merged into `main`
- [ ] Dev log updated (and an ADR, if a decision was made)

## Guardrails (set up once, before Milestone 1)
These make it safe to let AI write the code:
- **`CLAUDE.md`**: project rules that Claude reads every session (stack, conventions, "every feature gets a test").
- **Tests**: a test framework so behavior is checked automatically.
- **CI**: GitHub Actions runs lint, types and tests on every push and PR.
- **Branch + PR flow**: nothing goes into `main` without passing checks and a review.

## Example: Milestone 1 (log a workout)
| Slice | Claude builds |
|---|---|
| 1 | Database setup + `exercises` table + an exercise list page |
| 2 | Login with Better Auth (sign-up off), logout, protected pages |
| 3 | Start a workout + log strength sets + finish |
| 4 | Cardio entries + a history list of past workouts |
