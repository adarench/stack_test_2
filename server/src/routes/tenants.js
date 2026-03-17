const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/schema');

const router = express.Router();

// GET all tenants
router.get('/', (req, res) => {
  const tenants = db.prepare('SELECT * FROM tenants ORDER BY name').all();
  res.json(tenants);
});

// GET single tenant
router.get('/:id', (req, res) => {
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.params.id);
  if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
  res.json(tenant);
});

// POST create tenant
router.post('/', (req, res) => {
  const { name, email, unit, phone } = req.body;
  if (!name || !email || !unit) {
    return res.status(400).json({ error: 'name, email, and unit are required' });
  }
  const id = uuidv4();
  try {
    db.prepare('INSERT INTO tenants (id, name, email, unit, phone) VALUES (?, ?, ?, ?, ?)').run(id, name, email, unit, phone || null);
    const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(id);
    res.status(201).json(tenant);
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
