export interface ApiEndpoint {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  timeout?: number;
}

export interface ApiCall {
  name: string;
  endpoint: ApiEndpoint;
  requestTransformer?: (data: any) => any;
  responseTransformer?: (data: any) => any;
  retryConfig?: {
    attempts: number;
    delay: number;
  };
}

export interface WorkflowConfig {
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

export interface CheckApprovalRequest {
  lenderId: string;
  applicationId: string;
  applicantData: Record<string, any>;
}

export interface CheckApprovalResponse {
  approved: boolean;
  reasons?: string[];
  metadata?: Record<string, any>;
}

export interface ShareLeadRequest {
  lenderId: string;
  leadData: Record<string, any>;
}

export interface ShareLeadResponse {
  success: boolean;
  leadId?: string;
  message?: string;
}

export interface GetScreenDataRequest {
  lenderId: string;
  applicationStatus: string;
  context?: Record<string, any>;
}

export interface GetScreenDataResponse {
  screen: string;
  executor: string;
  allowed_actions: string[];
  data: Record<string, any>;
}

export interface ApiCallResult {
  name: string;
  success: boolean;
  data?: any;
  error?: string;
}

export interface LenderContext {
  lenderId: string;
  config: WorkflowConfig;
  metadata?: Record<string, any>;
}

export class LenderServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public lenderId?: string,
    public operation?: string
  ) {
    super(message);
    this.name = 'LenderServiceError';
  }
}