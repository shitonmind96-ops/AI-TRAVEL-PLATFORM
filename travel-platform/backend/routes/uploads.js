const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const Trip = require('../models/Trip');

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(uploadDir, req.user._id.toString());
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Invalid file type. Only JPEG, PNG, GIF, WebP, PDF allowed.'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 }
});

router.use(authenticate);

// Upload document to trip
router.post('/trip/:tripId', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const hasAccess = trip.owner.toString() === req.user._id.toString() ||
      trip.collaborators.some(c => c.user.toString() === req.user._id.toString());
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Access denied' });

    const fileUrl = `/uploads/${req.user._id}/${req.file.filename}`;
    const doc = {
      name: req.body.name || req.file.originalname,
      type: req.file.mimetype,
      url: fileUrl,
      uploadedBy: req.user._id,
      uploadedAt: new Date()
    };

    trip.documents.push(doc);
    await trip.save();

    res.json({ success: true, data: doc, url: `${process.env.BASE_URL || ''}${fileUrl}` });
  } catch (error) {
    next(error);
  }
});

// Upload receipt for expense
router.post('/receipt', upload.single('receipt'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const fileUrl = `/uploads/${req.user._id}/${req.file.filename}`;
    res.json({ success: true, url: fileUrl });
  } catch (error) {
    next(error);
  }
});

// Delete document from trip
router.delete('/trip/:tripId/doc/:docId', async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const docIndex = trip.documents.findIndex(d => d._id.toString() === req.params.docId);
    if (docIndex === -1) return res.status(404).json({ success: false, message: 'Document not found' });

    const doc = trip.documents[docIndex];
    const filePath = path.join(__dirname, '..', doc.url);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    trip.documents.splice(docIndex, 1);
    await trip.save();

    res.json({ success: true, message: 'Document deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
