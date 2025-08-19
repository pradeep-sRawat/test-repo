# Project Folder Structure

```
src/
├── controllers/              # HTTP request handlers
│   └── LenderController.ts   # Main API controller
├── services/                 # Business logic layer
│   └── LenderService.ts      # Orchestrates lender operations
├── lenders/                  # Lender implementations
│   ├── BaseLender.ts         # Abstract base class
│   ├── AcmeBankLender.ts     # Acme Bank implementation
│   ├── QuickLoanLender.ts    # Quick Loan implementation
│   └── LenderFactory.ts      # Factory for creating lenders
├── middleware/               # Express middleware
│   ├── errorHandler.ts       # Error handling middleware
│   └── requestLogger.ts      # Request logging middleware
├── routes/                   # API route definitions
│   └── lenderRoutes.ts       # Lender-related routes
├── utils/                    # Utility classes
│   └── HttpClient.ts         # HTTP client with retry logic
├── types/                    # TypeScript type definitions
│   ├── index.ts              # Main types and interfaces
│   └── di.ts                 # Dependency injection symbols
├── config/                   # Configuration files
│   ├── container.ts          # DI container setup
│   └── env.ts                # Environment configuration
├── __tests__/                # Test files
│   ├── setup.ts              # Test setup
│   ├── mocks/                # Mock implementations
│   │   └── HttpClient.mock.ts
│   ├── controllers/          # Controller tests
│   │   └── LenderController.test.ts
│   ├── services/             # Service tests
│   │   └── LenderService.test.ts
│   └── lenders/              # Lender tests
│       └── AcmeBankLender.test.ts
├── app.ts                    # Express app setup
└── index.ts                  # Application entry point

# Root level files
├── package.json              # Dependencies and scripts
├── tsconfig.json             # TypeScript configuration
├── jest.config.js            # Jest testing configuration
├── .eslintrc.js              # ESLint configuration
├── .gitignore                # Git ignore rules
├── .env.example              # Environment variables example
├── README.md                 # Project documentation
├── ARCHITECTURE.md           # Architecture documentation
├── API_EXAMPLES.md           # API usage examples
└── CLAUDE.md                 # Claude Code instructions
```

## Key Design Principles

### 1. **Separation of Concerns**
- Controllers handle HTTP concerns only
- Services contain business logic
- Lenders encapsulate lender-specific logic
- Utilities provide shared functionality

### 2. **Dependency Injection**
- All components use constructor injection
- Container configuration in `/config/container.ts`
- Type symbols in `/types/di.ts`

### 3. **Factory Pattern**
- `LenderFactory` creates appropriate lender instances
- Easy registration of new lenders
- Centralized lender management

### 4. **Abstract Base Class**
- `BaseLender` defines contract for all lenders
- Common functionality implemented once
- Enforces consistent interface

### 5. **Configuration-Driven**
- Each lender has its own workflow configuration
- Dynamic API call execution based on config
- Screen mappings configurable per lender

### 6. **Testing Strategy**
- Unit tests for individual components
- Integration tests for API endpoints
- Mock implementations for external dependencies
- Test setup utilities for consistency

## File Naming Conventions

- **PascalCase**: Class names and main files (`LenderService.ts`)
- **camelCase**: Instance variables and methods
- **kebab-case**: URL routes and endpoints
- **UPPER_SNAKE_CASE**: Environment variables and constants
- **lowercase**: Directories and utility files

## Import Organization

```typescript
// 1. External libraries
import { injectable, inject } from 'inversify';
import express from 'express';

// 2. Internal types and interfaces
import { TYPES } from '../types/di';
import { LenderServiceError } from '../types';

// 3. Internal modules
import { BaseLender } from './BaseLender';
import { HttpClient } from '../utils/HttpClient';
```