import { Request, Response } from 'express';
import { runWorkflow } from '../services/lenderService';

export async function checkApproval(req: Request, res: Response) {
  const { lender, payload } = req.body;
  try {
    const results = await runWorkflow(lender, 'checkApproval', payload);
    res.json({ success: true, results });
  } catch (e: any) {
    res.status(400).json({ success: false, error: e.message });
  }
}

export async function shareLead(req: Request, res: Response) {
  const { lender, payload } = req.body;
  try {
    const results = await runWorkflow(lender, 'shareLead', payload);
    res.json({ success: true, results });
  } catch (e: any) {
    res.status(400).json({ success: false, error: e.message });
  }
}
