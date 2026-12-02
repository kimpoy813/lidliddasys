# BaraAction

**Community Complaint Handling System — Municipality of Lidlidda, Ilocos Sur**

BaraAction is a centralized, multi-barangay community complaint handling system for the Municipality of Lidlidda, Ilocos Sur, operating under the supervision of the DILG Municipal Office.

## Architecture

Three-role access model:

1. **DILG Municipal Office — Super Administrator** — municipal oversight, analytics, reports, barangay and user management, audit trail.
2. **Barangay Administrator** — complaint validation, walk-in recording, personnel assignment, action documentation, status updates.
3. **Resident** — online complaint filing, tracking, evidence upload, status monitoring, resolution feedback.

## Modules

- Public institutional website (home, about, how to file, tracking, help, privacy)
- Authentication (sign in, registration, password recovery)
- Resident portal (my complaints, four-step filing, complaint detail, profile)
- Barangay administrator workspace (operational dashboard, complaint records, reports)
- DILG super administrator workspace (municipal overview, analytics, barangay monitoring, user management)
- Complaint management (filterable records, case detail, documented actions, vertical timeline)
- Personnel assignment and action documentation
- Notifications and audit trail
- Descriptive analytics with accessible tabular alternatives
- A4 printable complaint acknowledgments and municipal reports

## Design system

- Institutional palette derived from the supplied Lidlidda municipal seal
- Public Sans typography with tabular numerals for data
- CSS custom property design tokens mapped to Tailwind CSS v4
- WCAG 2.2 AA oriented: visible focus, semantic status labels, reduced-motion support
- Restrained borders, 4–8px radii, no gradients, no decorative illustrations

## Technology

- Next.js 15 (App Router) + React 19
- TypeScript
- Tailwind CSS v4
- Recharts (descriptive charts only)
- Lucide icons

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Demonstration accounts

Any password is accepted in the demonstration build.

| Role | Email |
| --- | --- |
| Super Administrator | admin@lidlidda.gov.ph |
| Barangay Administrator | poblacion@lidlidda.gov.ph |
| Resident | juan.delacruz@example.com |

## Production build

```bash
npm run build
npm start
```

## Branding

The municipal seal is stored at `public/images/lidlidda-seal.webp` and used without alteration. Municipal branding should only be deployed to production after the necessary authorization has been obtained.

## Notes

This demonstration uses in-memory records representing the system's data model. All analytics are descriptive and derived from the recorded complaint data; no predictive or automated assessments are produced.

## Database (Neon PostgreSQL)

The application uses Neon PostgreSQL through the `@neondatabase/serverless`
driver. Connection is configured with the `DATABASE_URL` environment
variable (with `POSTGRES_URL` and `DATABASE_URL_UNPOOLED` as fallbacks).

When no database is configured, the app serves the bundled reference dataset
so the interface remains fully demonstrable. When `DATABASE_URL` is present,
the repository layer reads live records from Neon.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon pooled connection string |
| `DATABASE_URL_UNPOOLED` | Optional direct connection for long operations |
| `SETUP_TOKEN` | Token required by the setup endpoint |

### Initialize the schema and seed data

After deploying with `DATABASE_URL` configured, call the setup endpoint once:

```
GET /api/setup?token=YOUR_SETUP_TOKEN
```

Use `&reset=1` to drop and recreate all tables. The seed is idempotent: it
only inserts when the tables are empty.

Health check:

```
GET /api/health
```

### Schema

`barangays`, `personnel`, `users`, `complaints`, `attachments`,
`actions_taken`, `timeline_entries`, `notifications`, `audit_trail`.

Complaint submissions through the resident and walk-in forms are persisted to
Neon through `POST /api/complaints`, which also writes the initial timeline
entry and audit record.

## Deployment (Vercel)

The project is imported into Vercel and connected to the GitHub repository.
Pushes to `main` deploy to production.
