require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const pool = require("./src/config/db");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(500).json({ status: "error", message: "Database connection failed" });
  }
});

app.get("/api/dashboard/summary", async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM appointments) AS totalAppointments,
        (SELECT COUNT(*) FROM appointments WHERE status = 'Pending') AS pendingAppointments,
        (SELECT COUNT(*) FROM appointments WHERE status = 'Confirmed') AS confirmedAppointments,
        (SELECT COUNT(*) FROM appointments WHERE status = 'Completed') AS completedAppointments,
        (SELECT COUNT(*) FROM appointments WHERE status = 'Cancelled') AS cancelledAppointments,
        (SELECT COUNT(*) FROM messages) AS totalMessages,
        (SELECT COUNT(*) FROM services) AS totalServices
    `);
    const summary = Object.fromEntries(
      Object.entries(rows[0]).map(([key, value]) => [key, Number(value)])
    );
    res.set("Cache-Control", "no-store");
    res.json(summary);
  } catch (error) {
    console.error("Could not load dashboard summary:", error.message);
    res.status(500).json({ message: "Unable to load dashboard summary. Check the database connection." });
  }
});

app.get("/api/services", async (_req, res) => {
  try {
    let [rows] = await pool.query("SELECT id, name, description, icon FROM services ORDER BY id");
    if (rows.length === 0) {
      await pool.query(
        `INSERT INTO services (name, description, icon) VALUES
         ('General Consultation', 'Talk with a healthcare professional about common health concerns and next steps.', '🩺'),
         ('Health Screening', 'Routine checks that help you stay informed about your general wellbeing.', '🧪'),
         ('Vaccination', 'Learn about available vaccinations and arrange a visit with the care team.', '💉'),
         ('Wellness Guidance', 'Get practical guidance for healthy habits, prevention, and everyday wellbeing.', '🌿')`
      );
      [rows] = await pool.query("SELECT id, name, description, icon FROM services ORDER BY id");
    }
    res.set("Cache-Control", "no-store");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Unable to load services." });
  }
});

app.post("/api/appointments", async (req, res) => {
  const { fullName, email, phone, serviceId, date, time, notes = "" } = req.body;
  if (!fullName || !email || !phone || !serviceId || !date || !time) {
    return res.status(400).json({ message: "Please complete all required fields." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Please enter a valid email address." });
  }
  const chosenDate = new Date(`${date}T00:00:00`);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (Number.isNaN(chosenDate.getTime()) || chosenDate < today) {
    return res.status(400).json({ message: "Please choose today or a future date." });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO appointments
       (full_name, email, phone, service_id, appointment_date, appointment_time, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [fullName.trim(), email.trim(), phone.trim(), Number(serviceId), date, time, notes.trim()]
    );
    res.status(201).json({ message: "Appointment request submitted successfully.", id: result.insertId });
  } catch (error) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ message: "Please select a valid service." });
    }
    res.status(500).json({ message: "Could not submit your request. Please try again." });
  }
});

app.post("/api/messages", async (req, res) => {
  const { fullName, email, subject, message } = req.body;
  if (!fullName || !email || !subject || !message) {
    return res.status(400).json({ message: "Please complete all fields." });
  }
  try {
    await pool.query(
      "INSERT INTO messages (full_name, email, subject, message) VALUES (?, ?, ?, ?)",
      [fullName.trim(), email.trim(), subject.trim(), message.trim()]
    );
    res.status(201).json({ message: "Your message has been sent. Thank you!" });
  } catch (error) {
    res.status(500).json({ message: "Unable to send your message right now." });
  }
});

app.use("/api", (_req, res) => res.status(404).json({ message: "API route not found." }));

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

const requestedPort = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
if (!Number.isInteger(requestedPort) || requestedPort < 0 || requestedPort > 65535) {
  throw new Error("PORT must be an integer between 0 and 65535.");
}

function startServer(port, lastPort = Math.min(port + 10, 65535)) {
  const server = app.listen(port);
  server.once("listening", () => {
    const address = server.address();
    console.log(`CareForYou is running at http://localhost:${address.port}`);
  });
  server.once("error", error => {
    if (error.code === "EADDRINUSE" && port > 0 && port < lastPort) {
      console.warn(`Port ${port} is already in use; trying port ${port + 1}.`);
      startServer(port + 1, lastPort);
      return;
    }

    console.error(`Unable to start CareForYou on port ${port}: ${error.message}`);
    if (error.code === "EADDRINUSE") {
      console.error("Set PORT in .env to an available port and try again.");
    }
    process.exitCode = 1;
  });
}

startServer(requestedPort);