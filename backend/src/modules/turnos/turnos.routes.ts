import { Router } from 'express';
import { getTurnos, createTurno, updateTurno, deleteTurno } from './turnos.controller';
import { authenticate, authorize } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/', getTurnos);
router.post('/', authenticate, authorize(['ADMIN']), createTurno);
router.put('/:id', authenticate, authorize(['ADMIN']), updateTurno);
router.delete('/:id', authenticate, authorize(['ADMIN']), deleteTurno);

export default router;