import request from 'supertest';
import { Application } from 'express';
import { Container } from 'inversify';
import { createContainer } from '../../config/container';
import { createApp } from '../../app';
import { LenderService } from '../../services/LenderService';
import { TYPES } from '../../types/di';

describe('LenderController Integration Tests', () => {
  let app: Application;
  let container: Container;
  let mockLenderService: jest.Mocked<LenderService>;

  beforeEach(() => {
    container = createContainer();
    
    mockLenderService = {
      checkApproval: jest.fn(),
      shareLead: jest.fn(),
      getScreenData: jest.fn(),
      getSupportedLenders: jest.fn().mockReturnValue(['acme-bank', 'quick-loan']),
      isLenderSupported: jest.fn().mockReturnValue(true),
    } as any;

    container.rebind<LenderService>(TYPES.LenderService).toConstantValue(mockLenderService);
    
    app = createApp(container);
  });

  describe('POST /api/v1/checkApproval', () => {
    const validPayload = {
      lenderId: 'acme-bank',
      applicationId: 'app-123',
      applicantData: {
        ssn: '123-45-6789',
        amount: 10000,
      },
    };

    it('should return 200 and approval response on success', async () => {
      const mockResponse = {
        approved: true,
        metadata: { credit_score: 750 },
      };

      mockLenderService.checkApproval.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/api/v1/checkApproval')
        .send(validPayload)
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        data: mockResponse,
        timestamp: expect.any(String),
      });

      expect(mockLenderService.checkApproval).toHaveBeenCalledWith(validPayload);
    });

    it('should return 400 when lenderId is missing', async () => {
      const invalidPayload = { ...validPayload };
      delete (invalidPayload as any).lenderId;

      const response = await request(app)
        .post('/api/v1/checkApproval')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toBe('lenderId is required');
    });

    it('should return 400 when applicationId is missing', async () => {
      const invalidPayload = { ...validPayload };
      delete (invalidPayload as any).applicationId;

      const response = await request(app)
        .post('/api/v1/checkApproval')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toBe('applicationId is required');
    });

    it('should return 400 when applicantData is missing', async () => {
      const invalidPayload = { ...validPayload };
      delete (invalidPayload as any).applicantData;

      const response = await request(app)
        .post('/api/v1/checkApproval')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toBe('applicantData is required and must be an object');
    });
  });

  describe('POST /api/v1/shareLead', () => {
    const validPayload = {
      lenderId: 'acme-bank',
      leadData: {
        email: 'test@example.com',
        phone: '555-1234',
        interest: 'personal-loan',
      },
    };

    it('should return 200 and success response', async () => {
      const mockResponse = {
        success: true,
        leadId: 'lead-123',
        message: 'Lead submitted successfully',
      };

      mockLenderService.shareLead.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/api/v1/shareLead')
        .send(validPayload)
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        data: mockResponse,
        timestamp: expect.any(String),
      });
    });

    it('should return 400 when leadData is missing', async () => {
      const invalidPayload = { ...validPayload };
      delete (invalidPayload as any).leadData;

      await request(app)
        .post('/api/v1/shareLead')
        .send(invalidPayload)
        .expect(400);
    });
  });

  describe('GET /api/v1/getScreenData/:lenderId/:status', () => {
    it('should return screen data for valid parameters', async () => {
      const mockResponse = {
        screen: 'document-upload',
        executor: 'MRD',
        allowed_actions: ['upload_document', 'back'],
        data: {
          required_documents: ['pay_stub'],
        },
      };

      mockLenderService.getScreenData.mockResolvedValue(mockResponse);

      const response = await request(app)
        .get('/api/v1/getScreenData/acme-bank/pending')
        .expect(200);

      expect(response.body).toEqual(mockResponse);
      expect(mockLenderService.getScreenData).toHaveBeenCalledWith({
        lenderId: 'acme-bank',
        applicationStatus: 'pending',
        context: {},
      });
    });

    it('should support POST method with context data', async () => {
      const mockResponse = {
        screen: 'loan-terms',
        executor: 'MRD',
        allowed_actions: ['accept_terms'],
        data: { loan_amount: 10000 },
      };

      const contextData = { approved_amount: 10000 };

      mockLenderService.getScreenData.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/api/v1/getScreenData/acme-bank/approved')
        .send({ context: contextData })
        .expect(200);

      expect(response.body).toEqual(mockResponse);
      expect(mockLenderService.getScreenData).toHaveBeenCalledWith({
        lenderId: 'acme-bank',
        applicationStatus: 'approved',
        context: contextData,
      });
    });
  });

  describe('GET /api/v1/lenders', () => {
    it('should return supported lenders list', async () => {
      const response = await request(app)
        .get('/api/v1/lenders')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        data: {
          supported_lenders: ['acme-bank', 'quick-loan'],
          count: 2,
        },
        timestamp: expect.any(String),
      });
    });
  });

  describe('GET /api/v1/health', () => {
    it('should return health check information', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        service: 'lender-service',
        version: '1.0.0',
        status: 'healthy',
        supported_lenders: ['acme-bank', 'quick-loan'],
        timestamp: expect.any(String),
        uptime: expect.any(Number),
      });
    });
  });

  describe('404 handling', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/api/v1/unknown-endpoint')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(404);
    });
  });
});