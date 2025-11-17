const express = require("express");
const cors = require("cors");
const app = express();

// ===== MIDDLEWARES =====
app.use(cors());

// Para poder leer body de formularios (x-www-form-urlencoded)
app.use(express.urlencoded({ extended: false }));

// Para poder leer JSON si hace falta
app.use(express.json());

// Servir archivos estáticos (index.html en /public)
app.use(express.static("public"));

// ===== "BASE DE DATOS" EN MEMORIA =====
// Cada usuario:
// { _id: "1", username: "luis", log: [ { description, duration, date } ] }
let users = [];
let nextUserId = 1;

function createUserId() {
  return String(nextUserId++);
}

// Helper para parsear fecha
function parseExerciseDate(dateStr) {
  if (!dateStr) {
    return new Date();
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    return new Date();
  }
  return d;
}

// ===== RUTA RAÍZ =====
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

// ===== 1) CREAR USUARIO: POST /api/users =====
// Body: username=<nombre>
app.post("/api/users", (req, res) => {
  const body = req.body || {};
  const username = body.username ? String(body.username).trim() : "";

  if (!username) {
    return res.status(400).json({ error: "Username is required" });
  }

  const newUser = {
    _id: createUserId(),
    username,
    log: []
  };

  users.push(newUser);

  // Respuesta solo con username y _id
  res.json({
    username: newUser.username,
    _id: newUser._id
  });
});

// ===== 2) LISTAR USUARIOS: GET /api/users =====
app.get("/api/users", (req, res) => {
  const list = users.map((u) => ({
    username: u.username,
    _id: u._id
  }));
  res.json(list);
});

// ===== 3) AGREGAR EJERCICIO: POST /api/users/:_id/exercises =====
// Body: description, duration, date (opcional)
app.post("/api/users/:_id/exercises", (req, res) => {
  const userId = req.params._id;
  const body = req.body || {};

  const description = body.description ? String(body.description).trim() : "";
  const durationRaw = body.duration;
  const dateRaw = body.date;

  // Buscar usuario
  const user = users.find((u) => u._id === userId);
  if (!user) {
    return res.status(400).json({ error: "User not found" });
  }

  if (!description || !durationRaw) {
    return res
      .status(400)
      .json({ error: "Description and duration are required" });
  }

  const duration = parseInt(durationRaw, 10);
  if (isNaN(duration)) {
    return res.status(400).json({ error: "Duration must be a number" });
  }

  const date = parseExerciseDate(dateRaw);

  const exercise = {
    description,
    duration,
    date
  };

  user.log.push(exercise);

  // Respuesta en el formato que pide freeCodeCamp
  res.json({
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date.toDateString(),
    _id: user._id
  });
});

// ===== 4) OBTENER LOGS: GET /api/users/:_id/logs =====
// Query params opcionales: from, to, limit
app.get("/api/users/:_id/logs", (req, res) => {
  const userId = req.params._id;
  const { from, to, limit } = req.query;

  const user = users.find((u) => u._id === userId);
  if (!user) {
    return res.status(400).json({ error: "User not found" });
  }

  let logs = user.log;

  let fromDate = null;
  let toDate = null;

  if (from) {
    const d = new Date(from);
    if (!isNaN(d.getTime())) {
      fromDate = d;
    }
  }

  if (to) {
    const d = new Date(to);
    if (!isNaN(d.getTime())) {
      toDate = d;
    }
  }

  if (fromDate) {
    logs = logs.filter((e) => e.date >= fromDate);
  }
  if (toDate) {
    logs = logs.filter((e) => e.date <= toDate);
  }

  let limitedLogs = logs;
  if (limit) {
    const n = parseInt(limit, 10);
    if (!isNaN(n) && n > 0) {
      limitedLogs = logs.slice(0, n);
    }
  }

  const logResponse = limitedLogs.map((e) => ({
    description: e.description,
    duration: e.duration,
    date: e.date.toDateString()
  }));

  res.json({
    username: user.username,
    count: logResponse.length,
    _id: user._id,
    log: logResponse
  });
});

// ===== ARRANCAR SERVIDOR =====
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log("Server is listening on port " + port);
});
