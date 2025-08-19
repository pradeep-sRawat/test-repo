import { injectable, Container } from 'inversify';
import { BaseLender } from './BaseLender';
import { AcmeBankLender } from './AcmeBankLender';
import { QuickLoanLender } from './QuickLoanLender';
import { LenderServiceError } from '../types';

@injectable()
export class LenderFactory {
  private lenders = new Map<string, () => BaseLender>();
  private container: Container;

  constructor(container: Container) {
    this.container = container;
    this.registerLenders();
  }

  private registerLenders(): void {
    this.lenders.set('acme-bank', () => this.container.get(AcmeBankLender));
    this.lenders.set('quick-loan', () => this.container.get(QuickLoanLender));
  }

  createLender(lenderId: string): BaseLender {
    const lenderFactory = this.lenders.get(lenderId);
    
    if (!lenderFactory) {
      throw new LenderServiceError(
        `Unsupported lender: ${lenderId}`,
        400,
        lenderId
      );
    }

    return lenderFactory();
  }

  getSupportedLenders(): string[] {
    return Array.from(this.lenders.keys());
  }

  isLenderSupported(lenderId: string): boolean {
    return this.lenders.has(lenderId);
  }
}