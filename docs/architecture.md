# OctoFit Tracker architecture

# cambio solo esto para probar

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Build the React routes with the shared API client in `src/api/client.ts`. Render loading, success, empty, and accessible error states for each capability.
- Logic tier decision: Keep HTTP handling in Express routes and validation, aggregation, and workout matching in `octofitService.ts`. Return deliberate 4xx responses for invalid input and missing resources.
- Data tier decision: Define required fields and relationships in Mongoose schemas. Use seeded demo records and existing application data without clearing collections.
- Activity tracking approach: Validate `userId` and `teamId` as ObjectIds and confirm that each referenced document exists. Require a non-negative number of minutes, store submitted activity fields, and set `points` to minutes with the current `occurredAt` timestamp.
- Team management approach: Require a trimmed team name and mascot, default members to an empty array, and validate any submitted member ObjectIds.
- Leaderboard approach: Aggregate activity points by team in MongoDB, sum totals, sort by highest points, and assign consecutive 1-based ranks.
- Workout suggestions approach: Find the user by normalized email, consider the most recent activity and the user's fitness goal, match a workout by focus, and include a reason. Return a 404 for unknown users.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — passed, 5/5 tests.
- API command: `npm run test:api --prefix octofit-tracker/backend` — passed, 4/4 tests.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — passed, 15/15 tests.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — passed.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — passed.
