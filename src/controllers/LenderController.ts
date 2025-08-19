import { Request, Response, NextFunction } from 'express';
import { injectable, inject } from 'inversify';
import { TYPES } from '../types/di';
import { LenderService } from '../services/LenderService';
import {
  CheckApprovalRequest,
  ShareLeadRequest,
  GetScreenDataRequest,
  LenderServiceError,
} from '../types';

@injectable()
export class LenderController {
  constructor(
    @inject(TYPES.LenderService) private lenderService: LenderService
  ) {}

  checkApproval = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const request: CheckApprovalRequest = {
        lenderId: req.body.lenderId || req.params.lenderId,
        applicationId: req.body.applicationId,
        applicantData: req.body.applicantData || {},
      };

      this.validateCheckApprovalRequest(request);

      const response = await this.lenderService.checkApproval(request);
      
      res.status(200).json({
        success: true,
        data: response,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };

  shareLead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const request: ShareLeadRequest = {
        lenderId: req.body.lenderId || req.params.lenderId,
        leadData: req.body.leadData || {},
      };

      this.validateShareLeadRequest(request);

      const response = await this.lenderService.shareLead(request);
      
      res.status(200).json({
        success: true,
        data: response,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };

  getScreenData = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const request: GetScreenDataRequest = {
        lenderId: req.params.lenderId || req.query.lenderId as string,
        applicationStatus: req.params.status || req.query.status as string,
        context: req.body.context || req.query.context || {},
      };

      this.validateGetScreenDataRequest(request);

      const response = await this.lenderService.getScreenData(request);
      
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  getSupportedLenders = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const lenders = this.lenderService.getSupportedLenders();
      
      res.status(200).json({
        success: true,
        data: {
          supported_lenders: lenders,
          count: lenders.length,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };

  healthCheck = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const lenders = this.lenderService.getSupportedLenders();
      
      res.status(200).json({
        success: true,
        service: 'lender-service',
        version: '1.0.0',
        status: 'healthy',
        supported_lenders: lenders,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      });
    } catch (error) {
      next(error);
    }
  };

  private validateCheckApprovalRequest(request: CheckApprovalRequest): void {
    if (!request.lenderId) {
      throw new LenderServiceError('lenderId is required', 400);
    }
    
    if (!request.applicationId) {
      throw new LenderServiceError('applicationId is required', 400);
    }
    
    if (!request.applicantData || typeof request.applicantData !== 'object') {
      throw new LenderServiceError('applicantData is required and must be an object', 400);
    }
  }

  private validateShareLeadRequest(request: ShareLeadRequest): void {
    if (!request.lenderId) {
      throw new LenderServiceError('lenderId is required', 400);
    }
    
    if (!request.leadData || typeof request.leadData !== 'object') {
      throw new LenderServiceError('leadData is required and must be an object', 400);
    }
  }

  private validateGetScreenDataRequest(request: GetScreenDataRequest): void {
    if (!request.lenderId) {
      throw new LenderServiceError('lenderId is required', 400);
    }
    
    if (!request.applicationStatus) {
      throw new LenderServiceError('applicationStatus is required', 400);
    }
  }
}