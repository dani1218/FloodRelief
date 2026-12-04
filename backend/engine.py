"""Data-driven planning rules for operation facts supplied at runtime."""
from copy import deepcopy
from .models import Plan, Check

def food_kg(p: Plan): return p.families * p.rationKg * p.days
def food_cost(p: Plan): return food_kg(p) * p.priceKg

def validate(p: Plan) -> list[Check]:
    checks = []
    def add(key, name, area, ok, detail, observed, expected, warning=False):
        checks.append(Check(id=key, name=name, area=area, severity=('warning' if warning else 'passed') if ok else 'failed', detail=detail, observed=str(observed), expected=str(expected)))
    people = p.families * p.peoplePerFamily
    capacity = sum(c.capacity for c in p.camps)
    assigned = sum(c.assigned for c in p.camps)
    add('capacity', 'Camp capacities', 'shelter', bool(p.camps) and capacity >= people and assigned == people and all(c.assigned <= c.capacity for c in p.camps), 'All registered people must be assigned exactly once, within camp capacities.', f'{assigned} assigned / {capacity} capacity', f'{people:g} registered people')
    add('separation', 'Women & children separation', 'shelter', all(c.separated and c.womenChildren <= c.assigned for c in p.camps if c.assigned), 'Every occupied camp requires dedicated protected areas; protected residents are included in occupancy.', sum(c.separated for c in p.camps), 'All occupied camps')
    add('food', 'Food quantity', 'food', food_kg(p) <= p.stockKg, 'Confirmed stock must cover the full planning horizon.', f'{food_kg(p):g} kg', f'{p.stockKg:g} kg available')
    add('budget', 'Restricted budgets', 'budget', food_cost(p) <= p.foodBudget and p.medicalSpent <= p.medicalBudget and p.logisticsSpent <= p.logisticsBudget, 'Each financial pool is independently constrained. No transfers are permitted.', 'Food, medical, shelter & transport', 'Each pool within its own allocation')
    add('weight', 'Vehicle weight limits', 'transport', all(v.assignedKg <= v.capacityKg * v.available for v in p.vehicles), 'Assigned cargo must fit available fleet capacity.', sum(v.assignedKg for v in p.vehicles), sum(v.capacityKg * v.available for v in p.vehicles))
    food_cargo = sum(v.assignedKg for v in p.vehicles if not v.coldChain)
    add('food-transport', 'Food transport capacity', 'transport', food_cargo >= food_kg(p), 'Non-refrigerated assigned cargo must cover the full food requirement.', f'{food_cargo:g} kg assigned', f'{food_kg(p):g} kg required')
    road_conflict = any(v.type == 'Truck' and v.restricted and any(r.split(' · ')[-1] in v.route for r in p.roadClosures) for v in p.vehicles)
    add('roads', 'Road closures', 'transport', not road_conflict, 'Heavy trucks must not use closed roads. Confirm alternative access before dispatch.', ', '.join(p.roadClosures) or 'No closures', 'Open routes only', bool(p.roadClosures))
    cold_needed = any(m.coldChain and m.quantity > 0 for m in p.medicine)
    cold_ok = not cold_needed or (any(c.powered and c.assigned > 0 for c in p.camps) and any(v.coldChain and v.available > 0 for v in p.vehicles))
    add('cold', 'Cold-chain requirements', 'medical', cold_ok, 'Temperature-sensitive stock needs powered storage and refrigerated transport. Unpowered sites are excluded.', sum(c.powered for c in p.camps), 'Powered storage + cold-chain vehicle', any(not c.powered for c in p.camps))
    add('hours', 'Volunteer work limits', 'volunteers', p.volunteerHours <= 8, 'Daily work must remain within the mandatory eight-hour limit.', p.volunteerHours, '≤ 8 hours per day')
    peak = max((max(s.morning, s.evening) for s in p.shifts), default=0)
    add('staff', 'Minimum shift staffing', 'volunteers', bool(p.shifts) and all(min(s.morning, s.evening) >= max(s.required, p.minStaff) for s in p.shifts), 'Both shifts must satisfy global and camp-specific staffing minima.', min((min(s.morning,s.evening) for s in p.shifts), default=0), f'At least {p.minStaff}, plus camp requirements')
    add('coverage', 'Volunteer pool coverage', 'volunteers', peak <= p.volunteersAvailable, 'The volunteer pool must cover peak concurrent staffing.', peak, p.volunteersAvailable)
    add('doctors', 'Doctor availability', 'medical', all(any((d.camp == c.id or c.name.startswith(d.camp)) and 0 < d.hours <= 8 for d in p.doctors) for c in p.camps if c.assigned), 'Every occupied camp requires a doctor working no more than eight hours.', len(p.doctors), 'At least one per occupied camp')
    add('medical-budget', 'Medical procurement', 'medical', p.medicalSpent <= p.medicalBudget, 'Clinical spending must remain inside the medical pool.', p.medicalSpent, p.medicalBudget)
    return checks

def allocate_shelter(p: Plan) -> Plan:
    """Conservative capacity allocation; never invents camp capacity or transfers funds."""
    proposed = deepcopy(p)
    remaining = round(proposed.families * proposed.peoplePerFamily)
    if remaining != proposed.families * proposed.peoplePerFamily:
        return proposed  # Validation will surface inability to allocate whole people.
    for camp in proposed.camps:
        camp.assigned = min(camp.capacity, remaining)
        remaining -= camp.assigned
    return proposed

def recalculate(p: Plan) -> Plan:
    """Recalculate derived assignments; preserve confirmed financial and fleet inputs."""
    proposed = allocate_shelter(p)
    # Food cargo is allocated to the non-refrigerated fleet. Medical loads remain reserved.
    food_remaining = food_kg(proposed)
    for vehicle in proposed.vehicles:
        if not vehicle.coldChain:
            vehicle.assignedKg = min(food_remaining, vehicle.capacityKg * vehicle.available)
            food_remaining -= vehicle.assignedKg
    return proposed
