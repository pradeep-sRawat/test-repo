import { injectable } from 'inversify';
import { BaseLender } from './BaseLender';
import {
  WorkflowConfig,
  CheckApprovalRequest,
  CheckApprovalResponse,
  ShareLeadRequest,
  ShareLeadResponse,
  GetScreenDataRequest,
  ApiCallResult,
  LenderServiceError,
} from '../types';

@injectable()
export class QuickLoanLender extends BaseLender {
  protected lenderId = 'quick-loan';
  
  protected config: WorkflowConfig = {
    lenderId: 'quick-loan',
    checkApproval: {
      apiCalls: [
        {
          name: 'instant-approval',
          endpoint: {
            url: 'https://api.quickloan.com/v2/instant-decision',
            method: 'POST',
            headers: {
              'X-API-Key': '${QUICK_LOAN_API_KEY}',
              'Content-Type': 'application/json',
            },
            timeout: 3000,
          },
          requestTransformer: (data: CheckApprovalRequest) => ({
            app_id: data.applicationId,
            borrower: data.applicantData,
            loan_request: {
              amount: data.applicantData.amount,
              purpose: data.applicantData.purpose,
            },
          }),
          responseTransformer: (response: any) => ({
            decision: response.approval_status,
            confidence: response.confidence_score,
            conditions: response.conditions || [],
          }),
        },
      ],
      parallel: false,
    },
    shareLead: {
      apiCalls: [
        {
          name: 'lead-intake',
          endpoint: {
            url: 'https://api.quickloan.com/v2/leads/intake',
            method: 'POST',
            headers: {
              'X-API-Key': '${QUICK_LOAN_API_KEY}',
              'Content-Type': 'application/json',
            },
          },
          requestTransformer: (data: ShareLeadRequest) => ({
            source: 'api_partner',
            prospect: {
              ...data.leadData,
              referral_code: 'PARTNER_001',
            },
            campaign_id: 'partner_referral_2024',
          }),
        },
        {
          name: 'lead-notification',
          endpoint: {
            url: 'https://api.quickloan.com/v2/notifications/lead',
            method: 'POST',
            headers: {
              'X-API-Key': '${QUICK_LOAN_API_KEY}',
              'Content-Type': 'application/json',
            },
          },
          requestTransformer: (data: ShareLeadRequest) => ({
            lead_id: data.leadData.id,
            notification_type: 'new_lead',
            priority: 'high',
          }),
        },
      ],
      parallel: false,
    },
    screenMapping: {
      'initial': 'quick-application',
      'processing': 'instant-decision',
      'approved': 'funding-options',
      'conditional': 'additional-info',
      'declined': 'alternative-options',
      'funded': 'account-dashboard',
    },
  };

  async validateRequest(request: any): Promise<void> {
    if (!request.lenderId || request.lenderId !== this.lenderId) {
      throw new LenderServiceError(
        'Invalid lender ID for Quick Loan',
        400,
        this.lenderId
      );
    }

    if ('leadData' in request && !request.leadData?.email) {
      throw new LenderServiceError(
        'Email is required for Quick Loan leads',
        400,
        this.lenderId
      );
    }
  }

  protected async processCheckApprovalResults(
    results: ApiCallResult[],
    request: CheckApprovalRequest
  ): Promise<CheckApprovalResponse> {
    const approvalResult = results.find(r => r.name === 'instant-approval');

    if (!approvalResult?.success) {
      return {
        approved: false,
        reasons: ['System unavailable - please try again later'],
        metadata: {
          system_error: true,
          retry_recommended: true,
        },
      };
    }

    const decision = approvalResult.data?.decision;
    const confidence = approvalResult.data?.confidence || 0;
    const conditions = approvalResult.data?.conditions || [];

    const approved = decision === 'APPROVED' || decision === 'CONDITIONAL';
    
    let reasons: string[] = [];
    if (decision === 'DECLINED') {
      reasons = ['Application does not meet Quick Loan criteria'];
    } else if (decision === 'CONDITIONAL') {
      reasons = conditions.map((condition: any) => condition.description || condition);
    }

    return {
      approved,
      reasons: reasons.length > 0 ? reasons : undefined,
      metadata: {
        decision,
        confidence_score: confidence,
        conditions: conditions,
        instant_decision: true,
      },
    };
  }

  protected async processShareLeadResults(
    results: ApiCallResult[],
    request: ShareLeadRequest
  ): Promise<ShareLeadResponse> {
    const intakeResult = results.find(r => r.name === 'lead-intake');
    const notificationResult = results.find(r => r.name === 'lead-notification');

    if (!intakeResult?.success) {
      return {
        success: false,
        message: 'Failed to process lead with Quick Loan',
      };
    }

    return {
      success: true,
      leadId: intakeResult.data?.prospect_id,
      message: notificationResult?.success 
        ? 'Lead successfully submitted and team notified'
        : 'Lead submitted but notification failed',
    };
  }

  protected async buildScreenData(
    request: GetScreenDataRequest,
    screen: string
  ): Promise<Record<string, any>> {
    const baseData = {
      lender_name: 'Quick Loan',
      lender_id: this.lenderId,
      timestamp: new Date().toISOString(),
      support_chat: true,
    };

    switch (screen) {
      case 'quick-application':
        return {
          ...baseData,
          form_type: 'simplified',
          required_fields: [
            'email',
            'phone',
            'annual_income',
            'loan_amount',
            'loan_purpose',
          ],
          estimated_time: '3 minutes',
          instant_decision: true,
        };

      case 'instant-decision':
        return {
          ...baseData,
          processing_message: 'Analyzing your application...',
          estimated_wait: '30 seconds',
          progress_indicators: true,
        };

      case 'funding-options':
        return {
          ...baseData,
          funding_methods: [
            { type: 'direct_deposit', time: '1 business day', fee: '$0' },
            { type: 'instant_transfer', time: '15 minutes', fee: '$5.99' },
            { type: 'check_by_mail', time: '5-7 business days', fee: '$2.99' },
          ],
          default_method: 'direct_deposit',
        };

      case 'additional-info':
        return {
          ...baseData,
          required_info: request.context?.required_fields || [],
          deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          auto_approve_on_completion: true,
        };

      case 'alternative-options':
        return {
          ...baseData,
          alternatives: [
            {
              type: 'secured_loan',
              description: 'Lower rates with collateral',
              min_amount: 1000,
            },
            {
              type: 'credit_builder',
              description: 'Build credit with smaller amounts',
              max_amount: 500,
            },
          ],
          partner_lenders: true,
        };

      default:
        return baseData;
    }
  }

  protected async getAllowedActions(
    request: GetScreenDataRequest,
    screen: string
  ): Promise<string[]> {
    const commonActions = ['chat_support', 'save_progress'];

    switch (screen) {
      case 'quick-application':
        return [...commonActions, 'submit_application', 'save_draft'];

      case 'instant-decision':
        return [...commonActions]; // No actions during processing

      case 'funding-options':
        return [...commonActions, 'select_funding', 'change_amount'];

      case 'additional-info':
        return [...commonActions, 'upload_document', 'submit_info', 'request_extension'];

      case 'alternative-options':
        return [...commonActions, 'view_alternatives', 'apply_secured', 'contact_advisor'];

      default:
        return commonActions;
    }
  }
}