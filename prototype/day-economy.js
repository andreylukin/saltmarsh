// Standalone day rules. Amounts are pounds; morning time is minutes after midnight.
// The £100 instalment and arrears policy are provisional: the design specifies
// a £400 principal and Saturday payments, but not their amount or penalties.
// A 9am morning start is provisional as well; the 1pm closing is specified.
export const LOAN_PRINCIPAL = 400;
export const WEEKLY_INSTALMENT = 100;
export const EXCHANGE_CLOSE = 13 * 60;
export const SHOP_SECONDS = 180;
export const SEASON_DAYS = 30;

// cash is the company's existing cash; starting the loan does not add it again.
export function createDayEconomy(cash) {
  return { day: 1, cash, loan: { principal: LOAN_PRINCIPAL, arrears: 0, missedPayments: 0 }, morningMinutes: 9 * 60, shopSecondsRemaining: SHOP_SECONDS, seasonComplete: false };
}

export function exchangeOpen(state) {
  return !state.seasonComplete && state.morningMinutes < EXCHANGE_CLOSE;
}

// The caller supplies the duration of the chosen errand, in game minutes.
export function spendMorning(state, minutes) {
  if (state.seasonComplete) return state;
  return { ...state, morningMinutes: Math.min(EXCHANGE_CLOSE, state.morningMinutes + Math.max(0, minutes)) };
}

// Called only while the shop is open and not paused, with elapsed real seconds.
export function spendShopTime(state, seconds) {
  if (state.seasonComplete) return state;
  return { ...state, shopSecondsRemaining: Math.max(0, state.shopSecondsRemaining - Math.max(0, seconds)) };
}

// Day 1 is Sunday 29 July 1979; the first Saturday is day 7.
// Returns a factual event the Gazette may use, never prose that changes state.
export function finishDay(state) {
  if (state.seasonComplete) return { state, event: null };
  let cash = state.cash, loan = { ...state.loan }, event = null;
  if (state.day % 7 === 0 && loan.principal > 0) {
    const due = Math.min(loan.principal, WEEKLY_INSTALMENT + loan.arrears);
    const paid = Math.min(Math.max(0, cash), due);
    cash -= paid; loan.principal -= paid; loan.arrears = due - paid;
    if (loan.arrears > 0) loan.missedPayments++;
    event = { type: loan.arrears > 0 ? "loan_missed" : "loan_paid", day: state.day, due, paid, arrears: loan.arrears, remaining: loan.principal };
  }
  const seasonComplete = state.day >= SEASON_DAYS;
  return { state: { ...state, cash, loan, day: seasonComplete ? state.day : state.day + 1, morningMinutes: 9 * 60, shopSecondsRemaining: SHOP_SECONDS, seasonComplete }, event };
}
