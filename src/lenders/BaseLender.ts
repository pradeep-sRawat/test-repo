import { injectable, inject } from 'inversify';
import { TYPES } from '../types/di';
import {
  WorkflowConfig,
  CheckApprovalRequest,
  CheckApprovalResponse,
  ShareLeadRequest,
  ShareLeadResponse,
  GetScreenDataRequest,
  GetScreenDataResponse,
  ApiCall,
  ApiCallResult,
  LenderServiceError,
} from '../types';
import { HttpClient } from '../utils/HttpClient';

@injectable()
export abstract class BaseLender {
  protected abstract lenderId: string;
  protected abstract config: WorkflowConfig;

  constructor(
    @inject(TYPES.HttpClient) protected httpClient: HttpClient
  ) {}

  abstract validateRequest(request: any): Promise<void>;

  async checkApproval(request: CheckApprovalRequest): Promise<CheckApprovalResponse> {
    try {
      await this.validateRequest(request);
      
      const { apiCalls, parallel = false } = this.config.checkApproval;
      const results = parallel 
        ? await this.executeApiCallsInParallel(apiCalls, request)
        : await this.executeApiCallsSequentially(apiCalls, request);

      return await this.processCheckApprovalResults(results, request);
    } catch (error) {
      throw new LenderServiceError(
        `Check approval failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500,
        this.lenderId,
        'checkApproval'
      );
    }
  }

  async shareLead(request: ShareLeadRequest): Promise<ShareLeadResponse> {
    try {
      await this.validateRequest(request);
      
      const { apiCalls, parallel = false } = this.config.shareLead;
      const results = parallel 
        ? await this.executeApiCallsInParallel(apiCalls, request)
        : await this.executeApiCallsSequentially(apiCalls, request);

      return await this.processShareLeadResults(results, request);
    } catch (error) {
      throw new LenderServiceError(
        `Share lead failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500,
        this.lenderId,
        'shareLead'
      );
    }
  }

  async getScreenData(request: GetScreenDataRequest): Promise<GetScreenDataResponse> {
    try {
      const screen = this.config.screenMapping[request.applicationStatus];
      
      if (!screen) {
        throw new LenderServiceError(
          `No screen mapping found for status: ${request.applicationStatus}`,
          400,
          this.lenderId,
          'getScreenData'
        );
      }

      const screenData = await this.buildScreenData(request, screen);
      
      return {
        screen,
        executor: 'MRD',
        allowed_actions: await this.getAllowedActions(request, screen),
        data: screenData,
      };
    } catch (error) {
      throw new LenderServiceError(
        `Get screen data failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500,
        this.lenderId,
        'getScreenData'
      );
    }
  }

  protected async executeApiCallsInParallel(
    apiCalls: ApiCall[],
    requestData: any
  ): Promise<ApiCallResult[]> {
    const promises = apiCalls.map(call => this.executeApiCall(call, requestData));
    const results = await Promise.allSettled(promises);
    
    return results.map((result, index) => ({
      name: apiCalls[index].name,
      success: result.status === 'fulfilled',
      data: result.status === 'fulfilled' ? result.value : undefined,
      error: result.status === 'rejected' ? result.reason?.message : undefined,
    }));
  }

  protected async executeApiCallsSequentially(
    apiCalls: ApiCall[],
    requestData: any
  ): Promise<ApiCallResult[]> {
    const results: ApiCallResult[] = [];
    
    for (const call of apiCalls) {
      try {
        const data = await this.executeApiCall(call, requestData);
        results.push({
          name: call.name,
          success: true,
          data,
        });
      } catch (error) {
        results.push({
          name: call.name,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
    
    return results;
  }

  protected async executeApiCall(call: ApiCall, requestData: any): Promise<any> {
    const transformedData = call.requestTransformer 
      ? call.requestTransformer(requestData) 
      : requestData;

    const response = await this.httpClient.request({
      ...call.endpoint,
      data: transformedData,
    });

    return call.responseTransformer 
      ? call.responseTransformer(response) 
      : response;
  }

  protected abstract processCheckApprovalResults(
    results: ApiCallResult[],
    request: CheckApprovalRequest
  ): Promise<CheckApprovalResponse>;

  protected abstract processShareLeadResults(
    results: ApiCallResult[],
    request: ShareLeadRequest
  ): Promise<ShareLeadResponse>;

  protected abstract buildScreenData(
    request: GetScreenDataRequest,
    screen: string
  ): Promise<Record<string, any>>;

  protected abstract getAllowedActions(
    request: GetScreenDataRequest,
    screen: string
  ): Promise<string[]>;

  getLenderId(): string {
    return this.lenderId;
  }

  getConfig(): WorkflowConfig {
    return this.config;
  }
}