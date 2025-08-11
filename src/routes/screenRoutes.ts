import { Router } from 'express';
import { getScreen } from '../controllers/screenController';

const router = Router();

router.post('/getScreen', getScreen);

export default router;
