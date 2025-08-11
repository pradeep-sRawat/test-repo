import { lenderWorkflows } from '../workflowConfig';
import { getLenderInstance } from '../LenderFactory';

export async function runWorkflow(lender: string, workflowType: 'checkApproval' | 'shareLead', payload: any) {
  const config = lenderWorkflows.find(l => l.lender === lender);
  if (!config) throw new Error('Lender config not found');
  const steps = config[workflowType];
  const lenderInstance = getLenderInstance(lender);
  if (!lenderInstance) throw new Error('Lender class not found');
  const results: any[] = [];
  for (const step of steps) {
    const result = await lenderInstance.callApi(step, payload);
    results.push(result);
  }
  return results;
}
