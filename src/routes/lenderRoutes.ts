import { Router } from 'express';
import { Container } from 'inversify';
import { LenderController } from '../controllers/LenderController';

export function createLenderRoutes(container: Container): Router {
  const router = Router();
  const lenderController = container.get<LenderController>(LenderController);

  router.post('/checkApproval', lenderController.checkApproval);

  router.post('/shareLead', lenderController.shareLead);

  router.get('/getScreenData/:lenderId/:status', lenderController.getScreenData);
  router.post('/getScreenData/:lenderId/:status', lenderController.getScreenData);

  router.get('/lenders', lenderController.getSupportedLenders);

  router.get('/health', lenderController.healthCheck);

  return router;
}