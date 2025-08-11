
import { LenderBase } from '../LenderBase';

export class LenderB extends LenderBase {
  name = 'LenderB';

  async callApi(step: { name: string; endpoint: string }, payload: any): Promise<any> {
    // Implement actual API call logic for LenderB here
    return { step: step.name, endpoint: step.endpoint, payload, lender: this.name };
  }

  getScreenDetails(status: string, inputData: any) {
    // Example: allowed_actions and data logic for LenderB
    let allowed_actions: string[] = [];
    let data: any = {};
    if (status === 'approved') {
      allowed_actions = ['download', 'share'];
      data = { message: 'Your application is approved by LenderB.' };
    } else if (status === 'pending') {
      allowed_actions = ['cancel'];
      data = { message: 'Your application is pending with LenderB.' };
    } else {
      allowed_actions = [];
      data = { message: 'No action available.' };
    }
    return { allowed_actions, data };
  }
}
