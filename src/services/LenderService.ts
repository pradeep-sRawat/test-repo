import { injectable, inject } from 'inversify';
import { TYPES } from '../types/di';
import { LenderFactory } from '../lenders/LenderFactory';
import {
  CheckApprovalRequest,
  CheckApprovalResponse,
  ShareLeadRequest,
  ShareLeadResponse,
  GetScreenDataRequest,
  GetScreenDataResponse,
  LenderServiceError,
} from '../types';

@injectable()
export class LenderService {
  constructor(
    @inject(TYPES.LenderFactory) private lenderFactory: LenderFactory
  ) {}

  async checkApproval(request: CheckApprovalRequest): Promise<CheckApprovalResponse> {
    this.validateLenderId(request.lenderId);
    
    try {
      const lender = this.lenderFactory.createLender(request.lenderId);
      const startTime = Date.now();
      
      const response = await lender.checkApproval(request);
      
      const duration = Date.now() - startTime;
      console.log(`[LenderService] checkApproval completed for ${request.lenderId} in ${duration}ms`);
      
      return {
        ...response,
        metadata: {
          ...response.metadata,
          processing_time_ms: duration,
          lender_id: request.lenderId,
        },
      };
    } catch (error) {
      console.error(`[LenderService] checkApproval failed for ${request.lenderId}:`, error);
      
      if (error instanceof LenderServiceError) {
        throw error;
      }
      
      throw new LenderServiceError(
        `Check approval service error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500,
        request.lenderId,
        'checkApproval'
      );
    }
  }

  async shareLead(request: ShareLeadRequest): Promise<ShareLeadResponse> {
    this.validateLenderId(request.lenderId);
    
    try {
      const lender = this.lenderFactory.createLender(request.lenderId);
      const startTime = Date.now();
      
      const response = await lender.shareLead(request);
      
      const duration = Date.now() - startTime;
      console.log(`[LenderService] shareLead completed for ${request.lenderId} in ${duration}ms`);
      
      return response;
    } catch (error) {
      console.error(`[LenderService] shareLead failed for ${request.lenderId}:`, error);
      
      if (error instanceof LenderServiceError) {
        throw error;
      }
      
      throw new LenderServiceError(
        `Share lead service error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500,
        request.lenderId,
        'shareLead'
      );
    }
  }

  async getScreenData(request: GetScreenDataRequest): Promise<GetScreenDataResponse> {
    this.validateLenderId(request.lenderId);
    
    if (!request.applicationStatus) {
      throw new LenderServiceError(
        'Application status is required',
        400,
        request.lenderId,
        'getScreenData'
      );
    }
    
    try {
      const lender = this.lenderFactory.createLender(request.lenderId);
      const startTime = Date.now();
      
      const response = await lender.getScreenData(request);
      
      const duration = Date.now() - startTime;
      console.log(`[LenderService] getScreenData completed for ${request.lenderId} in ${duration}ms`);
      
      return {
        ...response,
        data: {
          ...response.data,
          processing_time_ms: duration,
          request_timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error(`[LenderService] getScreenData failed for ${request.lenderId}:`, error);
      
      if (error instanceof LenderServiceError) {
        throw error;
      }
      
      throw new LenderServiceError(
        `Get screen data service error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500,
        request.lenderId,
        'getScreenData'
      );
    }
  }

  getSupportedLenders(): string[] {
    return this.lenderFactory.getSupportedLenders();
  }

  isLenderSupported(lenderId: string): boolean {
    return this.lenderFactory.isLenderSupported(lenderId);
  }

  private validateLenderId(lenderId: string): void {
    if (!lenderId) {
      throw new LenderServiceError('Lender ID is required', 400);
    }

    if (!this.lenderFactory.isLenderSupported(lenderId)) {
      throw new LenderServiceError(
        `Unsupported lender: ${lenderId}. Supported lenders: ${this.getSupportedLenders().join(', ')}`,
        400,
        lenderId
      );
    }
  }
}