import { Router } from 'express';
import { checkApproval, shareLead } from '../controllers/lenderController';

const router = Router();

router.post('/checkApproval', checkApproval);
router.post('/shareLead', shareLead);

export default router;
