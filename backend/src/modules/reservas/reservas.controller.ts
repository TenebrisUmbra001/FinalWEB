import { Request, Response, NextFunction } from 'express';
import { ReservaService } from './reservas.service';

const reservaService = new ReservaService();

export const getReservas = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reservas = await reservaService.getAllReservas();
    res.status(200).json(reservas);
  } catch (error) {
    next(error);
  }
};

export const createReserva = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { turnoId, nombreCliente, carnetIdentidad } = req.body;
    const nuevaReserva = await reservaService.createReserva(turnoId, nombreCliente, carnetIdentidad);
    res.status(201).json(nuevaReserva);
  } catch (error) {
    next(error);
  }
};

export const cancelReserva = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reservaCancelada = await reservaService.cancelReserva(String(req.params.id));
    res.status(200).json(reservaCancelada);
  } catch (error) {
    next(error);
  }
};