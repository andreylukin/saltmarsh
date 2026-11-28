// Pure, provisional M3 rules. No event here applies economic or story consequences.
export const CREW = Object.freeze({
  kath: { name: "Kath Ferris", want: "find_her_brother" },
  ravi: { name: "Ravi Mistry", want: "union_pay" },
  spud: { name: "Spud Murphy", want: "credit" },
  gwen: { name: "Gwen Ellis", want: "safety" },
  nobby: { name: "Nobby Price", want: "tripping_share" },
  joe: { name: "Joe Ward", want: null, secret: "cormorant_plant" }
});

// Tuning values are placeholders; the design does not specify numbers.
const EFFECT = { wage_paid: 3, better_rival_offer: -5, wage_missed: -15, credited: 8, danger: -5, promise_kept: 12, promise_broken: -20 };
const WARNINGS = ["late", "seen_with_vera", "takings_gap", "route_reported"];
const BETRAYALS = ["skim", "sell_maps", "poach", "leave"];
const WARNING_LEVEL = 30, BETRAYAL_LEVEL = 15;

export function hireCrew(id) {
  if (!Object.hasOwn(CREW, id)) throw new Error("Unknown crew member");
  return { id, loyalty: 60, memory: [], warningDay: null, proposal: null };
}

// Input facts are game-decided; their names and day remain available as memories.
export function recordCrewFact(crew, day, fact) {
  if (!Object.hasOwn(EFFECT, fact)) throw new Error("Unknown crew fact");
  const loyalty = Math.max(0, Math.min(100, crew.loyalty + EFFECT[fact]));
  const next = { ...crew, loyalty, memory: [...crew.memory, { day, fact }] };
  if (loyalty > WARNING_LEVEL) { next.warningDay = null; next.proposal = null; }
  return { crew: next, event: { type: "loyalty_changed", crewId: crew.id, day, fact, before: crew.loyalty, after: loyalty } };
}

function pick(values, id, day) {
  let hash = day >>> 0;
  for (const ch of id) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  return values[hash % values.length];
}

// Invoke once per crew member per game day. The caller must stage the warning
// in-world before advancing to another assessment; this module applies no effects.
// A warning precedes a proposal by at least one day, even after a sharp drop.
export function assessCrewDay(crew, day) {
  if (crew.loyalty > WARNING_LEVEL || crew.proposal) return { crew, event: null };
  if (crew.warningDay === null) {
    const event = { type: "crew_warning", crewId: crew.id, day, sign: pick(WARNINGS, crew.id, day) };
    return { crew: { ...crew, warningDay: day }, event };
  }
  if (crew.loyalty <= BETRAYAL_LEVEL && day > crew.warningDay) {
    const event = { type: "betrayal_proposed", crewId: crew.id, day, consequence: pick(BETRAYALS, crew.id, day) };
    return { crew: { ...crew, proposal: { day, consequence: event.consequence } }, event };
  }
  return { crew, event: null };
}
