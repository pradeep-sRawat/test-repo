import 'reflect-metadata';

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  process.env.API_KEY = 'test-api-key';
  process.env.QUICK_LOAN_API_KEY = 'test-quick-loan-key';
});