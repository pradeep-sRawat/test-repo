
import { LenderA } from './lenders/LenderA';
import { LenderB } from './lenders/LenderB';
import { LenderBase } from './LenderBase';

export function getLenderInstance(lender: string): LenderBase | null {
  switch (lender) {
    case 'LenderA':
      return new LenderA();
    case 'LenderB':
      return new LenderB();
    default:
      return null;
  }
}
