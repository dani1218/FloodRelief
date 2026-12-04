# FloodRelief AI

FloodRelief AI is a live, human-reviewed flood-relief planning workspace. Upload a plain-text field report, review the facts extracted by the configured model, supply any missing information, inspect the deterministic five-day plan and its constraints, then explicitly confirm it before activation.

The application starts without an operation or sample facts. Report and update processing is request-driven; this reference implementation does not connect to live sensors or streaming feeds.

## Run locally

Requirements: Node.js 20+ and Python 3.11+.

Install frontend dependencies:

```bash
npm ci
```

Configure the provider on the backend in the project-root `.env`:

```dotenv
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-2.5-flash
```

Keep provider credentials in `.env`; never add them to frontend variables or source control. `.env` is ignored by Git.

Create and install the backend environment:

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r backend/requirements.txt
```

Start FastAPI in one terminal:

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8001 --reload
```

Start Vite in another terminal:

```bash
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the local backend. The backend's interactive API documentation is at `http://localhost:8001/docs`.

The dashboard reports whether a provider is configured under Settings. Gemini is preferred when `GEMINI_API_KEY` is set; an OpenAI-compatible provider can instead be configured using `OPENAI_API_KEY`, `OPENAI_MODEL`, and optionally `OPENAI_BASE_URL`. Actual provider calls may incur charges.

## Create a five-day plan

1. Select **Upload TXT report** and choose a `.txt` file up to 50 KB.
2. The backend sends the report to the configured model for structured fact extraction.
3. If required information is absent, add verified details from the field and re-analyze. The planner does not fill missing values with assumed sample data.
4. Review the extracted facts, allocations, costs, and every validation result.
5. Confirm the plan to activate it. Drafts with failed mandatory constraints cannot be activated.

The report should state the operation name and region, displaced family count and household size, daily ration and price, supplier and stock, separate food/medical/logistics budgets and spending, camp capacities and protected-area status, available vehicles and routes, volunteer shifts and limits, medicine and cold-chain requirements, doctor coverage, and road closures. State explicitly when a resource list is empty or there are no closures.

Model extraction is not ground truth. Verify the source text and extracted facts before confirming a plan. The deterministic engine calculates five-day food needs and allocations and checks constraints; it does not replace operational judgment or authorize dispatch.

## Incremental field updates

After confirming an operation, **Add field message** sends a new report to the backend model. Alternatively, submit explicit `structured_facts` for supported fields. The deterministic engine validates proposed changes and retains the current plan when mandatory constraints fail. Original message text, extracted facts, decisions, and actual provider usage are recorded separately.

## Screens

- Overview and operational summaries
- Shelter, food, transport, medical, budget, and volunteer planning
- Message intelligence
- AI decision trace and deterministic decision log
- Validation and constraints
- TXT report review and incremental update summaries

The interface is responsive and includes loading, empty, error, and disconnected-backend states. It is built with React, TypeScript, Tailwind CSS, Radix-based UI primitives, Lucide icons, and Recharts.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Backend and provider configuration status |
| `GET` | `/api/workspace` | Current operation workspace, or `null` |
| `POST` | `/api/reports/analyze` | Extract report facts and return a reviewable draft |
| `POST` | `/api/reports/confirm` | Validate and explicitly activate an analyzed draft |
| `GET` / `POST` | `/api/plan` | Read or ingest a structured operation plan |
| `POST` | `/api/plan/run` | Recalculate and validate the active plan |
| `GET` | `/api/modules/{area}` | Read a planning module |
| `GET` | `/api/messages` | Read source messages and their processing results |
| `POST` | `/api/updates` | Process an incremental message or structured facts |
| `GET` | `/api/traces` | Read actual model calls and deterministic decisions |
| `GET` | `/api/tokens` | Read provider-reported token totals |
| `GET` | `/api/validation` | Read current constraint results |
| `POST` | `/api/reset` | Clear the in-memory active operation |

Example structured update:

```json
{
  "content": "The approved supplier updated the rice quote.",
  "sender": "Procurement lead",
  "structured_facts": {
    "priceKg": 1.35
  }
}
```

## Architecture

```text
src/
  components/       Dashboard layout, upload/update dialogs, and UI
  pages/            Overview, planning modules, intelligence, and validation
  lib/
    api.ts          Typed FastAPI service abstraction
    store.tsx       Live workspace state and request actions
    types.ts        Frontend API contracts and calculations
backend/
  main.py           FastAPI endpoints and in-memory operation storage
  models.py         Pydantic request/response contracts
  model_adapter.py  Provider extraction and reported usage
  report_planner.py Completeness checks and five-day draft construction
  engine.py         Deterministic allocation and constraint validation
  test_reports.py   Report workflow tests
  test_engine.py    API and planning-rule tests
tests/
  dashboard.spec.ts Frontend workflow tests
```

## Validate

```bash
npm run build
npm test
python -m pytest backend -q
```

The test suites use synthetic test inputs and do not call an external model.

## Limitations

- Backend operation and pending-draft storage are in memory; restart clears them. Use persistent, authenticated storage before deployment.
- The reference API is unauthenticated for local development. Do not expose it publicly without authentication, authorization, rate limiting, audit retention, and deployment-specific CORS.
- Model-extracted facts require human review. Keep deterministic validation and operator confirmation before any real-world use.
- Shelter allocation is capacity-based, not a geospatial optimization solver. Vehicle routing, driver schedules, dynamic road conditions, and live inventory feeds are not integrated.
- Food charts are planning projections, not live distribution telemetry. Refrigeration status is supplied operational data, not a sensor reading.
- This hackathon reference implementation is not a certified emergency-dispatch system.

## Design

Deep navy `#0B1120`, slate sidebar `#111827`, cards `#151F30`, cyan `#38BDF8`, emerald `#10B981`, amber `#F59E0B`, and red `#EF4444`, with restrained borders, accessible interactions, keyboard navigation, and reduced-motion support.
