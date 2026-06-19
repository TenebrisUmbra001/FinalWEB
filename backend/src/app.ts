import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import authRoutes from './modules/auth/auth.routes';
import turnosRoutes from './modules/turnos/turnos.routes';
import reservasRoutes from './modules/reservas/reservas.routes';
import { errorHandler } from './middlewares/error.middleware';
import { AppError } from './utils/AppError';

const app = express();

app.use(cors());
app.use(express.json());

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/turnos', turnosRoutes);
app.use('/api/reservas', reservasRoutes);

// Servir los archivos estáticos desde la nueva carpeta 'public'
app.use(express.static(path.join(__dirname, '../../public')));

// Fallback para React Router (solo si no es un archivo estático)
app.use((req: Request, res: Response, next: NextFunction) => {
    // Si el navegador pide un archivo (.js, .css, etc.) que no existe, devolvemos 404
    if (req.path.match(/\.(js|css|map|ico|png|jpg)$/)) {
        return res.status(404).send('Archivo no encontrado');
    }
    // Para cualquier otra ruta (como /login o /admin), devolvemos el index.html
    res.sendFile(path.join(__dirname, '../../public/index.html'));
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});