import { canAddLoanByCount } from '../src/circulation/eligibility';
// Source expectations from the recent unapproved implementation; no runner supplied.
const observedExpectation = canAddLoanByCount(3) === true;
