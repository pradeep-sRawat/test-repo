# Lender Service

This service exposes two main APIs for lenders:

- `POST /checkApproval` — Runs a configurable workflow of API calls for a given lender to check approval.
- `POST /shareLead` — Runs a configurable workflow of API calls for a given lender to share a lead.

## Project Structure

- `src/lenders/` — Contains a class for each lender (e.g., `LenderA`, `LenderB`).
- `src/LenderFactory.ts` — Returns the correct lender class instance.
- `src/workflowConfig.ts` — Defines the workflow steps for each lender and API.
- `src/LenderService.ts` — Express service exposing the endpoints.
- `src/index.ts` — Entry point.

## Workflow Config

Each lender has a workflow config specifying which API steps to run for each endpoint. Example:

```ts
export const lenderWorkflows = [
  {
    lender: 'LenderA',
    checkApproval: [
      { name: 'checkEligibility', endpoint: '/api/eligibility' },
      { name: 'checkCredit', endpoint: '/api/credit' },
    ],
    shareLead: [
      { name: 'shareLead', endpoint: '/api/share' },
    ],
  },
  // ...more lenders
];
```

## Example Request

POST `/checkApproval`
```json
{
  "lender": "LenderA",
  "payload": { "leadId": 123, "amount": 50000 }
}
```

POST `/shareLead`
```json
{
  "lender": "LenderB",
  "payload": { "leadId": 456, "contact": "test@example.com" }
}
```

## Running the Service

1. Install dependencies:
   ```sh
   npm install
   ```
2. Start the service:
   ```sh
   npm run start
   ```
3. The service will be available at `http://localhost:3000`.
