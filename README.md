# BookNPlay frontend

React, TypeScript and Vite frontend for BookNPlay. The repository root is the `frontend/` directory shown in [structure.txt](./structure.txt).

## Getting started

Use Node.js 20.19+ or 22.12+ (or newer). Run:

```bash
npm ci
cp .env.example .env
npm run dev
```

The `.env` file is optional for the scaffold. `VITE_API_BASE_URL` is a public browser setting; never put a secret in a `VITE_` variable. On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

## Local backend and OTP testing

Start the backend API from the `booknplay-backend` repository on port `8080` with its Development Mock OTP provider configured. The API database health endpoint should return 200:

```powershell
Invoke-WebRequest http://localhost:8080/api/database/health
```

Use these browser-visible values in the frontend `.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8080
VITE_AUTH_MOCK=false
VITE_GOOGLE_CLIENT_ID=<your-google-web-client-id>
```

Run `npm run dev` and open `http://localhost:5173`. The backend must allow that origin in CORS. Auth requests include credentials and the `X-BookNPlay: 1` header automatically; do not disable either requirement.

During registration or password sign-in, the backend sends the OTP to its own logs in Mock mode. Read the fresh code from the backend repository:

```powershell
docker compose logs -f api
```

Look for `Development mock OTP for phone ending ...` and enter that code in the verification form. The code is random and changes on every send; there is no fixed development OTP. Codes appear only in Development logs, never in API responses.

## Checks

```bash
npm run build
npm run lint
npm test
npm run format:check
```

Run `npm run format` to apply the shared formatting rules. The app includes the auth registration, password sign-in, OTP verification and Google account-linking UI; other feature pages and backend integrations are team work.

## Structure and ownership

- `src/app/`: application router, React Query client and provider composition.
- `src/api/`, `src/config/`, `src/store/`, `src/lib/`: shared infrastructure and state. Add only state used across features to Redux; keep remote data in React Query.
- `src/components/`, `src/layouts/`, `src/routes/`, `src/styles/`: shared UI and navigation.
- `src/features/<name>/`: feature-owned API calls, hooks, components, pages, schemas and types. Add directories as real feature files are implemented; Git does not track empty directories.
- `tests/`: integration tests and shared test setup.

The tree in `structure.txt` is the **target architecture**, not a list of implemented modules. Add named files from the diagram as the corresponding behavior is built. Do not import placeholders. Feature teams add their routes to `src/app/router.tsx` in a reviewed integration PR.

## Group branches

| Branch                        | Feature folders in `src/features/`                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------ |
| `feature/auth-users`          | `auth`, `users`                                                                                  |
| `feature/venue-management`    | `owners`, `arenas`, `courts`, `sports`, `sport-formats`, `facilities`, `pricing`, `availability` |
| `feature/bookings`            | `bookings`, `handlers`                                                                           |
| `feature/payments`            | `payments`, `refunds`                                                                            |
| `feature/player-pools`        | `player-pools`, `participants`, `contributions`, `waitlists`                                     |
| `feature/teams-challenges`    | `teams`, `squads`, `challenges`, `matches`                                                       |
| `feature/community-discovery` | `chat`, `notifications`, `reviews`, `explore`, `home`                                            |
| `feature/admin`               | `admin`, `disputes`                                                                              |

### Branch workflow

1. Review and commit the existing Vite setup together with this scaffold on `feature/bishir/frontend-setup`. Open a PR to `develop` and merge it **before** creating group branches. `develop` currently contains only the initial commit.
2. After the foundation merges, each group member starts from updated `develop`:

   ```bash
   git switch develop
   git pull origin develop
   git switch -c feature/auth-users
   ```

   Replace `feature/auth-users` with the group's branch name above. Push with `git push -u origin feature/auth-users`.

3. Work in the assigned feature folders. Agree on API types, route paths and shared UI changes with other groups; submit shared-file changes in small PRs to avoid competing edits. Sync from `develop` regularly.
4. Run the checks above and open a PR into `develop`. Have another group member review it. Merge `develop` into `main` when the integrated build is ready.

Suggested dependency order: foundation → auth and venue discovery → bookings and teams/pools → payments and realtime → admin. Cross-feature imports should use agreed public types and APIs rather than reaching into another team's internal components.
