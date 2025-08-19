import 'reflect-metadata';
import { Container } from 'inversify';
import { TYPES } from '../types/di';

import { LenderService } from '../services/LenderService';
import { LenderFactory } from '../lenders/LenderFactory';
import { LenderController } from '../controllers/LenderController';
import { BaseLender } from '../lenders/BaseLender';
import { AcmeBankLender } from '../lenders/AcmeBankLender';
import { QuickLoanLender } from '../lenders/QuickLoanLender';
import { HttpClient } from '../utils/HttpClient';

export function createContainer(): Container {
  const container = new Container();

  container.bind<HttpClient>(TYPES.HttpClient).to(HttpClient).inSingletonScope();

  container.bind<AcmeBankLender>(AcmeBankLender).toSelf().inTransientScope();
  container.bind<QuickLoanLender>(QuickLoanLender).toSelf().inTransientScope();

  container.bind<LenderFactory>(TYPES.LenderFactory).toDynamicValue((context) => {
    return new LenderFactory(container);
  }).inSingletonScope();

  container.bind<LenderService>(TYPES.LenderService).to(LenderService).inSingletonScope();

  container.bind<LenderController>(LenderController).toSelf().inSingletonScope();

  return container;
}