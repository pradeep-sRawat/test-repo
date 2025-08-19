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
export class AcmeBankLender extends BaseLender {
  protected lenderId = 'acme-bank';
  
  protected config: WorkflowConfig = {
    lenderId: 'acme-bank',
    checkApproval: {
      apiCalls: [
        {
          name: 'credit-check',
          endpoint: {
            url: 'https://api.acmebank.com/v1/credit/check',
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ${API_KEY}',
              'Content-Type': 'application/json',
            },
            timeout: 10000,
          },
          requestTransformer: (data: CheckApprovalRequest) => ({
            applicant_id: data.applicationId,
            personal_info: data.applicantData,
            requested_amount: data.applicantData.amount,
          }),
          responseTransformer: (response: any) => ({
            score: response.credit_score,
            risk_level: response.risk_assessment,
          }),
          retryConfig: {
            attempts: 3,
            delay: 1000,
          },
        },
        {
          name: 'fraud-check',
          endpoint: {
            url: 'https://api.acmebank.com/v1/fraud/verify',
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ${API_KEY}',
              'Content-Type': 'application/json',
            },
            timeout: 5000,
          },
          requestTransformer: (data: CheckApprovalRequest) => ({
            application_id: data.applicationId,
            identity: {
              ssn: data.applicantData.ssn,
              phone: data.applicantData.phone,
              email: data.applicantData.email,
            },
          }),
          responseTransformer: (response: any) => ({
            fraud_score: response.score,
            flags: response.risk_flags,
          }),
        },
      ],
      parallel: true,
    },
    shareLead: {
      apiCalls: [
        {
          name: 'lead-submission',
          endpoint: {
            url: 'https://api.acmebank.com/v1/leads',
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ${API_KEY}',
              'Content-Type': 'application/json',
            },
          },
          requestTransformer: (data: ShareLeadRequest) => ({
            lead_source: 'partner_api',
            contact_info: data.leadData,
            timestamp: new Date().toISOString(),
          }),
        },
      ],
      parallel: false,
    },
    screenMapping: {
      'pending': 'document-upload',
      'under_review': 'review-status',
      'approved': 'loan-terms',
      'rejected': 'rejection-notice',
      'documents_required': 'document-checklist',
      'credit_check_pending': 'credit-verification',
    },
  };

  async validateRequest(request: any): Promise<void> {
    if (!request.lenderId || request.lenderId !== this.lenderId) {
      throw new LenderServiceError(
        'Invalid lender ID for Acme Bank',
        400,
        this.lenderId
      );
    }

    if ('applicationId' in request && !request.applicationId) {
      throw new LenderServiceError(
        'Application ID is required',
        400,
        this.lenderId
      );
    }
  }

  protected async processCheckApprovalResults(
    results: ApiCallResult[],
    request: CheckApprovalRequest
  ): Promise<CheckApprovalResponse> {
    const creditResult = results.find(r => r.name === 'credit-check');
    const fraudResult = results.find(r => r.name === 'fraud-check');

    if (!creditResult?.success || !fraudResult?.success) {
      return {
        approved: false,
        reasons: ['Unable to complete verification checks'],
        metadata: {
          credit_check_status: creditResult?.success ? 'completed' : 'failed',
          fraud_check_status: fraudResult?.success ? 'completed' : 'failed',
        },
      };
    }

    const creditScore = creditResult.data?.score || 0;
    const fraudScore = fraudResult.data?.fraud_score || 0;
    
    const approved = creditScore >= 650 && fraudScore < 0.3;
    const reasons: string[] = [];

    if (creditScore < 650) {
      reasons.push('Credit score below minimum threshold');
    }
    if (fraudScore >= 0.3) {
      reasons.push('High fraud risk detected');
    }

    return {
      approved,
      reasons: reasons.length > 0 ? reasons : undefined,
      metadata: {
        credit_score: creditScore,
        fraud_score: fraudScore,
        risk_level: creditResult.data?.risk_level,
        fraud_flags: fraudResult.data?.flags,
      },
    };
  }

  protected async processShareLeadResults(
    results: ApiCallResult[],
    request: ShareLeadRequest
  ): Promise<ShareLeadResponse> {
    const leadResult = results.find(r => r.name === 'lead-submission');

    if (!leadResult?.success) {
      return {
        success: false,
        message: 'Failed to submit lead to Acme Bank',
      };
    }

    return {
      success: true,
      leadId: leadResult.data?.lead_id,
      message: 'Lead successfully submitted to Acme Bank',
    };
  }

  protected async buildScreenData(
    request: GetScreenDataRequest,
    screen: string
  ): Promise<Record<string, any>> {
    const baseData = {
      lender_name: 'Acme Bank',
      lender_id: this.lenderId,
      timestamp: new Date().toISOString(),
    };

    switch (screen) {
      case 'document-upload':
        return {
          ...baseData,
          required_documents: [
            'pay_stub',
            'bank_statement',
            'tax_return',
            'identity_verification',
          ],
          upload_endpoint: '/api/documents/upload',
          max_file_size: '5MB',
        };

      case 'loan-terms':
        return {
          ...baseData,
          interest_rate: '4.5%',
          loan_amount: request.context?.approved_amount || 0,
          term_months: 60,
          monthly_payment: request.context?.monthly_payment || 0,
          terms_url: 'https://acmebank.com/terms',
        };

      case 'review-status':
        return {
          ...baseData,
          status: 'Under Review',
          estimated_completion: '2-3 business days',
          contact_number: '1-800-ACME-BANK',
        };

      case 'rejection-notice':
        return {
          ...baseData,
          reason: request.context?.rejection_reason || 'Application did not meet criteria',
          appeal_process: 'https://acmebank.com/appeal',
          reapply_date: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        };

      default:
        return baseData;
    }
  }

  protected async getAllowedActions(
    request: GetScreenDataRequest,
    screen: string
  ): Promise<string[]> {
    const commonActions = ['back', 'help', 'contact_support'];

    switch (screen) {
      case 'document-upload':
        return [...commonActions, 'upload_document', 'skip_optional', 'save_draft'];

      case 'loan-terms':
        return [...commonActions, 'accept_terms', 'request_modification', 'decline'];

      case 'review-status':
        return [...commonActions, 'check_status', 'add_documents'];

      case 'rejection-notice':
        return [...commonActions, 'appeal', 'start_new_application'];

      default:
        return commonActions;
    }
  }
}