¡Claro que sí! Aquí tienes el `README.md` completo y profesional, listo para que lo pongas en la raíz de tu proyecto. Documenta toda la arquitectura, las validaciones, las rutas y cómo ejecutar el sistema paso a paso.

Puedes crear un archivo llamado `README.md` en la raíz de tu proyecto y pegar todo este contenido:

---

# 📅 Sistema de Gestión de Turnos (Full-Stack)

Aplicación web completa para la gestión de turnos y reservas, construida con una arquitectura moderna separada en Frontend (React) y Backend (TypeScript + Prisma + SQLite). Cumple con patrones de arquitectura limpia, validaciones de negocio rigurosas y autenticación basada en JWT.

## 📦 Tecnologías Utilizadas

**Backend:**
*   **Lenguaje:** TypeScript (Tipado estricto)
*   **Framework:** Express.js
*   **Base de Datos:** SQLite (Local)
*   **ORM:** Prisma ORM
*   **Autenticación:** JWT (JSON Web Tokens) + Bcryptjs
*   **Validaciones:** Reglas de negocio en capa de servicios

**Frontend:**
*   **Librería:** React 18 (mediante Import Maps y Babel)
*   **Enrutamiento:** React Router DOM v6
*   **Estilos:** CSS Puro y Modular (archivo separado)
*   **Estado y Lógica:** Custom Hooks (`useAuth`, `useTurnos`, `useReservas`, `useToast`)

---

## 🏗️ Arquitectura del Proyecto

El proyecto está estructurado separando claramente las responsabilidades:

```text
FinalWEB/
├── backend/               # Servidor API y Base de datos
│   ├── prisma/
│   │   ├── schema.prisma  # Esquema de la BD (Modelos y Relaciones)
│   │   ├── seed.ts        # Creación del usuario Admin inicial
│   │   └── dev.db         # Base de datos SQLite local
│   └── src/
│       ├── app.ts         # Punto de entrada de Express (Sirve API y Frontend)
│       ├── middlewares/   # authMiddleware, roleGuard, errorHandler
│       ├── modules/       # Módulos por dominio (auth, turnos, reservas)
│       │   ├── *.routes.ts    # Definición de rutas
│       │   ├── *.controller.ts# Recepción de peticiones HTTP
│       │   └── *.service.ts   # Lógica de negocio y validaciones
│       └── utils/         # Prisma Client y AppError
│
└── public/                # Frontend (Servido por Express)
    ├── index.html         # Estructura HTML e Import Maps
    ├── styles.css         # Estilos CSS puros modulares
    └── app.js             # Lógica de React, Hooks y Componentes
```

---

## 🗄️ Esquema de Base de Datos (Prisma)

El sistema cuenta con 3 modelos principales con relaciones explícitas:

1.  **User:** Administradores del sistema (id, email, password hasheada, role).
2.  **Turno:** Turnos disponibles para reserva (id, nombre, fecha, horaInicio, horaFin, capacidadMaxima, estado). Relación 1 a Muchos con Reserva.
3.  **Reserva:** Reservas realizadas por clientes (id, turnoId, nombreCliente, carnetIdentidad, estado). Relación Muchos a 1 con Turno.

---

## ⚙️ Reglas de Negocio y Validaciones

El backend implementa validaciones estrictas en la capa de Servicios antes de interactuar con la base de datos:

*   **Fechas Pasadas:** No se permite crear turnos con fecha anterior al día actual del sistema.
*   **Solapamiento de Horarios:** No se pueden crear dos turnos para la misma fecha cuyos horarios (horaInicio y horaFin) se crucen.
*   **Hora Lógica:** La hora de fin debe ser estrictamente posterior a la hora de inicio.
*   **Cupo Máximo:** Una reserva no se puede crear si el turno ya alcanzó su `capacidadMaxima`.
*   **Duplicidad de Cliente:** Un cliente no puede reservar el mismo turno dos veces con el mismo carnet de identidad.
*   **Integridad en Modificación/Borrado:** No se puede editar ni eliminar un turno que ya posea reservas confirmadas.
*   **Cancelación:** Al cancelar una reserva, su estado cambia a `CANCELADA` y libera el cupo en el sistema.

---

## 🔐 Autenticación y Rutas de la API

La API expone rutas públicas y rutas protegidas mediante middlewares (`authenticate` y `authorize(['ADMIN'])`).

**Rutas Públicas:**
*   `POST /api/auth/login` -> Autentica al administrador y devuelve un JWT.
*   `GET /api/turnos` -> Lista todos los turnos con su disponibilidad calculada.
*   `POST /api/reservas` -> Crea una nueva reserva (público para clientes).

**Rutas Protegidas (Requiere Token JWT de Admin):**
*   `POST /api/turnos` -> Crea un nuevo turno.
*   `PUT /api/turnos/:id` -> Modifica un turno existente.
*   `DELETE /api/turnos/:id` -> Elimina un turno.
*   `GET /api/reservas` -> Lista todas las reservas con los datos del turno asociado.
*   `PATCH /api/reservas/:id/cancel` -> Cancela una reserva específica.

---

## 👤 Credenciales por Defecto

Al ejecutar el comando `seed`, se crea automáticamente el usuario administrador:
*   **Email:** `admin@turnos.com`
*   **Contraseña:** `123`

---

## 🚀 Guía de Instalación y Ejecución

Sigue estos pasos para levantar el proyecto en tu máquina local.

### 1. Requisitos Previos
*   Node.js instalado (versión 18 o superior).
*   NPM.

### 2. Configurar el Backend
Abre una terminal y navega a la carpeta `backend`:

```bash
cd backend
npm install
```

Configura tu archivo `.env` en la carpeta `backend` con el siguiente contenido:
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="super_secreto_para_el_parcial"
```

Ejecuta las migraciones de Prisma para crear la base de datos SQLite:
```bash
npx prisma migrate dev --name init
```

Ejecuta el sembrado (seed) para crear el usuario administrador:
```bash
npm run seed
```

Levanta el servidor backend:
```bash
npm run dev
```
*(El servidor backend quedará corriendo en `http://localhost:3000`)*

### 3. Acceder al Frontend
Como Express está configurado para servir los archivos estáticos desde la carpeta `public`, **no necesitas levantar otro servidor para el frontend**.

Simplemente abre tu navegador web y ve a:
👉 **`http://localhost:3000`**

Allí verás la interfaz de turnos. Haz clic en "Acceso Admin" en la esquina superior derecha, inicia sesión con las credenciales por defecto y podrás gestionar los turnos y reservas desde el panel administrativo.

---

## 🧩 Frontend: Custom Hooks

El frontend encapsula toda su lógica en Custom Hooks de React, manteniendo los componentes limpios:

*   `useToast`: Maneja las notificaciones visuales (éxito y error) en la esquina inferior derecha.
*   `useAuth`: Gestiona el estado de autenticación, el login mediante la API y el cierre de sesión.
*   `useTurnos`: Obtiene los turnos de la API, calcula cupos disponibles y envía creaciones/ediciones/borrados manejando los errores.
*   `useReservas`: Obtiene reservas, crea nuevas reservas y cancela existentes.