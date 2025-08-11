import { LenderBase } from '../LenderBase';

export class LenderA extends LenderBase {
  name = 'LenderA';

  async callApi(step: { name: string; endpoint: string }, payload: any): Promise<any> {
    // Implement actual API call logic for LenderA here
    return { step: step.name, endpoint: step.endpoint, payload, lender: this.name };
  }
  getScreenDetails(status: string, inputData: any) {
    // Example: allowed_actions and data logic for LenderA
    let allowed_actions: string[] = [];
    let data: any = {};
    if (status === 'approved') {
      allowed_actions = ['view', 'print'];
      data = { message: 'Your application is approved by LenderA.' };
    } else if (status === 'pending') {
      allowed_actions = ['edit'];
      data = { message: 'Your application is pending with LenderA.' };
    } else {
      allowed_actions = [];
      data = { message: 'No action available.' };
    }
    return { allowed_actions, data };
  }
}
