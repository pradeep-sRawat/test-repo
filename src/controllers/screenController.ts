import { Request, Response } from 'express';
import { lenderWorkflows } from '../workflowConfig';

export async function getScreen(req: Request, res: Response) {
  const { lender, status, data } = req.body;
  const config = lenderWorkflows.find(l => l.lender === lender);
  if (!config || !config.getScreen) {
    return res.status(400).json({ success: false, error: 'Lender or screen config not found' });
  }
  const screen = config.getScreen.getScreenValue(status);
  res.json({
    screen,
    executor: 'MRD',
    allowed_actions: [],
    data: data || {},
  });
}
