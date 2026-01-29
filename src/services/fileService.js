const fs = require('fs');
const path = require('path');
// pdf-parse loaded dynamically
const aiService = require('./aiService');

const UPLOADS_BASE = path.join(__dirname, '../../uploads');
const METADATA_FILE = path.join(UPLOADS_BASE, 'metadata.json');

// Ensure metadata file exists
if (!fs.existsSync(METADATA_FILE)) {
    fs.writeFileSync(METADATA_FILE, JSON.stringify([]));
}

const analyzeUpload = async (file) => {
    try {
        const dataBuffer = fs.readFileSync(file.path);

        // 1. Extract Text
        let extractedText = '';
        try {
            const pdfModule = await import('pdf-parse');
            const PDFParse = pdfModule.PDFParse || pdfModule.default;

            const parser = new PDFParse({ data: dataBuffer });
            const pdfData = await parser.getText();
            extractedText = pdfData.text.substring(0, 2000); // Limit context for AI
        } catch (err) {
            console.error('PDF Parsing Failed:', err);
            // Non-critical, continue without text
        }

        // 2. Classify with AI
        const classification = await aiService.classifyNote(extractedText);

        // 3. Move to Temp Storage with stable ID
        const tempId = Date.now().toString(); // Simple ID
        const tempDir = path.join(UPLOADS_BASE, 'temp');
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

        const tempPath = path.join(tempDir, `${tempId}.pdf`);
        fs.renameSync(file.path, tempPath);

        return {
            temp_id: tempId,
            original_filename: file.originalname,
            suggested_metadata: classification
        };

    } catch (error) {
        console.error("Error analyzing file:", error);
        throw error;
    }
};

const publishUpload = async (tempId, userMetadata, user) => {
    const tempPath = path.join(UPLOADS_BASE, 'temp', `${tempId}.pdf`);

    if (!fs.existsSync(tempPath)) {
        throw new Error('Temp file not found or expired');
    }

    const { year, subject, title, abstract } = userMetadata;
    const safeYear = (year || 'Unsorted').replace(/[^a-z0-9]/gi, '_');
    const safeSubject = (subject || 'General').replace(/[^a-z0-9]/gi, '_');

    const targetDir = path.join(UPLOADS_BASE, safeYear, safeSubject);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    const newFilename = `${Date.now()}-${title.replace(/[^a-z0-9]/gi, '_')}.pdf`;
    const targetPath = path.join(targetDir, newFilename);

    // Move file
    fs.renameSync(tempPath, targetPath);

    // Save Metadata
    const metadata = {
        id: tempId, // Reuse temp ID or generate new UUID
        title: title,
        abstract: abstract,
        year: year,
        subject: subject,
        original_filename: userMetadata.original_filename,
        full_path: path.join(safeYear, safeSubject, newFilename).replace(/\\/g, '/'),
        uploader_id: user.id || 'anonymous',
        uploader_name: user.full_name || 'Anonymous',
        uploaded_at: new Date().toISOString(),
        quality_score: 3, // Default, logic removed from AI for now or passed through
        downloads: 0
    };

    const allNotes = getAllNotes();
    allNotes.push(metadata);
    fs.writeFileSync(METADATA_FILE, JSON.stringify(allNotes, null, 2));

    // Update User Aura (Upload +10)
    // Avoid circular dep by doing it here or emitting event? 
    // We already have incrementDownload handling it? No, that was for downloading.
    // Ideally update user here.
    // const userService = require('./userService'); 
    // await userService.addAura(user.id, 10); // TODO: implement addAura and allow require

    return metadata;
};

// Deprecated or Wrapper
const processUpload = async (file, user) => {
    // Legacy support if needed, or remove
    const analysis = await analyzeUpload(file);
    return publishUpload(analysis.temp_id, {
        ...analysis.suggested_metadata,
        title: file.originalname,
        original_filename: file.originalname
    }, user);
};

const getAllNotes = () => {
    if (!fs.existsSync(METADATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(METADATA_FILE));
};

const incrementDownload = async (noteId) => {
    const notes = getAllNotes();
    const noteIndex = notes.findIndex(n => n.id === noteId);

    if (noteIndex === -1) return null;

    notes[noteIndex].downloads = (notes[noteIndex].downloads || 0) + 1;

    // Update Aura Points for uploader
    const uploaderId = notes[noteIndex].uploader_id;
    if (uploaderId && uploaderId !== 'anonymous') {
        // We need to circular dependency check or move user update logic
        // For now, let's just update the note metadata
        // Ideally, we emit an event or call userService
    }

    fs.writeFileSync(METADATA_FILE, JSON.stringify(notes, null, 2));
    return notes[noteIndex].full_path;
};

const searchNotes = (query) => {
    const notes = getAllNotes();
    if (!query) return notes.sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at)); // Recent first by default

    const lowerQuery = query.toLowerCase();

    return notes.map(note => {
        let score = 0;
        const title = (note.title || '').toLowerCase();
        const subject = (note.subject || '').toLowerCase();
        const abstract = (note.abstract || '').toLowerCase();
        const keywords = (note.keywords || []).map(k => k.toLowerCase());

        // 1. Keyword Match
        if (title.includes(lowerQuery)) score += 50;
        if (subject.includes(lowerQuery)) score += 40;
        if (keywords.some(k => k.includes(lowerQuery))) score += 30;
        if (abstract.includes(lowerQuery)) score += 10;

        // Exact match bonus
        if (title === lowerQuery) score += 30;

        // 2. Quality Score (Weighted)
        score += (note.quality_score || 0) * 10;

        // 3. Popularity (Logarithmic scale to prevent old popular notes from dominating too much)
        score += Math.log((note.downloads || 0) + 1) * 5;

        // 4. Recency (Decay)
        const daysOld = (new Date() - new Date(note.uploaded_at)) / (1000 * 60 * 60 * 24);
        score -= Math.min(daysOld, 30) * 0.5; // Penalty for age, capped

        return { ...note, relevancy_score: score };
    })
        .filter(note => note.relevancy_score > 0)
        .sort((a, b) => b.relevancy_score - a.relevancy_score);
};

module.exports = {
    processUpload,
    analyzeUpload,
    publishUpload,
    getAllNotes,
    searchNotes,
    incrementDownload
};
