import { Router } from 'express';
import { SagaController } from '../controllers/SagaController';

const router = Router();

// Because your methods are 'static', we just call them directly on the class!
router.post('/sagas', SagaController.startSaga);

// Get ALL historical Sagas (Must be before /:id)
router.get('/sagas', SagaController.getAllSagas);

// Get specific saga status
router.get('/sagas/:id', SagaController.getSagaStatus);

export default router;