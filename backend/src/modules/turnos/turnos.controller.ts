import { Request, Response, NextFunction } from 'express';
import { TurnoService } from './turnos.service';

const turnoService = new TurnoService();

export const getTurnos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const turnos = await turnoService.getAllTurnos();
    res.status(200).json(turnos);
  } catch (error) {
    next(error);
  }
};

export const createTurno = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const nuevoTurno = await turnoService.createTurno(req.body);
    res.status(201).json(nuevoTurno);
  } catch (error) {
    next(error);
  }
};

export const updateTurno = async (req: Request, res: Response, next: NextFunction) => {
  try {
   
const turnoActualizado = await turnoService.updateTurno(String(req.params.id), req.body);


    res.status(200).json(turnoActualizado);
  } catch (error) {
    next(error);
  }
};

export const deleteTurno = async (req: Request, res: Response, next: NextFunction) => {
  try {
   
await turnoService.deleteTurno(String(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};