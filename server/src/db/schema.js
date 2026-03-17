const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../data/maintenance.db');

// Ensure data directory exists
const fs = require('fs');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS tenants (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    unit TEXT NOT NULL,
    phone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS work_orders (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('hvac','lighting','plumbing','fire_system','electrical','general','emergency')),
    priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high','emergency')),
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','completed','closed')),
    location TEXT,
    assigned_to TEXT,
    manager_notes TEXT,
    tenant_response_sent INTEGER DEFAULT 0,
    completion_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
  );

  CREATE TABLE IF NOT EXISTS work_order_photos (
    id TEXT PRIMARY KEY,
    work_order_id TEXT NOT NULL,
    filename TEXT NOT NULL,
    original_name TEXT NOT NULL,
    uploaded_by TEXT NOT NULL CHECK(uploaded_by IN ('tenant','manager')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id)
  );

  CREATE TABLE IF NOT EXISTS recurring_maintenance (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL CHECK(category IN ('hvac','lighting','fire_system','electrical','plumbing','general')),
    frequency TEXT NOT NULL CHECK(frequency IN ('weekly','monthly','quarterly','semi_annual','annual')),
    last_completed DATETIME,
    next_due DATETIME NOT NULL,
    assigned_to TEXT,
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','in_progress','completed','overdue')),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS maintenance_logs (
    id TEXT PRIMARY KEY,
    recurring_id TEXT NOT NULL,
    completed_by TEXT NOT NULL,
    notes TEXT,
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recurring_id) REFERENCES recurring_maintenance(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    work_order_id TEXT NOT NULL,
    sender_type TEXT NOT NULL CHECK(sender_type IN ('tenant','manager')),
    sender_name TEXT NOT NULL,
    message TEXT NOT NULL,
    is_emergency INTEGER DEFAULT 0,
    read_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id)
  );
`);

// Seed demo data if empty
const tenantCount = db.prepare('SELECT COUNT(*) as count FROM tenants').get();
if (tenantCount.count === 0) {
  const { v4: uuidv4 } = require('uuid');

  const insertTenant = db.prepare(
    'INSERT INTO tenants (id, name, email, unit, phone) VALUES (?, ?, ?, ?, ?)'
  );
  const t1 = uuidv4();
  const t2 = uuidv4();
  insertTenant.run(t1, 'Alice Johnson', 'alice@example.com', '2A', '555-0101');
  insertTenant.run(t2, 'Bob Martinez', 'bob@example.com', '3B', '555-0102');

  const insertOrder = db.prepare(`
    INSERT INTO work_orders (id, tenant_id, title, description, category, priority, status, location)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertOrder.run(uuidv4(), t1, 'HVAC too hot in office', 'The temperature in my unit has been above 80°F for two days. The thermostat is set to 70 but it is not cooling.', 'hvac', 'high', 'open', 'Unit 2A');
  insertOrder.run(uuidv4(), t2, 'Flickering lights in hallway', 'The lights in the 3rd floor hallway flicker every few minutes.', 'lighting', 'normal', 'in_progress', '3rd Floor Hallway');

  const insertMaintenance = db.prepare(`
    INSERT INTO recurring_maintenance (id, title, description, category, frequency, next_due, assigned_to)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertMaintenance.run(uuidv4(), 'HVAC Filter Replacement', 'Replace all HVAC filters and inspect units for wear', 'hvac', 'quarterly', '2026-04-01', 'Maintenance Team');
  insertMaintenance.run(uuidv4(), 'Fire System Inspection', 'Test all sprinklers, alarms, and extinguishers', 'fire_system', 'semi_annual', '2026-06-01', 'Fire Safety Contractor');
  insertMaintenance.run(uuidv4(), 'Lighting Inspection', 'Check all common area lights, replace bulbs, inspect fixtures', 'lighting', 'monthly', '2026-04-15', 'Maintenance Team');
  insertMaintenance.run(uuidv4(), 'BAS System Check', 'Inspect Building Automation System sensors and controls', 'hvac', 'monthly', '2026-04-01', 'Maintenance Team');
}

module.exports = db;
