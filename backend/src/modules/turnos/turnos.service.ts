import { prisma } from '../../utils/prisma';
import { AppError } from '../../utils/AppError';

export class TurnoService {
  async getAllTurnos() {
    return prisma.turno.findMany({
      include: {
        reservas: {
          where: { estado: 'CONFIRMADA' }
        }
      },
      orderBy: { fecha: 'asc' }
    });
  }

     async createTurno(data: any) {
    const { fecha, horaInicio, horaFin } = data;

    // 1. Validación de Fecha: No se permiten fechas pasadas
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hoy = `${year}-${month}-${day}`;

    if (fecha < hoy) {
      throw new AppError('No se pueden crear turnos en fechas pasadas.', 400);
    }

    // 2. Validación de Hora: La hora de fin debe ser mayor que la de inicio
    if (horaInicio >= horaFin) {
      throw new AppError('La hora de fin debe ser posterior a la hora de inicio.', 400);
    }

    // 3. Validación de Solapamiento: No se pueden cruzar horarios en la misma fecha
    const turnosExistentes = await prisma.turno.findMany({ where: { fecha: data.fecha } });
    const existeSolapamiento = turnosExistentes.some(t => {
      return (horaInicio < t.horaFin && horaFin > t.horaInicio);
    });

    if (existeSolapamiento) {
      throw new AppError('El horario seleccionado se solapa con otro turno existente.', 400);
    }

    // Si todas las validaciones pasan, se crea el turno
    return prisma.turno.create({ data });
  }

  async updateTurno(id: string, data: any) {
    const turno = await prisma.turno.findUnique({ where: { id } });
    if (!turno) throw new AppError('Turno no encontrado', 404);

    const reservasConfirmadas = await prisma.reserva.count({ 
      where: { turnoId: id, estado: 'CONFIRMADA' } 
    });
    
    if (reservasConfirmadas > 0) {
      throw new AppError('No se puede modificar un turno que ya tiene reservas confirmadas.', 400);
    }

    return prisma.turno.update({ where: { id }, data });
  }

  async deleteTurno(id: string) {
    const turno = await prisma.turno.findUnique({ where: { id } });
    if (!turno) throw new AppError('Turno no encontrado', 404);

    const tieneReservas = await prisma.reserva.count({ where: { turnoId: id } });
    if (tieneReservas > 0) {
      throw new AppError('No se puede eliminar un turno que tiene reservas asociadas.', 400);
    }

    return prisma.turno.delete({ where: { id } });
  }
}