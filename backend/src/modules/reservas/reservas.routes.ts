import { Router } from 'express';
import { getReservas, createReserva, cancelReserva } from './reservas.controller';
import { authenticate, authorize } from '../../middlewares/auth.middleware';

const router = Router();

router.post('/', createReserva);
router.get('/', authenticate, authorize(['ADMIN']), getReservas);
router.patch('/:id/cancel', authenticate, authorize(['ADMIN']), cancelReserva);

export default router;