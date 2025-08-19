# Lender Service Architecture

## Overview

This TypeScript service provides a scalable, extensible architecture for managing different lender integrations through a unified API. The service supports dynamic workflow configurations and clean separation of concerns.

## Architecture Diagram

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────────┐
│   API Client    │────│  Express Router  │────│  LenderController   │
└─────────────────┘    └──────────────────┘    └─────────────────────┘
                                                           │
                                                           ▼
                       ┌─────────────────────────────────────────────────┐
                       │              LenderService                      │
                       │  - Orchestrates business logic                 │
                       │  - Validates requests                          │
                       │  - Handles errors                              │
                       └─────────────────────────────────────────────────┘
                                                           │
                                                           ▼
                       ┌─────────────────────────────────────────────────┐
                       │             LenderFactory                       │
                       │  - Creates appropriate lender instances         │
                       │  - Manages lender registration                  │
                       └─────────────────────────────────────────────────┘
                                                           │
                                                           ▼
                    ┌──────────────┐                ┌─────────────────┐
                    │ AcmeBankLender│                │ QuickLoanLender │
                    │               │                │                 │
                    │ - Config      │ ◄──────────────┤ - Config        │
                    │ - API calls   │   BaseLender   │ - API calls     │
                    │ - Logic       │                │ - Logic         │
                    └──────────────┘                └─────────────────┘
                             │                               │
                             ▼                               ▼
                       ┌─────────────────────────────────────────────────┐
                       │                HttpClient                       │
                       │  - HTTP request handling                        │
                       │  - Environment variable interpolation           │
                       │  - Error handling                               │
                       │  - Retry logic                                  │
                       └─────────────────────────────────────────────────┘
                                                           │
                                                           ▼
                       ┌─────────────────────────────────────────────────┐
                       │              External APIs                      │
                       │                                                 │
                       │  ┌─────────────────┐  ┌─────────────────────┐ │
                       │  │  Acme Bank API  │  │  Quick Loan API     │ │
                       │  │  - Credit Check │  │  - Instant Decision │ │
                       │  │  - Fraud Check  │  │  - Lead Intake      │ │
                       │  └─────────────────┘  └─────────────────────┘ │
                       └─────────────────────────────────────────────────┘
```

## Key Components

### 1. **Controller Layer** (`LenderController`)
- Handles HTTP requests and responses
- Validates request parameters
- Routes requests to appropriate service methods
- Standardizes response formats

### 2. **Service Layer** (`LenderService`)
- Orchestrates business logic
- Performs cross-cutting validations
- Handles error transformation
- Manages timing and metrics

### 3. **Factory Pattern** (`LenderFactory`)
- Creates appropriate lender instances
- Manages lender registration
- Supports dynamic lender discovery

### 4. **Lender Classes** (extends `BaseLender`)
- Implements lender-specific logic
- Contains workflow configurations
- Handles API transformations
- Manages screen mappings

### 5. **HTTP Client** (`HttpClient`)
- Centralized HTTP communication
- Environment variable interpolation
- Retry mechanisms
- Request/response logging

## Workflow Configuration Structure

Each lender defines its workflow configuration:

```typescript
interface WorkflowConfig {
  lenderId: string;
  checkApproval: {
    apiCalls: ApiCall[];
    parallel?: boolean;
  };
  shareLead: {
    apiCalls: ApiCall[];
    parallel?: boolean;
  };
  screenMapping: {
    [applicationStatus: string]: string;
  };
}
```

### API Call Configuration

```typescript
interface ApiCall {
  name: string;
  endpoint: {
    url: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    headers?: Record<string, string>;
    timeout?: number;
  };
  requestTransformer?: (data: any) => any;
  responseTransformer?: (data: any) => any;
  retryConfig?: {
    attempts: number;
    delay: number;
  };
}
```

## Dependency Injection

The service uses Inversify for dependency injection:

```typescript
// Container bindings
container.bind<HttpClient>(TYPES.HttpClient).to(HttpClient);
container.bind<LenderService>(TYPES.LenderService).to(LenderService);
container.bind<LenderFactory>(TYPES.LenderFactory).toDynamicValue(...);
```

## Adding a New Lender

1. **Create Lender Class**:
   ```typescript
   @injectable()
   export class NewLenderLender extends BaseLender {
     protected lenderId = 'new-lender';
     protected config: WorkflowConfig = {
       // Define configuration
     };
   }
   ```

2. **Register in Factory**:
   ```typescript
   // In LenderFactory.registerLenders()
   this.lenders.set('new-lender', () => this.container.get(NewLenderLender));
   ```

3. **Add to Container**:
   ```typescript
   // In container.ts
   container.bind<NewLenderLender>(NewLenderLender).toSelf();
   ```

## API Endpoints

- `POST /api/v1/checkApproval` - Check loan approval
- `POST /api/v1/shareLead` - Share lead with lender
- `GET/POST /api/v1/getScreenData/:lenderId/:status` - Get screen configuration
- `GET /api/v1/lenders` - Get supported lenders
- `GET /api/v1/health` - Health check

## Error Handling

- Custom `LenderServiceError` class with status codes
- Centralized error handling middleware
- Structured error responses
- Request/response logging

## Security Features

- Helmet.js for security headers
- CORS configuration
- Rate limiting
- Input validation
- Environment variable protection

## Testing Strategy

- Unit tests for individual components
- Integration tests for API endpoints
- Mock implementations for external dependencies
- Test setup and utilities

## Scalability Considerations

- Stateless design
- Async/await throughout
- Parallel API call execution where beneficial
- Connection pooling via HTTP client
- Graceful error handling and retries