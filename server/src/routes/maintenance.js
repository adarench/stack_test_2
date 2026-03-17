const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/schema');

const router = express.Router();

// GET all recurring maintenance tasks
router.get('/', (req, res) => {
  const { category, status } = req.query;
  let query = 'SELECT * FROM recurring_maintenance';
  const conditions = [];
  const params = [];
  if (category) { conditions.push('category = ?'); params.push(category); }
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY next_due ASC';

  // Mark overdue items
  db.prepare(`
    UPDATE recurring_maintenance SET status = 'overdue'
    WHERE next_due < datetime('now') AND status = 'scheduled'
  `).run();

  const tasks = db.prepare(query).all(...params);
  res.json(tasks);
});

// GET single maintenance task with logs
router.get('/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM recurring_maintenance WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Maintenance task not found' });

  const logs = db.prepare('SELECT * FROM maintenance_logs WHERE recurring_id = ? ORDER BY completed_at DESC').all(req.params.id);
  res.json({ ...task, logs });
});

// POST create recurring maintenance task
router.post('/', (req, res) => {
  const { title, description, category, frequency, next_due, assigned_to } = req.body;
  if (!title || !category || !frequency || !next_due) {
    return res.status(400).json({ error: 'title, category, frequency, and next_due are required' });
  }
  const id = uuidv4();
  db.prepare(`
    INSERT INTO recurring_maintenance (id, title, description, category, frequency, next_due, assigned_to)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, title, description || null, category, frequency, next_due, assigned_to || null);

  const task = db.prepare('SELECT * FROM recurring_maintenance WHERE id = ?').get(id);
  res.status(201).json(task);
});

// POST complete a maintenance task (logs completion and schedules next)
router.post('/:id/complete', (req, res) => {
  const { completed_by, notes } = req.body;
  if (!completed_by) return res.status(400).json({ error: 'completed_by is required' });

  const task = db.prepare('SELECT * FROM recurring_maintenance WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Maintenance task not found' });

  // Calculate next due date based on frequency
  const nextDue = calculateNextDue(task.frequency);

  const logId = uuidv4();
  db.prepare(`
    INSERT INTO maintenance_logs (id, recurring_id, completed_by, notes)
    VALUES (?, ?, ?, ?)
  `).run(logId, req.params.id, completed_by, notes || null);

  db.prepare(`
    UPDATE recurring_maintenance
    SET status = 'scheduled', last_completed = CURRENT_TIMESTAMP, next_due = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(nextDue, req.params.id);

  const updated = db.prepare('SELECT * FROM recurring_maintenance WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// PATCH update maintenance task
router.patch('/:id', (req, res) => {
  const { title, description, assigned_to, next_due, status, notes } = req.body;
  const task = db.prepare('SELECT * FROM recurring_maintenance WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Maintenance task not found' });

  const updates = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (assigned_to !== undefined) updates.assigned_to = assigned_to;
  if (next_due !== undefined) updates.next_due = next_due;
  if (status !== undefined) updates.status = status;
  if (notes !== undefined) updates.notes = notes;

  if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No fields to update' });

  const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE recurring_maintenance SET ${setClauses} WHERE id = ?`).run(...Object.values(updates), req.params.id);

  const updated = db.prepare('SELECT * FROM recurring_maintenance WHERE id = ?').get(req.params.id);
  res.json(updated);
});

function calculateNextDue(frequency) {
  const now = new Date();
  switch (frequency) {
    case 'weekly': now.setDate(now.getDate() + 7); break;
    case 'monthly': now.setMonth(now.getMonth() + 1); break;
    case 'quarterly': now.setMonth(now.getMonth() + 3); break;
    case 'semi_annual': now.setMonth(now.getMonth() + 6); break;
    case 'annual': now.setFullYear(now.getFullYear() + 1); break;
    default: now.setMonth(now.getMonth() + 1);
  }
  return now.toISOString().split('T')[0];
}

module.exports = router;
