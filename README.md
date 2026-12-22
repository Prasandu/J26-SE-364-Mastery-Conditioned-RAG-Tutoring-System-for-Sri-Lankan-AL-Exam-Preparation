# Mastery Conditioned RAG Tutoring System for Sri Lankan A/L Exam Preparation

SLIIT final year research project **J26-SE-364**. Supervisor: Ms. Suriyaa Kumari.

An A/L Chemistry tutoring system with four parts: students practise in a virtual lab,
answer real past papers and get them marked point by point, receive a study plan built
from what they have mastered, and get tutoring help when they are stuck. All four appear
in one web app, with one sign-in, on one shared database.

## Components

| Component | Folder | Service (port) | In the web app |
|---|---|---|---|
| 1. Intelligent Virtual Chemistry Lab | `services/lab/` | `services/lab/apps/api` (8000*) + its own 3D app `services/lab/apps/web` (5174) | `/lab` (shows `services/lab/apps/web`, passed through at `/lab-app/`) |
| 2. Intelligent Assessment & Automated Evaluation | `services/assessment/` | 8001 | `/papers`, `/practice`, `/my-results`, `/review`, `/admin` |
| 3. Adaptive Study Planning | `services/planning/` | 8083 | `/planning` |
| 4. Cognitive Support & Tutoring | `services/tutor/` | 8002 | `/tutor` |
| Integrated web app | `frontend/` | 5180 | everything above |

\* The lab's port is whatever `LAB_VITE_API_BASE_URL` in the project's `.env` points at.

The tutor's pages live in `frontend/src/features/tutor/` (its old stand-alone UI was removed).
Each service has its own `README.md`; the lab's is
[services/lab/apps/README.md](services/lab/apps/README.md).

## Folder layout

```text
services/
  lab/          Component 1: apps/ (api, web), packages/, content/, supabase/, scripts/, docs/
  assessment/   Component 2
  planning/     Component 3
  tutor/        Component 4
frontend/       the one web app all four components appear in
shared/         contracts used by more than one component
infra/          docker-compose.yml and deploy/ examples
scripts/        platform checks that span services: db/, e2e/, security/
docs/           engineering/ (cross-component), prompts/
```

One folder per component, and each component keeps its own docs and tests inside it. The lab
is a pnpm workspace: run every `pnpm` command from `services/lab/`.

## One sign-in: Supabase Auth

Everyone signs in through Supabase Auth in `frontend/`. Every backend verifies the same
access token against the project's public signing keys (JWKS), so no service holds a
shared signing secret:

- **Planning** and **support** use the token's `sub` (the Supabase user id) as the student id.
- **Assessment** links the Supabase user to a `users` row (`users.supabase_user_id`), made as a
  student on first sign-in. Roles stay in assessment; it never links by email to an existing
  account. Make the first admin by signing in once, then running
  `python -m app.set_role --email you@school.lk --role admin` in `services/assessment/`.
- **The lab** still runs with its development learner; Supabase sign-in for the lab is the
  next step (its M1 scope excludes production authentication, see `services/lab/CLAUDE.md`).

## One database: the shared Supabase project

All four services point at the same Supabase PostgreSQL database (session pooler). Each owns
its own tables, so they never collide:

| Component | Schema | Migrations | Migration history table |
|---|---|---|---|
| Virtual lab | `public` (`sessions`, `experiments`, `knowledge_chunks`, ...) | `services/lab/supabase/migrations/*.sql` | Supabase CLI |
| Assessment | `public` (`users`, `papers`, `attempts`, `resource_chunks`, ...) | `services/assessment/migrations` | `public.alembic_version` |
| Planning | `planning` | `services/planning/migrations` | `planning.alembic_version` |
| Support | `support` | `services/tutor/migrations` | `support.alembic_version` |

Use `postgresql+psycopg://...` for the Python services' `DATABASE_URL` (psycopg 3 is the
installed driver) and plain `postgresql://...` for the lab's `LAB_DATABASE_URL`.

## Running everything locally

1. Copy `.env.example` (in this folder) to `.env` and fill in the shared database URL, the
   Supabase URL, and the keys. The web app and all four services read that one file; no
   service has its own `.env`. A plain name in it is shared; a name with `ASSESSMENT_`,
   `PLANNING_`, `TUTOR_` or `LAB_` in front belongs to that one service. Never commit `.env`.
2. Create the tables (once per database):

   ```powershell
   cd services/assessment; alembic upgrade head; cd ../..
   cd services/planning;   alembic upgrade head; cd ../..
   cd services/tutor;      alembic upgrade head; cd ../..
   # lab: apply services/lab/supabase/migrations/*.sql (Supabase CLI or the SQL editor)
   ```

3. Start the services, each in its own terminal:

   ```powershell
   cd services/assessment; uvicorn app.main:app --reload --port 8001
   cd services/planning;   uvicorn app.main:app --reload --port 8083
   cd services/tutor;      uvicorn app.main:app --reload --port 8002
   cd services/lab; pnpm dev:api; pnpm dev:web --base /lab-app/   # the lab (services/lab/apps/README.md)
   cd frontend; npm install; npm run dev   # http://localhost:5180
   ```

   On Windows, `start-all.cmd` in this folder does step 3 for you: one window per
   service. `start-all.cmd min` starts only the assessment service and the web app;
   `start-all.cmd check` starts nothing and says what is ready.

## Between components

- Endpoints the planner offers to the others: [services/planning/docs/api-contract.md](services/planning/docs/api-contract.md).
- Contracts shared by components: [shared/contracts/](shared/contracts/) and [docs/engineering/INTEGRATION_CONTRACTS.md](docs/engineering/INTEGRATION_CONTRACTS.md).
- Assessment's read-only `/integration` API (key per component, header `X-Integration-Key`)
  accepts a student's Supabase user id.
- **Open:** planning's pull adapter (`services/planning/app/adapters/evidence_sources.py`) still
  calls `/api/v1/assessment-events` with `X-API-Key`, which assessment does not serve, and the
  two use different topic ids (`chem-u3-...` vs `U03_...`). Wiring it needs an agreed topic
  crosswalk between the planning and assessment owners.

## Rules that apply to everyone

- `.env` and API keys are never committed. Commit `.env.example` instead.
- Student answer scripts and anything with a student name or index number stay out of git.
- `main` stays working; merge through pull requests only.
