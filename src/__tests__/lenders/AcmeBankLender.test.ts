import 'reflect-metadata';
import { AcmeBankLender } from '../../lenders/AcmeBankLender';
import { MockHttpClient } from '../mocks/HttpClient.mock';
import { CheckApprovalRequest, LenderServiceError } from '../../types';

describe('AcmeBankLender', () => {
  let lender: AcmeBankLender;
  let mockHttpClient: MockHttpClient;

  beforeEach(() => {
    mockHttpClient = new MockHttpClient();
    lender = new AcmeBankLender(mockHttpClient);
  });

  afterEach(() => {
    mockHttpClient.clearMocks();
  });

  describe('checkApproval', () => {
    const validRequest: CheckApprovalRequest = {
      lenderId: 'acme-bank',
      applicationId: 'app-123',
      applicantData: {
        ssn: '123-45-6789',
        phone: '555-1234',
        email: 'test@example.com',
        amount: 10000,
      },
    };

    it('should approve application with good credit and low fraud score', async () => {
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/credit/check',
        { credit_score: 750, risk_assessment: 'low' }
      );
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/fraud/verify',
        { score: 0.1, risk_flags: [] }
      );

      const result = await lender.checkApproval(validRequest);

      expect(result.approved).toBe(true);
      expect(result.reasons).toBeUndefined();
      expect(result.metadata).toEqual({
        credit_score: 750,
        fraud_score: 0.1,
        risk_level: 'low',
        fraud_flags: [],
      });
    });

    it('should reject application with poor credit score', async () => {
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/credit/check',
        { credit_score: 600, risk_assessment: 'high' }
      );
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/fraud/verify',
        { score: 0.1, risk_flags: [] }
      );

      const result = await lender.checkApproval(validRequest);

      expect(result.approved).toBe(false);
      expect(result.reasons).toContain('Credit score below minimum threshold');
    });

    it('should reject application with high fraud score', async () => {
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/credit/check',
        { credit_score: 750, risk_assessment: 'low' }
      );
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/fraud/verify',
        { score: 0.8, risk_flags: ['suspicious_activity'] }
      );

      const result = await lender.checkApproval(validRequest);

      expect(result.approved).toBe(false);
      expect(result.reasons).toContain('High fraud risk detected');
    });

    it('should handle API failure gracefully', async () => {
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/credit/check',
        new Error('API unavailable')
      );

      const result = await lender.checkApproval(validRequest);

      expect(result.approved).toBe(false);
      expect(result.reasons).toContain('Unable to complete verification checks');
    });

    it('should validate lender ID', async () => {
      const invalidRequest = { ...validRequest, lenderId: 'wrong-lender' };

      await expect(lender.checkApproval(invalidRequest))
        .rejects
        .toThrow(LenderServiceError);
    });
  });

  describe('getScreenData', () => {
    it('should return correct screen data for document-upload status', async () => {
      const request = {
        lenderId: 'acme-bank',
        applicationStatus: 'pending',
        context: {},
      };

      const result = await lender.getScreenData(request);

      expect(result.screen).toBe('document-upload');
      expect(result.executor).toBe('MRD');
      expect(result.allowed_actions).toContain('upload_document');
      expect(result.data.required_documents).toEqual([
        'pay_stub',
        'bank_statement',
        'tax_return',
        'identity_verification',
      ]);
    });

    it('should throw error for unmapped application status', async () => {
      const request = {
        lenderId: 'acme-bank',
        applicationStatus: 'unknown_status',
        context: {},
      };

      await expect(lender.getScreenData(request))
        .rejects
        .toThrow('No screen mapping found for status: unknown_status');
    });
  });

  describe('API call execution', () => {
    it('should make parallel API calls when configured', async () => {
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/credit/check',
        { credit_score: 750 }
      );
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/fraud/verify',
        { score: 0.1 }
      );

      await lender.checkApproval(validRequest);

      const callHistory = mockHttpClient.getCallHistory();
      expect(callHistory).toHaveLength(2);
      expect(callHistory.some(call => call.url.includes('credit/check'))).toBe(true);
      expect(callHistory.some(call => call.url.includes('fraud/verify'))).toBe(true);
    });

    it('should transform request data correctly', async () => {
      mockHttpClient.setMockResponse(
        'https://api.acmebank.com/v1/credit/check',
        { credit_score: 750 }
      );

      await lender.checkApproval(validRequest);

      const callHistory = mockHttpClient.getCallHistory();
      const creditCall = callHistory.find(call => call.url.includes('credit/check'));
      
      expect(creditCall?.data).toEqual({
        applicant_id: 'app-123',
        personal_info: validRequest.applicantData,
        requested_amount: 10000,
      });
    });
  });
});