// server.js
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

// Datos en memoria
let honorarios = [
  {
    id: 1,
    medico_id: 1,
    medico_nombre: "Dra. María García",
    paciente_id: 1,
    paciente_nombre: "Juan Pérez",
    fecha: "2024-01-15",
    monto: 3500,
    descripcion: "Consulta General",
    estado: "pagado",
  },
  {
    id: 2,
    medico_id: 2,
    medico_nombre: "Dr. Carlos Ruiz",
    paciente_id: 2,
    paciente_nombre: "Ana López",
    fecha: "2024-01-16",
    monto: 5000,
    descripcion: "Especialidad Neurología",
    estado: "pendiente",
  },
  {
    id: 3,
    medico_id: 1,
    medico_nombre: "Dra. María García",
    paciente_id: 3,
    paciente_nombre: "Roberto Silva",
    fecha: "2024-01-17",
    monto: 4500,
    descripcion: "Urgencia",
    estado: "pagado",
  },
];

let medicos = [
  {
    id: 1,
    nombre: "Dra. María García",
    especialidad: "Medicina General",
    email: "maria.garcia@hospital.com",
    telefono: "555-0101",
  },
  {
    id: 2,
    nombre: "Dr. Carlos Ruiz",
    especialidad: "Neurología",
    email: "carlos.ruiz@hospital.com",
    telefono: "555-0102",
  },
  {
    id: 3,
    nombre: "Dr. Luis Martínez",
    especialidad: "Cardiología",
    email: "luis.martinez@hospital.com",
    telefono: "555-0103",
  },
];

let pacientes = [
  {
    id: 1,
    nombre: "Juan Pérez",
    email: "juan.perez@email.com",
    telefono: "555-2001",
  },
  {
    id: 2,
    nombre: "Ana López",
    email: "ana.lopez@email.com",
    telefono: "555-2002",
  },
  {
    id: 3,
    nombre: "Roberto Silva",
    email: "roberto.silva@email.com",
    telefono: "555-2003",
  },
];

let nextId = 4;

// CONFIGURACIÓN CORS ACTUALIZADA - CORREGIDA PARA TU FRONTEND
app.use(
  cors({
    origin: function (origin, callback) {
      // Lista de orígenes permitidos
      const allowedOrigins = [
        'https://6pyrnz.csb.app',     // TU CodeSandbox actual
        'https://74f6nf.csb.app',     // CodeSandbox anterior
        'http://localhost:3000',       // Desarrollo local
        'http://localhost:3001',       // Puerto alternativo local
      ];
      
      // Permitir requests sin origin (ej: Postman) o si está en la lista
      if (!origin) return callback(null, true);
      
      // Permitir cualquier subdominio de csb.app para flexibilidad
      if (origin.includes('.csb.app') || allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS: ' + origin));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposedHeaders: ["Content-Range", "X-Content-Range"],
    maxAge: 86400,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware para loggear peticiones
app.use((req, res, next) => {
  console.log(
    `${new Date().toISOString()} - ${req.method} ${req.path} - Origin: ${
      req.headers.origin
    }`
  );
  if (req.method === "OPTIONS") {
    console.log("Preflight request handled");
  }
  next();
});

// Ruta raíz
app.get("/", (req, res) => {
  res.json({
    message: "API de Honorarios Médicos",
    status: "running",
    endpoints: {
      health: "/api/health",
      honorarios: "/api/honorarios",
      medicos: "/api/medicos",
      pacientes: "/api/pacientes",
    },
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Backend de Honorarios Médicos funcionando",
    timestamp: new Date().toISOString(),
    cors_enabled: true,
    allowed_origins: "*.csb.app y localhost"
  });
});

// ============= RUTAS DE HONORARIOS =============

// Obtener estadísticas ANTES que la ruta con :id
app.get("/api/honorarios/estadisticas", (req, res) => {
  const totalHonorarios = honorarios.length;
  const montoTotal = honorarios.reduce((sum, h) => sum + h.monto, 0);
  const montoPromedio = totalHonorarios > 0 ? montoTotal / totalHonorarios : 0;
  const honorariosPagados = honorarios.filter((h) => h.estado === "pagado");
  const honorariosPendientes = honorarios.filter(
    (h) => h.estado === "pendiente"
  );
  const honorariosCancelados = honorarios.filter(
    (h) => h.estado === "cancelado"
  );

  res.json({
    total_honorarios: totalHonorarios,
    monto_total: montoTotal,
    monto_promedio: montoPromedio,
    honorarios_pagados: honorariosPagados.length,
    honorarios_pendientes: honorariosPendientes.length,
    honorarios_cancelados: honorariosCancelados.length,
    monto_pendiente: honorariosPendientes.reduce((sum, h) => sum + h.monto, 0),
    monto_cobrado: honorariosPagados.reduce((sum, h) => sum + h.monto, 0),
  });
});

// Performance de doctores
app.get("/api/honorarios/performance", (req, res) => {
  const performance = {};

  honorarios.forEach((h) => {
    if (!performance[h.medico_id]) {
      performance[h.medico_id] = {
        doctorId: h.medico_id.toString(),
        doctorName: h.medico_nombre,
        specialty: "Medicina General",
        totalPatients: new Set(),
        totalFees: 0,
        totalAmount: 0,
        pendingAmount: 0,
        paidAmount: 0,
      };
    }

    performance[h.medico_id].totalPatients.add(h.paciente_id);
    performance[h.medico_id].totalFees++;
    performance[h.medico_id].totalAmount += h.monto;

    if (h.estado === "pendiente") {
      performance[h.medico_id].pendingAmount += h.monto;
    } else if (h.estado === "pagado") {
      performance[h.medico_id].paidAmount += h.monto;
    }
  });

  const result = Object.values(performance).map((p) => ({
    ...p,
    totalPatients: p.totalPatients.size,
    averagePerPatient: p.totalAmount / p.totalPatients.size,
    satisfactionScore: 4.5 + Math.random() * 0.5,
  }));

  res.json(result);
});

// Obtener todos los honorarios
app.get("/api/honorarios", (req, res) => {
  const { estado, medico_id, paciente_id } = req.query;

  let filteredHonorarios = [...honorarios];

  if (estado) {
    filteredHonorarios = filteredHonorarios.filter((h) => h.estado === estado);
  }
  if (medico_id) {
    filteredHonorarios = filteredHonorarios.filter(
      (h) => h.medico_id == medico_id
    );
  }
  if (paciente_id) {
    filteredHonorarios = filteredHonorarios.filter(
      (h) => h.paciente_id == paciente_id
    );
  }

  res.json(filteredHonorarios);
});

// Obtener honorario por ID
app.get("/api/honorarios/:id", (req, res) => {
  const honorario = honorarios.find((h) => h.id == req.params.id);

  if (!honorario) {
    return res.status(404).json({ error: "Honorario no encontrado" });
  }

  res.json(honorario);
});

// Crear honorario
app.post("/api/honorarios", (req, res) => {
  const {
    medico_id,
    medico_nombre,
    paciente_id,
    paciente_nombre,
    fecha,
    monto,
    descripcion,
    estado = "pendiente",
  } = req.body;

  const nuevoHonorario = {
    id: nextId++,
    medico_id: medico_id || 1,
    medico_nombre: medico_nombre || `Médico ${medico_id}`,
    paciente_id: paciente_id || 1,
    paciente_nombre: paciente_nombre || `Paciente ${paciente_id}`,
    fecha: fecha || new Date().toISOString().split("T")[0],
    monto: monto || 0,
    descripcion: descripcion || "",
    estado,
  };

  honorarios.push(nuevoHonorario);
  res.status(201).json(nuevoHonorario);
});

// Actualizar honorario
app.put("/api/honorarios/:id", (req, res) => {
  const index = honorarios.findIndex((h) => h.id == req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: "Honorario no encontrado" });
  }

  honorarios[index] = {
    ...honorarios[index],
    ...req.body,
    id: honorarios[index].id,
  };

  res.json(honorarios[index]);
});

// Marcar como pagado
app.patch("/api/honorarios/:id/pagar", (req, res) => {
  const index = honorarios.findIndex((h) => h.id == req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: "Honorario no encontrado" });
  }

  honorarios[index].estado = "pagado";
  res.json(honorarios[index]);
});

// Eliminar honorario
app.delete("/api/honorarios/:id", (req, res) => {
  const index = honorarios.findIndex((h) => h.id == req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: "Honorario no encontrado" });
  }

  honorarios.splice(index, 1);
  res.status(204).send();
});

// ============= RUTAS DE MÉDICOS =============

// Obtener médicos profesionales
app.get("/api/medicos/professionals", (req, res) => {
  res.json(
    medicos.map((m) => ({
      ...m,
      tipo: "profesional",
    }))
  );
});

// Obtener todos los médicos
app.get("/api/medicos", (req, res) => {
  res.json(medicos);
});

// Obtener médico por ID
app.get("/api/medicos/:id", (req, res) => {
  const medico = medicos.find((m) => m.id == req.params.id);
  if (!medico) {
    return res.status(404).json({ error: "Médico no encontrado" });
  }
  res.json(medico);
});

// Crear médico
app.post("/api/medicos", (req, res) => {
  const nuevoMedico = {
    id: medicos.length + 1,
    ...req.body,
  };
  medicos.push(nuevoMedico);
  res.status(201).json(nuevoMedico);
});

// ============= RUTAS DE PACIENTES =============

app.get("/api/pacientes", (req, res) => {
  res.json(pacientes);
});

app.get("/api/pacientes/:id", (req, res) => {
  const paciente = pacientes.find((p) => p.id == req.params.id);
  if (!paciente) {
    return res.status(404).json({ error: "Paciente no encontrado" });
  }
  res.json(paciente);
});

app.post("/api/pacientes", (req, res) => {
  const nuevoPaciente = {
    id: pacientes.length + 1,
    ...req.body,
  };
  pacientes.push(nuevoPaciente);
  res.status(201).json(nuevoPaciente);
});

// ============= OTRAS RUTAS NECESARIAS =============

// Profesionales
app.get("/api/profesionales", (req, res) => {
  res.json(medicos);
});

// Prestadores
app.get("/api/prestadores", (req, res) => {
  res.json([
    { id: 1, nombre: "Hospital Central", tipo: "Hospital" },
    { id: 2, nombre: "Clínica San José", tipo: "Clínica" },
  ]);
});

// Compañías
app.get("/api/companias", (req, res) => {
  res.json([
    { id: 1, nombre: "Seguro Salud Plus" },
    { id: 2, nombre: "MediCare" },
  ]);
});

// Usuarios
app.get("/api/usuarios", (req, res) => {
  res.json([{ id: 1, nombre: "Admin", rol: "administrador" }]);
});

// Auth simulado
app.get("/api/auth2/token", (req, res) => {
  res.json({
    access_token: "fake-token-12345",
    expires_in: 3600,
    token_type: "Bearer",
  });
});

app.post("/api/auth2/token", (req, res) => {
  res.json({
    access_token: "fake-token-12345",
    expires_in: 3600,
    token_type: "Bearer",
  });
});

// Manejo de errores 404
app.use((req, res) => {
  console.log("404 - Ruta no encontrada:", req.method, req.path);
  res.status(404).json({
    error: "Endpoint no encontrado",
    path: req.path,
    method: req.method,
  });
});

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Error interno del servidor",
  });
});

// Iniciar servidor
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Backend corriendo en puerto ${PORT}`);
  console.log(`📍 Health check: /api/health`);
  console.log(`📊 CORS habilitado para CodeSandbox y localhost`);
  console.log(`📊 Endpoints disponibles:`);
  console.log(`   - GET /api/honorarios`);
  console.log(`   - GET /api/honorarios/estadisticas`);
  console.log(`   - GET /api/medicos`);
  console.log(`   - GET /api/pacientes`);
  console.log(`   - GET /api/profesionales`);
});
