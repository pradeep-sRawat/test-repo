// Shared types for lender workflow
export interface WorkflowStep {
  name: string;
  endpoint: string;
}

export interface LenderWorkflowConfig {
  lender: string;
  checkApproval: WorkflowStep[];
  shareLead: WorkflowStep[];
}
