import React, { useState, useEffect, useContext, createContext } from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Routes, Route, Link, useNavigate, Outlet, Navigate, useLocation } from 'react-router-dom';

// ==========================================
// UTILIDADES & HELPERS
// ==========================================
const ToastContext = createContext();
const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const addToast = (message, type = 'success') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => removeToast(id), 4000);
    };

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <div className="toast-container">
                {toasts.map(t => (
                    <div key={t.id} className={`toast toast-${t.type}`}>
                        <span>{t.message}</span>
                        <button onClick={() => removeToast(t.id)} style={{background:'none', border:'none', color:'white', cursor:'pointer', marginLeft:'10px'}}>✕</button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};
const useToast = () => useContext(ToastContext);

// ==========================================
// 1. CONFIGURACIÓN API Y HELPERS
// ==========================================
const API_URL = '/api';

const getAuthHeaders = () => {
    const token = localStorage.getItem('sgt_token');
    return {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
    };
};

// ==========================================
// 2. CONTEXT & CUSTOM HOOK: useAuth
// ==========================================
const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const stored = localStorage.getItem('sgt_user');
        return stored ? JSON.parse(stored) : null;
    });

    const login = async (credentials) => {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });
        
        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.message || 'Credenciales inválidas');
        }
        
        const data = await res.json();
        setUser(data.user);
        localStorage.setItem('sgt_user', JSON.stringify(data.user));
        localStorage.setItem('sgt_token', data.token);
        return true;
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('sgt_user');
        localStorage.removeItem('sgt_token');
    };

    return <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>{children}</AuthContext.Provider>;
};

const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth fuera de provider");
    return ctx;
};

// ==========================================
// 3. LÓGICA DE NEGOCIO (CUSTOM HOOKS CON API)
// ==========================================

const useTurnos = () => {
    const [turnos, setTurnos] = useState([]);
    const { addToast } = useToast();

    useEffect(() => {
        const fetchTurnos = async () => {
            try {
                const res = await fetch(`${API_URL}/turnos`);
                const data = await res.json();
                const turnosFormateados = data.map(t => {
                    const ocupados = t.reservas ? t.reservas.length : 0;
                    return {
                        ...t,
                        ocupados,
                        disponibles: Math.max(0, t.capacidadMaxima - ocupados)
                    };
                });
                setTurnos(turnosFormateados);
            } catch (error) {
                addToast("Error al cargar turnos desde el servidor", "error");
            }
        };
        fetchTurnos();
    }, [addToast]);

    const crearTurno = async (turnoData) => {
        const res = await fetch(`${API_URL}/turnos`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(turnoData)
        });
        if (!res.ok) {
            const err = await res.json();
            addToast(err.message || "Error al crear turno", "error");
            throw new Error(err.message || "Error al crear turno");
        }
        addToast("Turno creado exitosamente");
        const nuevoTurno = await res.json();
        setTurnos(prev => [...prev, { ...nuevoTurno, ocupados: 0, disponibles: nuevoTurno.capacidadMaxima }]);
    };

    const editarTurno = async (id, turnoData) => {
        const res = await fetch(`${API_URL}/turnos/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(turnoData)
        });
        if (!res.ok) {
            const err = await res.json();
            addToast(err.message || "Error al editar", "error");
            throw new Error(err.message || "Error al editar");
        }
        addToast("Turno actualizado correctamente");
        setTurnos(prev => prev.map(t => t.id === id ? { ...t, ...turnoData, disponibles: Math.max(0, turnoData.capacidadMaxima - t.ocupados) } : t));
    };

    const borrarTurno = async (id) => {
        if (!window.confirm("¿Está seguro de eliminar este turno?")) return;
        try {
            const res = await fetch(`${API_URL}/turnos/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || "Error al borrar");
            }
            addToast("Turno eliminado");
            setTurnos(prev => prev.filter(t => t.id !== id));
        } catch (error) {
            addToast(error.message, "error");
        }
    };

    return { turnos, crearTurno, editarTurno, borrarTurno };
};

const useReservas = () => {
    const [reservas, setReservas] = useState([]);
    const { addToast } = useToast();

    useEffect(() => {
        const fetchReservas = async () => {
            try {
                const res = await fetch(`${API_URL}/reservas`, { headers: getAuthHeaders() });
                if (!res.ok) throw new Error("Error al cargar reservas");
                const data = await res.json();
                setReservas(data.map(r => ({...r, turno: r.turno})));
            } catch (error) {
                console.error(error.message);
            }
        };
        fetchReservas();
    }, [addToast]);

    const crearReserva = async (reservaData) => {
        const res = await fetch(`${API_URL}/reservas`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(reservaData)
        });
        if (!res.ok) {
            const err = await res.json();
            addToast(err.message || "Error al crear reserva", "error");
            throw new Error(err.message || "Error al crear reserva");
        }
        addToast("¡Reserva confirmada con éxito!");
    };

    const cancelarReserva = async (id) => {
        const res = await fetch(`${API_URL}/reservas/${id}/cancel`, {
            method: 'PATCH',
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error("Error al cancelar");
        addToast("Reserva cancelada");
        setReservas(prev => prev.map(r => r.id === id ? { ...r, estado: 'cancelada' } : r));
    };

    return { reservas, crearReserva, cancelarReserva };
};

// ==========================================
// 4. COMPONENTES DE PRESENTACIÓN
// ==========================================

const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">{title}</h3>
                    <button onClick={onClose} className="btn btn-sm btn-outline" style={{border:'none', fontSize:'1.5rem'}}>✕</button>
                </div>
                {children}
            </div>
        </div>
    );
};

const Login = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await login(formData);
            navigate('/admin');
        } catch (err) {
            setError(err.message || 'Credenciales inválidas');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ maxWidth: '400px', marginTop: '4rem' }}>
            <div className="card" style={{textAlign:'center'}}>
                <h2 className="modal-title mb-4">Acceso Admin</h2>
                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{textAlign:'left'}}>
                        <label className="form-label">Email</label>
                        <input type="email" className="form-input" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
                    </div>
                    <div className="form-group" style={{textAlign:'left'}}>
                        <label className="form-label">Contraseña</label>
                        <input type="password" className="form-input" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
                    </div>
                    {error && <div style={{color: 'var(--danger)', marginBottom: '1rem', fontSize:'0.9rem'}}>{error}</div>}
                    <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                        {loading ? 'Ingresando...' : 'Ingresar'}
                    </button>
                </form>
            </div>
        </div>
    );
};

const TurnosDisponibles = () => {
    const { turnos } = useTurnos();
    const { crearReserva } = useReservas();
    const { addToast } = useToast();
    
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedTurno, setSelectedTurno] = useState(null);
    const [formData, setFormData] = useState({ nombre: '', ci: '' });

    const handleOpenReserva = (turno) => {
        if (turno.disponibles <= 0) {
            addToast("Este turno está completo", "error");
            return;
        }
        setSelectedTurno(turno);
        setFormData({ nombre: '', ci: '' });
        setModalOpen(true);
    };

    const handleReservar = async (e) => {
        e.preventDefault();
        try {
            await crearReserva({
                turnoId: selectedTurno.id,
                nombreCliente: formData.nombre,
                carnetIdentidad: formData.ci
            });
            setModalOpen(false);
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="container">
            <h1 style={{fontSize:'1.8rem', marginBottom:'2rem'}}>Turnos Disponibles</h1>
            <div className="grid">
                {turnos.length === 0 ? <p className="text-muted">No hay turnos programados.</p> : 
                    turnos.map(turno => (
                        <div key={turno.id} className="card">
                            <div className="card-header">
                                <div>
                                    <h3 className="card-title">{turno.nombre || 'Turno General'}</h3>
                                    <div className="card-subtitle">{turno.fecha}</div>
                                </div>
                                <span className={`card-badge ${turno.disponibles > 0 ? 'badge-active' : 'badge-full'}`}>
                                    {turno.disponibles} disponibles
                                </span>
                            </div>
                            <div className="card-body">
                                <p><strong>Horario:</strong> {turno.horaInicio} - {turno.horaFin}</p>
                                {turno.descripcion && (
                                    <div className="card-desc">"{turno.descripcion}"</div>
                                )}
                                <div style={{marginTop: '10px', fontSize: '0.8rem', color: '#64748b'}}>
                                    Capacidad total: {turno.capacidadMaxima} personas
                                </div>
                            </div>
                            <div className="card-footer">
                                <button className={`btn w-full ${turno.disponibles > 0 ? 'btn-primary' : 'btn-outline'}`} disabled={turno.disponibles === 0} onClick={() => handleOpenReserva(turno)}>
                                    {turno.disponibles > 0 ? 'Reservar Cupo' : 'Agotado'}
                                </button>
                            </div>
                        </div>
                    ))
                }
            </div>
            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Confirmar Reserva">
                <div className="mb-4 p-3" style={{background:'#f1f5f9', borderRadius:'0.5rem'}}>
                    <p className="text-sm text-muted">Reservando para:</p>
                    <strong>{selectedTurno?.nombre}</strong><br/>
                    <span className="text-sm">{selectedTurno?.fecha} | {selectedTurno?.horaInicio} - {selectedTurno?.horaFin}</span>
                </div>
                <form onSubmit={handleReservar}>
                    <div className="form-group">
                        <label className="form-label">Nombre Completo</label>
                        <input className="form-input" required value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Carnet Identidad / DNI</label>
                        <input className="form-input" required value={formData.ci} onChange={e => setFormData({...formData, ci: e.target.value})} />
                    </div>
                    <div className="modal-actions">
                        <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancelar</button>
                        <button type="submit" className="btn btn-primary">Confirmar</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

const CRUDTurnos = () => {
    const { turnos, crearTurno, editarTurno, borrarTurno } = useTurnos();
    const [modalOpen, setModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState(null);

    const [formData, setFormData] = useState({ nombre: '', descripcion: '', fecha: '', horaInicio: '', horaFin: '', capacidadMaxima: '' });

    const resetForm = () => {
        setFormData({ nombre: '', descripcion: '', fecha: '', horaInicio: '', horaFin: '', capacidadMaxima: '' });
        setIsEditing(false);
        setEditId(null);
        setModalOpen(false);
    };

    const openCreate = () => { resetForm(); setModalOpen(true); };

    const openEdit = (turno) => {
        setFormData({
            nombre: turno.nombre, descripcion: turno.descripcion, fecha: turno.fecha,
            horaInicio: turno.horaInicio, horaFin: turno.horaFin, capacidadMaxima: turno.capacidadMaxima
        });
        setIsEditing(true);
        setEditId(turno.id);
        setModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const payload = { ...formData, capacidadMaxima: Number(formData.capacidadMaxima) };
        try {
            if (isEditing) await editarTurno(editId, payload);
            else await crearTurno(payload);
            resetForm();
        } catch (err) { }
    };

    return (
        <div className="container">
            <div className="flex justify-between items-center mb-4">
                <h2>Gestión de Turnos</h2>
                <button className="btn btn-primary" onClick={openCreate}>+ Nuevo Turno</button>
            </div>
            <div className="table-container">
                <table>
                    <thead>
                        <tr><th>Nombre</th><th>Fecha</th><th>Horario</th><th>Ocupación</th><th>Estado</th><th>Acciones</th></tr>
                    </thead>
                    <tbody>
                        {turnos.map(t => (
                            <tr key={t.id}>
                                <td>
                                    <div style={{fontWeight:600}}>{t.nombre}</div>
                                    <div className="text-sm text-muted" style={{maxWidth:'200px', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{t.descripcion}</div>
                                </td>
                                <td>{t.fecha}</td>
                                <td>{t.horaInicio} - {t.horaFin}</td>
                                <td>
                                    <div style={{width:'100px', height:'6px', background:'#e2e8f0', borderRadius:'3px', marginBottom:'4px'}}>
                                        <div style={{width: `${(t.ocupados/t.capacidadMaxima)*100}%`, background: t.ocupados === t.capacidadMaxima ? 'var(--danger)' : 'var(--success)', height:'100%', borderRadius:'3px'}}></div>
                                    </div>
                                    <span className="text-sm">{t.ocupados} / {t.capacidadMaxima}</span>
                                </td>
                                <td><span className="card-badge badge-active">{t.estado}</span></td>
                                <td>
                                    <div className="flex gap-2">
                                        <button className="btn btn-sm btn-outline" onClick={() => openEdit(t)}>Editar</button>
                                        <button className="btn btn-sm btn-danger" onClick={() => borrarTurno(t.id)}>Borrar</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Modal isOpen={modalOpen} onClose={resetForm} title={isEditing ? 'Editar Turno' : 'Crear Turno'}>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Nombre del Turno *</label>
                        <input className="form-input" required placeholder="Ej: Medicina General - Mañana" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Descripción</label>
                        <textarea className="form-textarea" placeholder="Detalles adicionales..." value={formData.descripcion} onChange={e => setFormData({...formData, descripcion: e.target.value})}></textarea>
                    </div>
                    <div className="grid-2">
                        <div className="form-group">
                            <label className="form-label">Fecha *</label>
                            <input type="date" className="form-input" required value={formData.fecha} onChange={e => setFormData({...formData, fecha: e.target.value})} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Capacidad *</label>
                            <input type="number" min="1" className="form-input" required value={formData.capacidadMaxima} onChange={e => setFormData({...formData, capacidadMaxima: e.target.value})} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Inicio *</label>
                            <input type="time" className="form-input" required value={formData.horaInicio} onChange={e => setFormData({...formData, horaInicio: e.target.value})} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Fin *</label>
                            <input type="time" className="form-input" required value={formData.horaFin} onChange={e => setFormData({...formData, horaFin: e.target.value})} />
                        </div>
                    </div>
                    <div className="modal-actions">
                        <button type="button" className="btn btn-outline" onClick={resetForm}>Cancelar</button>
                        <button type="submit" className="btn btn-primary">Guardar</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

const ListadoReservas = () => {
    const { reservas, cancelarReserva } = useReservas();
    return (
        <div className="container">
            <h2 className="mb-4">Registro de Reservas</h2>
            <div className="table-container">
                <table>
                    <thead>
                        <tr><th>Fecha/Hora Reserva</th><th>Cliente</th><th>Documento</th><th>Turno Asignado</th><th>Estado</th><th>Acción</th></tr>
                    </thead>
                    <tbody>
                        {reservas.map(r => (
                            <tr key={r.id}>
                                <td>
                                    <div>{new Date(r.fechaReserva).toLocaleDateString()}</div>
                                    <div className="text-sm text-muted">{new Date(r.fechaReserva).toLocaleTimeString()}</div>
                                </td>
                                <td>{r.nombreCliente}</td>
                                <td>{r.carnetIdentidad}</td>
                                <td>
                                    {r.turno ? (
                                        <div>
                                            <span style={{fontWeight:600}}>{r.turno.nombre}</span>
                                            <div className="text-sm text-muted">{r.turno.fecha} {r.turno.horaInicio}</div>
                                        </div>
                                    ) : <span className="text-muted">Turno eliminado</span>}
                                </td>
                                <td>
                                    <span className={`card-badge ${r.estado === 'CONFIRMADA' ? 'badge-active' : 'badge-full'}`}>{r.estado}</span>
                                </td>
                                <td>
                                    {r.estado === 'CONFIRMADA' && (
                                        <button className="btn btn-sm btn-danger" onClick={() => cancelarReserva(r.id)}>Cancelar</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ==========================================
// 5. LAYOUTS & ROUTING
// ==========================================

const ProtectedRoute = ({ children }) => {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const AdminLayout = () => {
    const { logout, user } = useAuth();
    const location = useLocation();
    const isActive = (path) => location.pathname.includes(path) ? 'var(--primary)' : 'var(--text-main)';

    return (
        <div>
            <header>
                <div className="container nav-content">
                    <Link to="/admin" className="nav-brand"><span>🗓️</span> Turnos Admin</Link>
                    <div className="nav-links">
                        <span className="text-sm text-muted">Hola, {user?.email.split('@')[0]}</span>
                        <button onClick={logout} className="btn btn-sm btn-outline">Salir</button>
                    </div>
                </div>
            </header>
            <div className="container mt-4">
                <nav style={{marginBottom: '2rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem'}}>
                    <Link to="/admin/turnos" className="btn btn-outline mr-2" style={{marginRight: '10px', color: isActive('turnos'), borderColor: isActive('turnos') === 'var(--primary)' ? 'var(--primary)' : 'var(--border)'}}>Gestión Turnos</Link>
                    <Link to="/admin/reservas" className="btn btn-outline" style={{color: isActive('reservas'), borderColor: isActive('reservas') === 'var(--primary)' ? 'var(--primary)' : 'var(--border)'}}>Ver Reservas</Link>
                </nav>
                <Outlet />
            </div>
        </div>
    );
};

const PublicLayout = () => {
    const { isAuthenticated, user, logout } = useAuth();
    const navigate = useNavigate();

    return (
        <div>
            <header>
                <div className="container nav-content">
                    <Link to="/" className="nav-brand"><span>🗓️</span> Sistema de Turnos</Link>
                    <div className="nav-links">
                        {!isAuthenticated ? (
                            <button className="btn btn-sm btn-primary" onClick={() => navigate('/login')}>Acceso Admin</button>
                        ) : (
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted">Hola, {user?.email.split('@')[0]}</span>
                                <button className="btn btn-sm btn-primary" onClick={() => navigate('/admin')}>Ir al Panel</button>
                                <button className="btn btn-sm btn-outline" onClick={logout}>Salir</button>
                            </div>
                        )}
                    </div>
                </div>
            </header>
            <main><Outlet /></main>
        </div>
    );
};

const App = () => {
    return (
        <HashRouter>
            <ToastProvider>
                <AuthProvider>
                    <Routes>
                        <Route element={<PublicLayout />}>
                            <Route path="/" element={<TurnosDisponibles />} />
                            <Route path="login" element={<Login />} />
                        </Route>
                        <Route path="admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
                            <Route path="turnos" element={<CRUDTurnos />} />
                            <Route path="reservas" element={<ListadoReservas />} />
                        </Route>
                    </Routes>
                </AuthProvider>
            </ToastProvider>
        </HashRouter>
    );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);