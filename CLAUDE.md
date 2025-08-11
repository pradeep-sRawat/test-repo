# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

This is a configurable TypeScript service for handling multiple lender integrations. The service exposes unified API routes that internally call different lender APIs with varying payload structures.

## Architecture

### Core Components

- **BaseLender**: Abstract class that all lender implementations extend
- **LenderRegistry**: Manages all configured lenders and their health status
- **LoanService**: Business logic for processing loan applications across multiple lenders
- **LoanController**: HTTP request handlers for the API endpoints

### Key Design Patterns

- **Strategy Pattern**: Each lender implements the same interface but with different internal logic
- **Registry Pattern**: Centralized management of lender instances
- **Configuration-driven**: New lenders can be added by configuration without code changes
- **Health Monitoring**: Built-in health checks for all integrated lenders

## Common Development Commands

```bash
# Install dependencies
npm install

# Development with hot reload
npm run dev

# Build TypeScript to JavaScript
npm run build

# Start production server
npm start

# Run linting
npm run lint

# Run tests
npm run test
```

## API Endpoints

- `POST /api/v1/loans/apply` - Apply for loan across all lenders
- `POST /api/v1/loans/apply/:lenderId` - Apply to specific lender
- `GET /api/v1/loans/health` - Check lender health status
- `GET /api/v1/loans/lenders` - Get available lenders
- `GET /health` - Service health check

## Adding New Lenders

1. Create new lender class extending `BaseLender` in `src/lenders/`
2. Add configuration to `LenderRegistry.loadLenderConfigs()`
3. Update the factory method in `LenderRegistry.createLenderInstance()`
4. Configure environment variables for the new lender

## Environment Configuration

Copy `.env.example` to `.env` and configure:
- Lender API endpoints and keys
- Enable/disable specific lenders
- Service port and settings

## Git Information

- Main branch: main
- Current working branch: pradep-test