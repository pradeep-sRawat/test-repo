import 'reflect-metadata';
import { LenderService } from '../../services/LenderService';
import { LenderFactory } from '../../lenders/LenderFactory';
import { AcmeBankLender } from '../../lenders/AcmeBankLender';
import { MockHttpClient } from '../mocks/HttpClient.mock';
import { CheckApprovalRequest, LenderServiceError } from '../../types';

describe('LenderService', () => {
  let lenderService: LenderService;
  let mockLenderFactory: jest.Mocked<LenderFactory>;
  let mockLender: jest.Mocked<AcmeBankLender>;

  beforeEach(() => {
    mockLender = {
      checkApproval: jest.fn(),
      shareLead: jest.fn(),
      getScreenData: jest.fn(),
      getLenderId: jest.fn().mockReturnValue('acme-bank'),
    } as any;

    mockLenderFactory = {
      createLender: jest.fn().mockReturnValue(mockLender),
      getSupportedLenders: jest.fn().mockReturnValue(['acme-bank', 'quick-loan']),
      isLenderSupported: jest.fn().mockReturnValue(true),
    } as any;

    lenderService = new LenderService(mockLenderFactory);
  });

  describe('checkApproval', () => {
    const validRequest: CheckApprovalRequest = {
      lenderId: 'acme-bank',
      applicationId: 'app-123',
      applicantData: { amount: 10000 },
    };

    it('should successfully process approval request', async () => {
      const expectedResponse = {
        approved: true,
        metadata: { credit_score: 750 },
      };

      mockLender.checkApproval.mockResolvedValue(expectedResponse);

      const result = await lenderService.checkApproval(validRequest);

      expect(result.approved).toBe(true);
      expect(result.metadata).toEqual({
        credit_score: 750,
        processing_time_ms: expect.any(Number),
        lender_id: 'acme-bank',
      });
      expect(mockLenderFactory.createLender).toHaveBeenCalledWith('acme-bank');
      expect(mockLender.checkApproval).toHaveBeenCalledWith(validRequest);
    });

    it('should throw error for unsupported lender', async () => {
      mockLenderFactory.isLenderSupported.mockReturnValue(false);
      
      const request = { ...validRequest, lenderId: 'unsupported-lender' };

      await expect(lenderService.checkApproval(request))
        .rejects
        .toThrow('Unsupported lender: unsupported-lender');
    });

    it('should throw error when lenderId is missing', async () => {
      const request = { ...validRequest, lenderId: '' };

      await expect(lenderService.checkApproval(request))
        .rejects
        .toThrow('Lender ID is required');
    });

    it('should handle lender errors gracefully', async () => {
      mockLender.checkApproval.mockRejectedValue(new Error('External API failed'));

      await expect(lenderService.checkApproval(validRequest))
        .rejects
        .toThrow(LenderServiceError);
    });
  });

  describe('getScreenData', () => {
    const validRequest = {
      lenderId: 'acme-bank',
      applicationStatus: 'pending',
      context: {},
    };

    it('should successfully get screen data', async () => {
      const expectedResponse = {
        screen: 'document-upload',
        executor: 'MRD',
        allowed_actions: ['upload_document'],
        data: { required_docs: [] },
      };

      mockLender.getScreenData.mockResolvedValue(expectedResponse);

      const result = await lenderService.getScreenData(validRequest);

      expect(result.screen).toBe('document-upload');
      expect(result.data.processing_time_ms).toBeDefined();
      expect(result.data.request_timestamp).toBeDefined();
      expect(mockLender.getScreenData).toHaveBeenCalledWith(validRequest);
    });

    it('should throw error when application status is missing', async () => {
      const request = { ...validRequest, applicationStatus: '' };

      await expect(lenderService.getScreenData(request))
        .rejects
        .toThrow('Application status is required');
    });
  });

  describe('utility methods', () => {
    it('should return supported lenders', () => {
      const lenders = lenderService.getSupportedLenders();
      expect(lenders).toEqual(['acme-bank', 'quick-loan']);
    });

    it('should check if lender is supported', () => {
      expect(lenderService.isLenderSupported('acme-bank')).toBe(true);
      
      mockLenderFactory.isLenderSupported.mockReturnValue(false);
      expect(lenderService.isLenderSupported('unknown-lender')).toBe(false);
    });
  });
});