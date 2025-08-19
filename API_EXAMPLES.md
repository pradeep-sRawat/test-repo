# API Usage Examples

## Base URL
```
http://localhost:3000/api/v1
```

## 1. Check Approval

### Request
```bash
curl -X POST http://localhost:3000/api/v1/checkApproval \
  -H "Content-Type: application/json" \
  -d '{
    "lenderId": "acme-bank",
    "applicationId": "app-12345",
    "applicantData": {
      "ssn": "123-45-6789",
      "phone": "555-0123",
      "email": "john.doe@example.com",
      "amount": 15000,
      "annual_income": 75000,
      "employment_status": "employed"
    }
  }'
```

### Response
```json
{
  "success": true,
  "data": {
    "approved": true,
    "reasons": null,
    "metadata": {
      "credit_score": 750,
      "fraud_score": 0.1,
      "risk_level": "low",
      "fraud_flags": [],
      "processing_time_ms": 1250,
      "lender_id": "acme-bank"
    }
  },
  "timestamp": "2024-01-15T10:30:45.123Z"
}
```

### Rejection Response
```json
{
  "success": true,
  "data": {
    "approved": false,
    "reasons": [
      "Credit score below minimum threshold",
      "High fraud risk detected"
    ],
    "metadata": {
      "credit_score": 580,
      "fraud_score": 0.7,
      "risk_level": "high",
      "fraud_flags": ["suspicious_activity", "inconsistent_data"],
      "processing_time_ms": 850,
      "lender_id": "acme-bank"
    }
  },
  "timestamp": "2024-01-15T10:30:45.123Z"
}
```

## 2. Share Lead

### Request
```bash
curl -X POST http://localhost:3000/api/v1/shareLead \
  -H "Content-Type: application/json" \
  -d '{
    "lenderId": "quick-loan",
    "leadData": {
      "email": "jane.smith@example.com",
      "phone": "555-0987",
      "first_name": "Jane",
      "last_name": "Smith",
      "loan_amount": 8000,
      "loan_purpose": "debt_consolidation",
      "annual_income": 65000,
      "credit_range": "good"
    }
  }'
```

### Response
```json
{
  "success": true,
  "data": {
    "success": true,
    "leadId": "ql-lead-78901",
    "message": "Lead successfully submitted and team notified"
  },
  "timestamp": "2024-01-15T10:32:15.456Z"
}
```

## 3. Get Screen Data

### GET Request
```bash
curl "http://localhost:3000/api/v1/getScreenData/acme-bank/pending"
```

### POST Request with Context
```bash
curl -X POST http://localhost:3000/api/v1/getScreenData/acme-bank/approved \
  -H "Content-Type: application/json" \
  -d '{
    "context": {
      "approved_amount": 12000,
      "monthly_payment": 245.50,
      "rejection_reason": null
    }
  }'
```

### Response - Document Upload Screen
```json
{
  "screen": "document-upload",
  "executor": "MRD",
  "allowed_actions": [
    "back",
    "help",
    "contact_support",
    "upload_document",
    "skip_optional",
    "save_draft"
  ],
  "data": {
    "lender_name": "Acme Bank",
    "lender_id": "acme-bank",
    "timestamp": "2024-01-15T10:35:20.789Z",
    "required_documents": [
      "pay_stub",
      "bank_statement",
      "tax_return",
      "identity_verification"
    ],
    "upload_endpoint": "/api/documents/upload",
    "max_file_size": "5MB",
    "processing_time_ms": 45,
    "request_timestamp": "2024-01-15T10:35:20.789Z"
  }
}
```

### Response - Loan Terms Screen
```json
{
  "screen": "loan-terms",
  "executor": "MRD",
  "allowed_actions": [
    "back",
    "help",
    "contact_support",
    "accept_terms",
    "request_modification",
    "decline"
  ],
  "data": {
    "lender_name": "Acme Bank",
    "lender_id": "acme-bank",
    "timestamp": "2024-01-15T10:35:20.789Z",
    "interest_rate": "4.5%",
    "loan_amount": 12000,
    "term_months": 60,
    "monthly_payment": 245.50,
    "terms_url": "https://acmebank.com/terms",
    "processing_time_ms": 38,
    "request_timestamp": "2024-01-15T10:35:20.789Z"
  }
}
```

## 4. Get Supported Lenders

### Request
```bash
curl http://localhost:3000/api/v1/lenders
```

### Response
```json
{
  "success": true,
  "data": {
    "supported_lenders": [
      "acme-bank",
      "quick-loan"
    ],
    "count": 2
  },
  "timestamp": "2024-01-15T10:36:45.234Z"
}
```

## 5. Health Check

### Request
```bash
curl http://localhost:3000/api/v1/health
```

### Response
```json
{
  "success": true,
  "service": "lender-service",
  "version": "1.0.0",
  "status": "healthy",
  "supported_lenders": [
    "acme-bank",
    "quick-loan"
  ],
  "timestamp": "2024-01-15T10:37:12.567Z",
  "uptime": 3600.5
}
```

## Error Responses

### 400 - Bad Request
```json
{
  "success": false,
  "error": {
    "message": "lenderId is required",
    "code": 400
  },
  "timestamp": "2024-01-15T10:38:00.123Z"
}
```

### 400 - Unsupported Lender
```json
{
  "success": false,
  "error": {
    "message": "Unsupported lender: unknown-lender. Supported lenders: acme-bank, quick-loan",
    "code": 400,
    "lender_id": "unknown-lender"
  },
  "timestamp": "2024-01-15T10:38:30.456Z"
}
```

### 404 - Not Found
```json
{
  "success": false,
  "error": {
    "message": "Route GET /api/v1/unknown-endpoint not found",
    "code": 404
  },
  "timestamp": "2024-01-15T10:39:00.789Z"
}
```

### 500 - Internal Server Error
```json
{
  "success": false,
  "error": {
    "message": "Check approval failed: External API timeout",
    "code": 500,
    "lender_id": "acme-bank",
    "operation": "checkApproval"
  },
  "timestamp": "2024-01-15T10:39:30.012Z"
}
```

## Environment Variables Required

```bash
# Required for production
API_KEY=your_acme_bank_api_key
QUICK_LOAN_API_KEY=your_quick_loan_api_key

# Optional configurations
PORT=3000
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com
RATE_LIMIT_MAX=1000
```