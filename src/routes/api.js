const express = require('express');
const router = express.Router();
const uploadService = require('../services/uploadService');
const fileService = require('../services/fileService');
const authenticateToken = require('../middleware/auth');
const path = require('path');

// Upload Endpoint (Protected)
// 1. Analyze Step
router.post('/upload/analyze', authenticateToken, (req, res, next) => {
    uploadService.single('note')(req, res, (err) => {
        if (err) {
            console.error('Multer Middleware Error:', err);
            return res.status(400).json({ error: 'Upload Error: ' + err.message });
        }
        next();
    });
}, async (req, res) => {
    try {
        console.log('Analyze Endpoint Hit. File:', req.file ? req.file.originalname : 'None');
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
        const result = await fileService.analyzeUpload(req.file);
        res.json(result);
    } catch (error) {
        console.error('Analyze Upload Error:', error);
        res.status(500).json({ error: 'Analysis failed', details: error.message });
    }
});

// 2. Publish Step
router.post('/upload/publish', authenticateToken, express.json(), async (req, res) => {
    try {
        const { temp_id, metadata } = req.body;
        if (!temp_id || !metadata) return res.status(400).json({ error: 'Missing data' });

        const result = await fileService.publishUpload(temp_id, metadata, req.user);
        res.json({ message: 'Published successfully', note: result });
    } catch (error) {
        res.status(500).json({ error: 'Publishing failed', details: error.message });
    }
});

// Deprecated single-step
router.post('/upload', authenticateToken, uploadService.single('note'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        res.status(400).json({ error: 'Please use the new interactive upload flow.' });
    } catch (error) {
        res.status(500).json({ error: 'Processing failed', details: error.message });
    }
});

// Download Endpoint (Track downloads)
router.get('/notes/:id/download', async (req, res) => {
    try {
        const filePath = await fileService.incrementDownload(req.params.id);
        if (!filePath) return res.status(404).json({ error: 'File not found' });

        // Construct absolute path for res.download
        const absolutePath = path.join(__dirname, '../../uploads', filePath);
        res.download(absolutePath);
    } catch (error) {
        res.status(500).json({ error: 'Download failed' });
    }
});

// List Notes Endpoint
router.get('/notes', (req, res) => {
    const notes = fileService.getAllNotes();
    res.json(notes);
});

// Search Endpoint
router.get('/search', (req, res) => {
    const query = req.query.q;
    const results = fileService.searchNotes(query);
    res.json(results);
});

module.exports = router;
