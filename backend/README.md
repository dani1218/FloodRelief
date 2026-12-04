# FastAPI backend

The backend exposes the live planning API and keeps the active operation and pending report drafts in memory. Configure Gemini or an OpenAI-compatible provider in the project-root `.env` before using report analysis or unstructured message extraction.

- `main.py`: API routes and operation lifecycle
- `models.py`: strict Pydantic contracts
- `model_adapter.py`: provider requests, structured extraction, and actual usage metadata
- `report_planner.py`: report completeness and five-day plan generation
- `engine.py`: deterministic allocation and constraint checks

Report analysis creates a pending draft. It does not activate the plan. Confirmation reruns mandatory validation and rejects plans that fail constraints. Provider usage is recorded only when returned by the provider; request duration is measured around actual provider calls.

Run the backend tests without calling an external provider:

```bash
python -m pytest backend -q
```

The in-memory reference service is for local development and hackathon demonstrations; add persistent storage and production security controls before deployment.
