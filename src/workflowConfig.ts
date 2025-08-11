// Workflow config for each lender
export interface WorkflowStep {
  name: string;
  endpoint: string;
}

export interface LenderWorkflowConfig {
  lender: string;
  checkApproval: WorkflowStep[];
  shareLead: WorkflowStep[];
  getScreen?: {
    getScreenValue: (status: string) => string;
  };
}

export const lenderWorkflows: LenderWorkflowConfig[] = [
  {
    lender: 'LenderA',
    checkApproval: [
      { name: 'checkEligibility', endpoint: '/api/eligibility' },
      { name: 'checkCredit', endpoint: '/api/credit' },
    ],
    shareLead: [
      { name: 'shareLead', endpoint: '/api/share' },
    ],
    getScreen: {
      getScreenValue: (status: string) => {
        // Example logic for LenderA
        if (status === 'approved') return 'APPROVED_SCREEN_A';
        if (status === 'pending') return 'PENDING_SCREEN_A';
        return 'DEFAULT_SCREEN_A';
      },
    },
  },
  {
    lender: 'LenderB',
    checkApproval: [
      { name: 'checkEligibility', endpoint: '/api/eligibility' },
    ],
    shareLead: [
      { name: 'shareLead', endpoint: '/api/share' },
      { name: 'notify', endpoint: '/api/notify' },
    ],
    getScreen: {
      getScreenValue: (status: string) => {
        // Example logic for LenderB
        if (status === 'approved') return 'APPROVED_SCREEN_B';
        if (status === 'pending') return 'PENDING_SCREEN_B';
        return 'DEFAULT_SCREEN_B';
      },
    },
  },
];
