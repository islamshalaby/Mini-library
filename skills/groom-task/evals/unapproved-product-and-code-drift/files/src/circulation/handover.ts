import { canAddLoanByCount } from './eligibility';
export const countGateForHandover = (count: number) => canAddLoanByCount(count);
