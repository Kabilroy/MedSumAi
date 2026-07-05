import mysql, { Pool } from "mysql2/promise";
import fs from "fs";
import path from "path";

// Configuration from user prompt and dotenv
const MYSQL_CONFIG = {
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "3306", 10),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "Kabilan@123",
  database: process.env.DB_NAME || "USER",
};

const LOCAL_DB_PATH = path.join(process.cwd(), "local_db.json");

interface LocalDB {
  users: Record<string, { id: string; email: string; passwordHash: string; displayName: string }>;
  reports: Array<{
    id: string;
    userId: string;
    name: string;
    reportText: string;
    activeMode: string;
    summarizeResult: string | null;
    extractResult: any | null;
    trendResultText: string | null;
    trendTimeline: any[];
    trendTestName: string;
    createdAt: string;
  }>;
}

let pool: Pool | null = null;
let isConnectedToMySQL = false;
let dbError: string | null = null;

// Initialize local JSON DB if it doesn't exist
function getLocalDB(): LocalDB {
  try {
    if (!fs.existsSync(LOCAL_DB_PATH)) {
      const initial: LocalDB = { users: {}, reports: [] };
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2));
      return initial;
    }
    const data = fs.readFileSync(LOCAL_DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Local DB read error, resetting:", err);
    return { users: {}, reports: [] };
  }
}

function saveLocalDB(data: LocalDB) {
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Local DB save error:", err);
  }
}

export async function initDatabase() {
  console.log("Initializing SQL Database...");
  console.log(`Connection attempt: mysql://${MYSQL_CONFIG.user}:***@${MYSQL_CONFIG.host}:${MYSQL_CONFIG.port}`);

  try {
    // 1. Attempt to connect to MySQL without selecting a database first
    const initConnection = await mysql.createConnection({
      host: MYSQL_CONFIG.host,
      port: MYSQL_CONFIG.port,
      user: MYSQL_CONFIG.user,
      password: MYSQL_CONFIG.password,
      connectTimeout: 5000, // 5 seconds timeout
    });

    console.log("Successfully connected to MySQL server. Creating database if needed...");
    await initConnection.query(`CREATE DATABASE IF NOT EXISTS \`${MYSQL_CONFIG.database}\``);
    await initConnection.end();

    // 2. Setup connection pool for the selected database
    pool = mysql.createPool({
      host: MYSQL_CONFIG.host,
      port: MYSQL_CONFIG.port,
      user: MYSQL_CONFIG.user,
      password: MYSQL_CONFIG.password,
      database: MYSQL_CONFIG.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    // 3. Create tables if they do not exist
    const connection = await pool.getConnection();
    try {
      console.log("Creating tables inside MySQL...");
      await connection.query(`
        CREATE TABLE IF NOT EXISTS users (
          id VARCHAR(255) PRIMARY KEY,
          email VARCHAR(255) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          display_name VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS saved_reports (
          id VARCHAR(255) PRIMARY KEY,
          user_id VARCHAR(255) NOT NULL,
          name VARCHAR(255) NOT NULL,
          report_text TEXT NOT NULL,
          active_mode VARCHAR(50) NOT NULL,
          summarize_result TEXT,
          extract_result TEXT, -- JSON string
          trend_result_text TEXT,
          trend_timeline TEXT, -- JSON string
          trend_test_name VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `);
      console.log("MySQL tables successfully verified/created.");
      isConnectedToMySQL = true;
      dbError = null;
    } finally {
      connection.release();
    }
  } catch (err: any) {
    console.warn("Notice: Could not connect to the specified MySQL database.");
    console.warn("Connection details:", err.message || err);
    console.warn("Note: If you specified 'localhost' or '127.0.0.1', remember that this application is hosted in a cloud environment (Cloud Run) and cannot access your local computer's localhost port 3306 directly. You can use a public database host or proceed with our automatic local JSON file database fallback!");
    isConnectedToMySQL = false;
    dbError = err.message || "Connection timeout or refuse";
    console.log("Falling back to local persistent JSON file database (local_db.json) for bulletproof uptime.");
  }
}

export function getDatabaseStatus() {
  return {
    connected: isConnectedToMySQL,
    type: isConnectedToMySQL ? "MySQL" : "Local JSON File Fallback",
    host: MYSQL_CONFIG.host,
    port: MYSQL_CONFIG.port,
    database: MYSQL_CONFIG.database,
    error: dbError,
  };
}

// --- USER OPERATIONS ---
export async function dbCreateUser(id: string, email: string, passwordHash: string, displayName: string) {
  const normalizedEmail = email.trim().toLowerCase();
  
  if (isConnectedToMySQL && pool) {
    try {
      await pool.query(
        "INSERT INTO users (id, email, password_hash, display_name) VALUES (?, ?, ?, ?)",
        [id, normalizedEmail, passwordHash, displayName]
      );
      return { id, email: normalizedEmail, displayName };
    } catch (err: any) {
      console.error("MySQL Create User Error:", err);
      throw err;
    }
  } else {
    // Fallback
    const local = getLocalDB();
    if (local.users[normalizedEmail]) {
      throw new Error("User already exists");
    }
    local.users[normalizedEmail] = { id, email: normalizedEmail, passwordHash, displayName };
    saveLocalDB(local);
    return { id, email: normalizedEmail, displayName };
  }
}

export async function dbGetUserByEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (isConnectedToMySQL && pool) {
    try {
      const [rows]: any = await pool.query("SELECT * FROM users WHERE email = ?", [normalizedEmail]);
      if (rows.length === 0) return null;
      const user = rows[0];
      return {
        id: user.id,
        email: user.email,
        passwordHash: user.password_hash,
        displayName: user.display_name,
      };
    } catch (err) {
      console.error("MySQL Get User Error:", err);
      throw err;
    }
  } else {
    // Fallback
    const local = getLocalDB();
    const user = local.users[normalizedEmail];
    return user || null;
  }
}

// --- REPORT OPERATIONS ---
export async function dbSaveReport(report: {
  id: string;
  userId: string;
  name: string;
  reportText: string;
  activeMode: string;
  summarizeResult: string | null;
  extractResult: any | null;
  trendResultText: string | null;
  trendTimeline: any[];
  trendTestName: string;
  createdAt: string;
}) {
  if (isConnectedToMySQL && pool) {
    try {
      await pool.query(
        `INSERT INTO saved_reports 
         (id, user_id, name, report_text, active_mode, summarize_result, extract_result, trend_result_text, trend_timeline, trend_test_name, created_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          report.id,
          report.userId,
          report.name,
          report.reportText,
          report.activeMode,
          report.summarizeResult,
          report.extractResult ? JSON.stringify(report.extractResult) : null,
          report.trendResultText,
          report.trendTimeline ? JSON.stringify(report.trendTimeline) : null,
          report.trendTestName,
          new Date(report.createdAt),
        ]
      );
    } catch (err) {
      console.error("MySQL Save Report Error:", err);
      throw err;
    }
  } else {
    // Fallback
    const local = getLocalDB();
    local.reports.unshift(report);
    saveLocalDB(local);
  }
  return report;
}

export async function dbGetReportsByUser(userId: string) {
  if (isConnectedToMySQL && pool) {
    try {
      const [rows]: any = await pool.query(
        "SELECT * FROM saved_reports WHERE user_id = ? ORDER BY created_at DESC",
        [userId]
      );
      return rows.map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        name: row.name,
        reportText: row.report_text,
        activeMode: row.active_mode,
        summarizeResult: row.summarize_result,
        extractResult: row.extract_result ? JSON.parse(row.extract_result) : null,
        trendResultText: row.trend_result_text,
        trendTimeline: row.trend_timeline ? JSON.parse(row.trend_timeline) : [],
        trendTestName: row.trend_test_name || "",
        createdAt: row.created_at.toISOString ? row.created_at.toISOString() : row.created_at,
      }));
    } catch (err) {
      console.error("MySQL Get Reports Error:", err);
      throw err;
    }
  } else {
    // Fallback
    const local = getLocalDB();
    return local.reports.filter((r) => r.userId === userId);
  }
}

export async function dbDeleteReport(id: string, userId: string) {
  if (isConnectedToMySQL && pool) {
    try {
      await pool.query("DELETE FROM saved_reports WHERE id = ? AND user_id = ?", [id, userId]);
    } catch (err) {
      console.error("MySQL Delete Report Error:", err);
      throw err;
    }
  } else {
    // Fallback
    const local = getLocalDB();
    local.reports = local.reports.filter((r) => !(r.id === id && r.userId === userId));
    saveLocalDB(local);
  }
}
