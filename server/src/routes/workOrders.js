const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/schema');

const router = express.Router();

// GET all work orders (with tenant info and photos)
router.get('/', (req, res) => {
  const { status, priority, category, tenant_id } = req.query;
  let query = `
    SELECT wo.*, t.name as tenant_name, t.email as tenant_email, t.unit as tenant_unit,
           COUNT(wop.id) as photo_count
    FROM work_orders wo
    JOIN tenants t ON wo.tenant_id = t.id
    LEFT JOIN work_order_photos wop ON wo.id = wop.work_order_id
  `;
  const conditions = [];
  const params = [];
  if (status) { conditions.push('wo.status = ?'); params.push(status); }
  if (priority) { conditions.push('wo.priority = ?'); params.push(priority); }
  if (category) { conditions.push('wo.category = ?'); params.push(category); }
  if (tenant_id) { conditions.push('wo.tenant_id = ?'); params.push(tenant_id); }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' GROUP BY wo.id ORDER BY wo.created_at DESC';

  const orders = db.prepare(query).all(...params);
  res.json(orders);
});

// GET single work order with messages and photos
router.get('/:id', (req, res) => {
  const order = db.prepare(`
    SELECT wo.*, t.name as tenant_name, t.email as tenant_email, t.unit as tenant_unit, t.phone as tenant_phone
    FROM work_orders wo
    JOIN tenants t ON wo.tenant_id = t.id
    WHERE wo.id = ?
  `).get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Work order not found' });

  const photos = db.prepare('SELECT * FROM work_order_photos WHERE work_order_id = ? ORDER BY created_at').all(req.params.id);
  const messages = db.prepare('SELECT * FROM messages WHERE work_order_id = ? ORDER BY created_at').all(req.params.id);

  res.json({ ...order, photos, messages });
});

// POST create work order (by tenant)
router.post('/', (req, res) => {
  const { tenant_id, title, description, category, priority, location } = req.body;
  if (!tenant_id || !title || !description || !category) {
    return res.status(400).json({ error: 'tenant_id, title, description, and category are required' });
  }

  const tenant = db.prepare('SELECT id FROM tenants WHERE id = ?').get(tenant_id);
  if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

  const id = uuidv4();
  const isEmergency = priority === 'emergency' || category === 'emergency';
  const finalPriority = isEmergency ? 'emergency' : (priority || 'normal');
  const finalCategory = isEmergency ? 'emergency' : category;

  db.prepare(`
    INSERT INTO work_orders (id, tenant_id, title, description, category, priority, location)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenant_id, title, description, finalCategory, finalPriority, location || null);

  const order = db.prepare(`
    SELECT wo.*, t.name as tenant_name, t.unit as tenant_unit
    FROM work_orders wo JOIN tenants t ON wo.tenant_id = t.id WHERE wo.id = ?
  `).get(id);

  // Emit socket event for emergency
  if (isEmergency && req.app.get('io')) {
    req.app.get('io').emit('emergency_alert', {
      work_order: order,
      message: `EMERGENCY: ${title} reported by ${order.tenant_name} in ${order.tenant_unit || location}`
    });
  }

  res.status(201).json(order);
});

// PATCH update work order status/notes (by manager)
router.patch('/:id', (req, res) => {
  const { status, assigned_to, manager_notes, completion_message, priority } = req.body;
  const order = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Work order not found' });

  const updates = {};
  if (status !== undefined) updates.status = status;
  if (assigned_to !== undefined) updates.assigned_to = assigned_to;
  if (manager_notes !== undefined) updates.manager_notes = manager_notes;
  if (completion_message !== undefined) {
    updates.completion_message = completion_message;
    updates.tenant_response_sent = 1;
  }
  if (priority !== undefined) updates.priority = priority;

  if (status === 'completed') {
    updates.completed_at = new Date().toISOString();
  }
  updates.updated_at = new Date().toISOString();

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE work_orders SET ${setClauses} WHERE id = ?`).run(...Object.values(updates), req.params.id);

  const updated = db.prepare(`
    SELECT wo.*, t.name as tenant_name, t.unit as tenant_unit
    FROM work_orders wo JOIN tenants t ON wo.tenant_id = t.id WHERE wo.id = ?
  `).get(req.params.id);

  res.json(updated);
});

// POST add message to work order
router.post('/:id/messages', (req, res) => {
  const { sender_type, sender_name, message, is_emergency } = req.body;
  if (!sender_type || !sender_name || !message) {
    return res.status(400).json({ error: 'sender_type, sender_name, and message are required' });
  }

  const order = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Work order not found' });

  const id = uuidv4();
  db.prepare(`
    INSERT INTO messages (id, work_order_id, sender_type, sender_name, message, is_emergency)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, req.params.id, sender_type, sender_name, message, is_emergency ? 1 : 0);

  const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(id);

  if (req.app.get('io')) {
    req.app.get('io').to(`order_${req.params.id}`).emit('new_message', msg);
    if (is_emergency) {
      req.app.get('io').emit('emergency_message', { work_order_id: req.params.id, message: msg });
    }
  }

  res.status(201).json(msg);
});

// GET stats summary for dashboard
router.get('/stats/summary', (req, res) => {
  const stats = {
    total: db.prepare("SELECT COUNT(*) as count FROM work_orders").get().count,
    open: db.prepare("SELECT COUNT(*) as count FROM work_orders WHERE status = 'open'").get().count,
    in_progress: db.prepare("SELECT COUNT(*) as count FROM work_orders WHERE status = 'in_progress'").get().count,
    completed: db.prepare("SELECT COUNT(*) as count FROM work_orders WHERE status = 'completed'").get().count,
    emergency: db.prepare("SELECT COUNT(*) as count FROM work_orders WHERE priority = 'emergency' AND status != 'closed'").get().count,
    by_category: db.prepare("SELECT category, COUNT(*) as count FROM work_orders GROUP BY category").all(),
  };
  res.json(stats);
});

module.exports = router;
