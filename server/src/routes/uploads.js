const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/schema');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  }
});

// POST upload photo(s) for a work order
router.post('/work-orders/:id/photos', upload.array('photos', 10), (req, res) => {
  const order = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(req.params.id);
  if (!order) {
    // Clean up uploaded files
    req.files?.forEach(f => fs.unlinkSync(f.path));
    return res.status(404).json({ error: 'Work order not found' });
  }

  const { uploaded_by } = req.body;
  if (!uploaded_by || !['tenant', 'manager'].includes(uploaded_by)) {
    req.files?.forEach(f => fs.unlinkSync(f.path));
    return res.status(400).json({ error: 'uploaded_by must be "tenant" or "manager"' });
  }

  const insertPhoto = db.prepare(`
    INSERT INTO work_order_photos (id, work_order_id, filename, original_name, uploaded_by)
    VALUES (?, ?, ?, ?, ?)
  `);

  const photos = (req.files || []).map(file => {
    const id = uuidv4();
    insertPhoto.run(id, req.params.id, file.filename, file.originalname, uploaded_by);
    return db.prepare('SELECT * FROM work_order_photos WHERE id = ?').get(id);
  });

  res.status(201).json(photos);
});

// GET photo
router.get('/:filename', (req, res) => {
  const filePath = path.join(UPLOAD_DIR, req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
  res.sendFile(filePath);
});

module.exports = router;
