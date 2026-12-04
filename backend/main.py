"""In-memory reference API. Replace storage/auth with production services before deployment."""
from dotenv import load_dotenv

load_dotenv()

import os, uuid, asyncio
from copy import deepcopy
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from .models import Plan, Workspace, IncomingMessage, StructuredFacts, UpdateResult, Message, Fact, Change, RuleDecision, Activity, ReportAnalysisRequest, ReportAnalysisResponse, ConfirmReportRequest
from .engine import validate, allocate_shelter, recalculate, food_kg
from .model_adapter import extract, extract_report, ExtractionError
from .report_planner import build_five_day_plan, missing_report_facts

app = FastAPI(title='FloodRelief AI Planning API', version='1.0.0', description='Live, data-driven relief planning with explicit operator confirmation. Model usage is provider-reported only.')
origins = [s.strip() for s in os.getenv('ALLOWED_ORIGINS','http://localhost:5173,http://127.0.0.1:5173').split(',') if s.strip()]
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_methods=['GET','POST','OPTIONS'],allow_headers=['Content-Type','Authorization'])
workspace: Workspace | None = None
lock = asyncio.Lock()
pending_reports: dict[str, dict] = {}

def now(): return datetime.now(timezone.utc).isoformat()
def require_workspace() -> Workspace:
    if workspace is None: raise HTTPException(404,'No active operation. Ingest a real plan with POST /api/plan.')
    return workspace

def activity(title, detail, status):
    return Activity(id=str(uuid.uuid4()),time=datetime.now(timezone.utc).strftime('%H:%M'),title=title,detail=detail,status=status)

@app.get('/api/health')
def health():
    gemini_key = os.getenv('GEMINI_API_KEY', '').strip()
    openai_key = os.getenv('OPENAI_API_KEY', '').strip()
    if gemini_key:
        provider = 'gemini'
        model = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash').strip()
    elif openai_key:
        provider = 'openai'
        model = os.getenv('OPENAI_MODEL', '').strip() or None
    else:
        provider = None
        model = None
    return {
        'status': 'ok',
        'mode': 'live',
        'modelConfigured': bool(provider and model),
        'provider': provider,
        'model': model,
        'storage': 'in-memory reference service',
    }

@app.get('/api/workspace', response_model=Workspace | None)
def get_workspace(): return workspace

@app.post('/api/reports/analyze', response_model=ReportAnalysisResponse)
async def analyze_report(request: ReportAnalysisRequest):
    try:
        call_number = len(workspace.modelCalls) + 1 if workspace else 1
        facts, model_call = await extract_report(request.reportText, call_number)
    except ExtractionError as exc:
        raise HTTPException(422, str(exc)) from exc

    missing = missing_report_facts(facts)
    plan = None
    checks = []
    if not missing:
        try:
            plan, checks = build_five_day_plan(facts)
        except ValueError as exc:
            raise HTTPException(422, 'The extracted operation facts could not form a plan. Re-upload a complete report.') from exc

    analysis_id = str(uuid.uuid4())
    pending_reports[analysis_id] = {
        'filename': request.filename,
        'report_text': request.reportText,
        'facts': facts,
        'plan': plan,
        'checks': checks,
        'model_call': model_call,
    }
    while len(pending_reports) > 10:
        pending_reports.pop(next(iter(pending_reports)))

    return ReportAnalysisResponse(
        analysisId=analysis_id,
        filename=request.filename,
        facts=facts,
        missingFields=missing,
        plan=plan,
        checks=checks,
        modelCall=model_call,
    )

@app.post('/api/reports/confirm', response_model=Workspace)
async def confirm_report(request: ConfirmReportRequest):
    global workspace
    async with lock:
        pending = pending_reports.get(request.analysisId)
        if pending is None:
            raise HTTPException(404, 'Report analysis expired or was not found. Upload the report and analyze it again.')
        plan = pending['plan']
        if plan is None:
            raise HTTPException(409, 'The report is missing required facts. Add the listed information and analyze it again.')

        checks = validate(plan)
        failed = [check for check in checks if check.severity == 'failed']
        if failed:
            raise HTTPException(409, {
                'message': 'Mandatory constraints failed. The plan was not activated.',
                'failedConstraints': [check.model_dump() for check in failed],
            })

        timestamp = now()
        warnings = [check for check in checks if check.severity == 'warning']
        reasoning = (
            'The operator confirmed the extracted report. Five-day quantities and allocations were calculated deterministically; mandatory constraints passed.'
            if not warnings
            else f'The operator confirmed the extracted report. Mandatory constraints passed; {len(warnings)} operational warnings remain for field review.'
        )
        message = Message(
            id='MSG-001',
            sender=pending['filename'],
            role='Uploaded operation report',
            date=timestamp,
            content=pending['report_text'],
            language='Not detected · source text',
            area='general',
            status='Accepted',
            facts=[
                Fact(field=field, value=value)
                for field, value in pending['facts'].model_dump(exclude_none=True).items()
            ],
            reasoning=reasoning,
        )
        decision = RuleDecision(
            id=str(uuid.uuid4()),
            timestamp=timestamp,
            area='general',
            title='Five-day operation plan confirmed',
            detail=reasoning,
            rule='GENERIC_CONSTRAINT_ENGINE',
            outcome='warning' if warnings else 'passed',
        )
        workspace = Workspace(
            plan=plan,
            messages=[message],
            checks=checks,
            decisions=[decision],
            modelCalls=[pending['model_call']],
            updates=[],
            activity=[
                activity(
                    'Five-day plan created',
                    reasoning,
                    'warning' if warnings else 'passed',
                )
            ],
        )
        pending_reports.pop(request.analysisId, None)
        return workspace

@app.get('/api/plan', response_model=Plan)
def get_plan(): return require_workspace().plan

@app.post('/api/plan', response_model=Workspace)
async def ingest_plan(plan: Plan):
    global workspace
    async with lock:
        pending_reports.clear()
        checks=validate(plan)
        workspace=Workspace(plan=plan,messages=[],checks=checks,decisions=[],modelCalls=[],updates=[],activity=[activity('Operation ingested','Operation data supplied to the live planning service.','failed' if any(c.severity=='failed' for c in checks) else 'passed')])
        return workspace

@app.get('/api/modules/{area}')
def get_module(area: str):
    p=require_workspace().plan
    modules={'shelter':{'camps':p.camps},'food':{'families':p.families,'rationKg':p.rationKg,'days':p.days,'requiredKg':food_kg(p),'stockKg':p.stockKg,'priceKg':p.priceKg,'supplier':p.supplier,'budget':p.foodBudget},'transport':{'vehicles':p.vehicles,'roadClosures':p.roadClosures},'medical':{'medicine':p.medicine,'doctors':p.doctors,'budget':p.medicalBudget,'spent':p.medicalSpent},'budget':{'food':{'allocated':p.foodBudget},'medical':{'allocated':p.medicalBudget,'spent':p.medicalSpent},'logistics':{'allocated':p.logisticsBudget,'spent':p.logisticsSpent},'transferable':False},'volunteers':{'shifts':p.shifts,'available':p.volunteersAvailable,'dailyHours':p.volunteerHours}}
    if area not in modules: raise HTTPException(404,'Unknown planning module')
    return modules[area]

@app.get('/api/messages')
def get_messages(): return require_workspace().messages
@app.get('/api/traces')
def get_traces():
    w=require_workspace(); return {'modelCalls':w.modelCalls,'decisions':w.decisions}
@app.get('/api/tokens')
def get_tokens():
    calls=require_workspace().modelCalls; known=[c for c in calls if c.totalTokens is not None]
    return {'input':sum(c.inputTokens or 0 for c in known),'output':sum(c.outputTokens or 0 for c in known),'total':sum(c.totalTokens or 0 for c in known),'initial':sum(c.totalTokens or 0 for c in known if c.phase=='initial'),'updates':sum(c.totalTokens or 0 for c in known if c.phase!='initial'),'unreportedCalls':len(calls)-len(known)}
@app.get('/api/validation')
def get_validation(): return validate(require_workspace().plan)

@app.post('/api/plan/run', response_model=Workspace)
async def run_plan():
    global workspace
    async with lock:
        w=require_workspace(); proposed=recalculate(w.plan); checks=validate(proposed); failed=any(c.severity=='failed' for c in checks)
        if not failed:
            proposed.version+=1; proposed.updatedAt=now()
            w.plan=proposed
        decision=RuleDecision(id=str(uuid.uuid4()),timestamp=now(),area='general',title='Planning cycle rejected' if failed else 'Planning cycle completed',detail='Mandatory constraints failed. Previous plan retained.' if failed else 'Capacity and cargo allocations recalculated; all mandatory constraints passed.',rule='GENERIC_CONSTRAINT_ENGINE',outcome='failed' if failed else 'passed')
        w.checks=validate(w.plan);w.decisions.insert(0,decision);w.activity.insert(0,activity(decision.title,decision.detail,decision.outcome))
        return w

@app.post('/api/updates', response_model=UpdateResult)
async def process_update(incoming: IncomingMessage):
    global workspace
    async with lock:
        w=require_workspace(); calls=[]; facts=incoming.structured_facts
        if facts is None:
            try: facts,call=await extract(incoming.content,[c.id for c in w.plan.camps],len(w.modelCalls)+1,f'update:{len(w.updates)+1}');calls.append(call)
            except ExtractionError as exc: raise HTTPException(422,str(exc))
        proposed=deepcopy(w.plan);changes=[];areas=set()
        def change(field,area,before,after):
            if before!=after: changes.append(Change(field=field,area=area,before=before,after=after));areas.add(area)
        if facts.families is not None:
            change('Registered families','shelter',proposed.families,facts.families);proposed.families=facts.families;proposed=allocate_shelter(proposed)
        if facts.priceKg is not None:
            change('Ration price ($/kg)','food',proposed.priceKg,facts.priceKg);proposed.priceKg=facts.priceKg
        if facts.stockKg is not None:
            change('Available stock (kg)','food',proposed.stockKg,facts.stockKg);proposed.stockKg=facts.stockKg
        for camp_id,capacity in (facts.campCapacities or {}).items():
            camp=next((c for c in proposed.camps if c.id==camp_id),None)
            if camp is None: raise HTTPException(422,f'Unknown camp ID: {camp_id}')
            if capacity<0: raise HTTPException(422,'Camp capacity cannot be negative')
            change(f'{camp.name} capacity','shelter',camp.capacity,capacity);camp.capacity=capacity
        if changes: proposed=allocate_shelter(proposed)
        checks=validate(proposed);failed=any(c.severity=='failed' for c in checks)
        accepted=bool(changes) and not failed
        if accepted: proposed.version+=1;proposed.updatedAt=now()
        timestamp=now();status='Rejected' if failed else ('Updated' if accepted else 'Irrelevant')
        area=next(iter(areas),'general')
        reasoning='Explicit structured facts were validated against the current operation. '+('All mandatory constraints passed; the update was applied.' if accepted else ('Mandatory failures: '+', '.join(c.name for c in checks if c.severity=='failed')+'. The previous plan is retained.' if failed else 'No changed planning fact was supplied; the plan is unchanged.'))
        message=Message(id=f'MSG-{len(w.messages)+1:03d}',sender=incoming.sender,role='Operations desk',date=timestamp,content=incoming.content,language='Not detected · backend source',area=area,status=status,facts=[Fact(field=c.field,value=c.after,previous=c.before) for c in changes] if accepted else [],reasoning=reasoning)
        decision=RuleDecision(id=str(uuid.uuid4()),timestamp=timestamp,area=area,title='Incremental update applied' if accepted else 'Update rejected' if failed else 'No planning changes',detail=reasoning,rule='GENERIC_CONSTRAINT_ENGINE',outcome='passed' if accepted else 'failed' if failed else 'warning')
        result=UpdateResult(plan=proposed,id=f'UPD-{uuid.uuid4().hex[:8]}',timestamp=timestamp,message=message,affectedAreas=list(areas),changes=changes,recalculatedModules=list(set(list(areas)+['food','budget'])) if accepted else [],checks=checks,modelCalls=calls,ruleDecisions=[decision])
        w.messages.insert(0,message);w.decisions.insert(0,decision);w.modelCalls.extend(calls);w.updates.insert(0,result);w.activity.insert(0,activity(decision.title,reasoning,decision.outcome))
        if accepted: w.plan=proposed
        w.checks=validate(w.plan)
        return result

@app.post('/api/reset')
async def clear_operation():
    global workspace
    async with lock:
        workspace=None
        pending_reports.clear()
    return Response(status_code=204)
