import { prisma } from '../../utils/prisma';
import { AppError } from '../../utils/AppError';

export class ReservaService {
  async getAllReservas() {
    return prisma.reserva.findMany({
      include: { turno: true },
      orderBy: { fechaReserva: 'desc' }
    });
  }

  async createReserva(turnoId: string, nombreCliente: string, carnetIdentidad: string) {
    const turno = await prisma.turno.findUnique({ 
      where: { id: turnoId },
      include: { reservas: { where: { estado: 'CONFIRMADA' } } }
    });

    if (!turno) throw new AppError('El turno seleccionado no existe.', 404);
    if (turno.estado !== 'ACTIVO') throw new AppError('El turno no está disponible.', 400);

    if (turno.reservas.length >= turno.capacidadMaxima) {
      throw new AppError('Lo sentimos, el turno se acaba de llenar.', 400);
    }

    const yaReservado = turno.reservas.some(r => r.carnetIdentidad === carnetIdentidad);
    if (yaReservado) {
      throw new AppError('Ya tienes una reserva confirmada para este turno con este documento.', 400);
    }

    return prisma.reserva.create({
      data: { turnoId, nombreCliente, carnetIdentidad }
    });
  }

  async cancelReserva(id: string) {
    const reserva = await prisma.reserva.findUnique({ where: { id } });
    if (!reserva) throw new AppError('Reserva no encontrada', 404);
    if (reserva.estado === 'CANCELADA') throw new AppError('La reserva ya está cancelada', 400);

    return prisma.reserva.update({
      where: { id },
      data: { estado: 'CANCELADA' }
    });
  }
}