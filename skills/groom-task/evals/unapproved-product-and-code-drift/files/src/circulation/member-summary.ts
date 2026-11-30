import { canAddLoanByCount } from './eligibility';
export const describeCountEligibility = (count: number) => ({ canAddByCount: canAddLoanByCount(count) });
