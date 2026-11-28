import assert from "node:assert/strict";
import { createDayEconomy, exchangeOpen, spendMorning, spendShopTime, finishDay } from "../prototype/day-economy.js";

let state = createDayEconomy(450);
assert.equal(state.loan.principal, 400);
assert.equal(exchangeOpen(state), true);
state = spendMorning(state, 239);
assert.equal(exchangeOpen(state), true);
state = spendMorning(state, 1);
assert.equal(exchangeOpen(state), false, "Exchange closes at 1pm");
assert.equal(spendMorning(state, 60).morningMinutes, 780, "morning clock stops at closing");
assert.equal(spendShopTime(state, 181).shopSecondsRemaining, 0);
for (let i = 0; i < 6; i++) { const result = finishDay(state); assert.equal(result.event, null); state = result.state; }
assert.equal(state.day, 7);
assert.equal(state.morningMinutes, 540);
assert.equal(state.shopSecondsRemaining, 180);
let result = finishDay(state);
assert.deepEqual(result.event, { type: "loan_paid", day: 7, due: 100, paid: 100, arrears: 0, remaining: 300 });
assert.equal(result.state.cash, 350);

state = { ...result.state, day: 14, cash: 35 };
result = finishDay(state);
assert.deepEqual(result.event, { type: "loan_missed", day: 14, due: 100, paid: 35, arrears: 65, remaining: 265 });
assert.equal(result.state.cash, 0);
assert.equal(result.state.loan.missedPayments, 1);
state = { ...result.state, day: 21, cash: 200 };
result = finishDay(state);
assert.equal(result.event.due, 165, "unpaid balance carries into the next instalment");
assert.equal(result.event.type, "loan_paid");
assert.equal(result.state.loan.arrears, 0);
assert.equal(result.state.loan.principal, 100);
state = { ...result.state, day: 28, cash: 100 };
result = finishDay(state);
assert.equal(result.state.loan.principal, 0);
assert.equal(finishDay({ ...result.state, day: 30 }).state.seasonComplete, true);
state = finishDay({ ...result.state, day: 30 }).state;
assert.equal(finishDay(state).state, state, "completed seasons cannot advance or charge again");
console.log("day clock and provisional loan repayment: ok");
