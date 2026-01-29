const API_BASE = '/api';

// State
let allNotes = [];
let currentFilterPath = null;

// DOM Elements
const navBrowse = document.getElementById('nav-browse');
const navUpload = document.getElementById('nav-upload');
const viewBrowse = document.getElementById('view-browse');
const viewUpload = document.getElementById('view-upload');
const folderTree = document.getElementById('folder-tree');
const notesGrid = document.getElementById('notes-grid');
const searchInput = document.getElementById('search-input');
const resultCount = document.getElementById('result-count');
const pageTitle = document.getElementById('page-title');
const uploadForm = document.getElementById('upload-form');
const fileInput = document.getElementById('file-input');
const dropZone = document.getElementById('drop-zone');
const filePreview = document.getElementById('file-preview');
const uploadStatus = document.getElementById('upload-status');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadNotes();
    setupNavigation();
    setupUpload();
    setupSearch();
});

// Auth State
let currentUser = null;
const token = localStorage.getItem('token');

function checkAuth() {
    if (token) {
        currentUser = JSON.parse(localStorage.getItem('user'));
        updateHeaderAuth(true);
    } else {
        updateHeaderAuth(false);
    }
}

function updateHeaderAuth(isLoggedIn) {
    const navDiv = document.querySelector('.nav-links');
    // Keep Browse and Upload, add/replace Login/Profile

    // Remove old auth links if any
    const existingAuth = document.getElementById('nav-auth');
    if (existingAuth) existingAuth.remove();

    const authLink = document.createElement('a');
    authLink.id = 'nav-auth';

    if (isLoggedIn) {
        authLink.href = '/profile.html';
        authLink.innerHTML = `<i class="fa-solid fa-user"></i> ${currentUser ? currentUser.name : 'Profile'}`;
    } else {
        authLink.href = '/login.html';
        authLink.innerHTML = 'Login / Register';
    }
    navDiv.appendChild(authLink);
}

// Navigation
function setupNavigation() {
    navBrowse.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('browse');
    });

    navUpload.addEventListener('click', (e) => {
        e.preventDefault();
        if (!token) {
            window.location.href = '/login.html';
            return;
        }
        switchView('upload');
    });
}

function switchView(viewName) {
    if (viewName === 'browse') {
        viewBrowse.classList.remove('hidden');
        viewUpload.classList.add('hidden');
        navBrowse.classList.add('active');
        navUpload.classList.remove('active');
        loadNotes(); // Refresh
    } else {
        viewBrowse.classList.add('hidden');
        viewUpload.classList.remove('hidden');
        navBrowse.classList.remove('active');
        navUpload.classList.add('active');
    }
}

// Data Loading & Rendering
async function loadNotes() {
    try {
        const res = await fetch(`${API_BASE}/notes`);
        const data = await res.json();
        allNotes = data;
        renderFolderTree(data);
        renderNotes(data);
    } catch (err) {
        console.error('Failed to load notes', err);
    }
}

function renderNotes(notes) {
    notesGrid.innerHTML = '';
    resultCount.textContent = `${notes.length} items`;

    if (notes.length === 0) {
        notesGrid.innerHTML = '<div style="color:var(--text-muted); grid-column: 1/-1; text-align:center;">No notes found.</div>';
        return;
    }

    notes.forEach(note => {
        const card = document.createElement('div');
        card.className = 'note-card';

        // Quality Badge
        const qualityClass = note.quality_score >= 4 ? 'badge-quality' : '';
        const qualityScore = note.quality_score ? `${note.quality_score}/5` : 'N/A';

        card.innerHTML = `
            <div class="note-header">
                <div class="note-title">${note.title || note.original_filename}</div>
                <div class="note-meta">
                    <span class="badge ${qualityClass}">Quality: ${qualityScore}</span>
                    <span><i class="fa-solid fa-calendar-days"></i> ${new Date(note.uploaded_at).toLocaleDateString()}</span>
                    <span><i class="fa-solid fa-download"></i> ${note.downloads || 0}</span>
                </div>
            </div>
            <div class="note-abstract">${note.abstract || 'No abstract available.'}</div>
            <div style="margin-top: auto;">
                 <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 0.5rem; display: flex; justify-content: space-between;">
                    <span>${note.year} > ${note.subject}</span>
                    <span>by <a href="/profile.html?user=${note.uploader_id}" class="uploader-link">${note.uploader_name || 'Anonymous'}</a></span>
                 </div>
                 <a href="${API_BASE}/notes/${note.id}/download" target="_blank" class="btn btn-primary" style="width: 100%;">Download / View</a>
            </div>
        `;
        notesGrid.appendChild(card);
    });
}

// Folder Tree Logic
function renderFolderTree(notes) {
    // Build tree structure from paths
    const tree = {};

    notes.forEach(note => {
        // Path used: year/subject
        const year = note.year || 'Unsorted';
        const subject = note.subject || 'Misc';

        if (!tree[year]) tree[year] = new Set();
        tree[year].add(subject);
    });

    folderTree.innerHTML = '';

    // Sort years
    Object.keys(tree).sort().forEach(year => {
        const yearNode = document.createElement('div');
        yearNode.className = 'tree-node';

        const label = document.createElement('div');
        label.className = 'folder-label';
        label.innerHTML = `<i class="fa-regular fa-folder"></i> ${year}`;
        label.onclick = () => {
            content.classList.toggle('open');
            // Filter view by year
            filterByPath(year);
        };

        const content = document.createElement('div');
        content.className = 'folder-content';

        // Add Subjects
        const subjects = Array.from(tree[year]).sort();
        subjects.forEach(subject => {
            const subNode = document.createElement('div');
            subNode.className = 'tree-node';
            const subLabel = document.createElement('div');
            subLabel.className = 'folder-label';
            subLabel.innerHTML = `<i class="fa-regular fa-folder-open"></i> ${subject}`;
            subLabel.onclick = (e) => {
                e.stopPropagation();
                // Filter view by year + subject
                filterByPath(year, subject);
            };
            subNode.appendChild(subLabel);
            content.appendChild(subNode);
        });

        yearNode.appendChild(label);
        yearNode.appendChild(content);
        folderTree.appendChild(yearNode);
    });

    // "All Notes" node
    const allNode = document.createElement('div');
    allNode.className = 'tree-node';
    allNode.innerHTML = `<div class="folder-label" onclick="loadNotes()"><i class="fa-solid fa-list"></i> All Notes</div>`;
    folderTree.prepend(allNode);
}

function filterByPath(year, subject = null) {
    let filtered = allNotes.filter(n => n.year === year);
    if (subject) {
        filtered = filtered.filter(n => n.subject === subject);
        pageTitle.textContent = `${year} > ${subject}`;
    } else {
        pageTitle.textContent = `${year}`;
    }
    renderNotes(filtered);
}

// Search
function setupSearch() {
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
            const query = e.target.value.trim();
            if (!query) {
                loadNotes();
                pageTitle.textContent = 'Recent Uploads';
                return;
            }

            try {
                const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);
                const results = await res.json();
                renderNotes(results);
                pageTitle.textContent = `Search Results: "${query}"`;
            } catch (err) {
                console.error("Search failed", err);
            }
        }, 300);
    });
}

// Upload
function setupUpload() {
    dropZone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', handleFileSelect);

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            fileInput.files = e.dataTransfer.files;
            handleFileSelect();
        }
    });

    // Add CSS for uploader link dynamically if not present
    if (!document.getElementById('dynamic-styles')) {
        const style = document.createElement('style');
        style.id = 'dynamic-styles';
        style.textContent = `
            .uploader-link { color: inherit; text-decoration: none; border-bottom: 1px dotted currentColor; }
            .uploader-link:hover { color: var(--primary); }
        `;
        document.head.appendChild(style);
    }

    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!fileInput.files.length) return;

        const formData = new FormData();
        formData.append('note', fileInput.files[0]);

        // Step 1: Analyze
        uploadStatus.innerHTML = '<div style="color: blue;">Uploading and Analyzing... <i class="fa-solid fa-spinner fa-spin"></i></div>';

        try {
            const res = await fetch(`${API_BASE}/upload/analyze`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (!res.ok) throw new Error('Analysis failed');
            const data = await res.json();

            // Step 2: Show Suggestion UI
            showReviewModal(data);
            uploadStatus.innerHTML = '';

        } catch (err) {
            console.error(err);
            uploadStatus.innerHTML = '<div style="color: red;">Upload failed.</div>';
        }
    });

    function showReviewModal(data) {
        // Create a modal dynamically
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;
        `;

        const sm = data.suggested_metadata || {};

        modal.innerHTML = `
            <div style="background: white; padding: 2rem; border-radius: 1rem; width: 90%; max-width: 500px;">
                <h3>Review & Publish</h3>
                <p>Verify the AI-detected details below.</p>
                
                <div class="form-group" style="margin-bottom: 1rem;">
                    <label>Title</label>
                    <input type="text" id="final-title" value="${sm.topic || data.original_filename}" style="width: 100%; padding: 0.5rem; border: 1px solid #ccc; border-radius: 4px;">
                </div>
                 <div class="form-group" style="margin-bottom: 1rem;">
                    <label>Year (Folder)</label>
                    <input type="text" id="final-year" value="${sm.year || 'Unsorted'}" style="width: 100%; padding: 0.5rem; border: 1px solid #ccc; border-radius: 4px;">
                </div>
                 <div class="form-group" style="margin-bottom: 1rem;">
                    <label>Subject (Folder)</label>
                    <input type="text" id="final-subject" value="${sm.subject || 'General'}" style="width: 100%; padding: 0.5rem; border: 1px solid #ccc; border-radius: 4px;">
                </div>
                 <div class="form-group" style="margin-bottom: 1rem;">
                    <label>Abstract</label>
                    <textarea id="final-abstract" style="width: 100%; padding: 0.5rem; border: 1px solid #ccc; border-radius: 4px; min-height: 80px;">${sm.summary || ''}</textarea>
                </div>
                
                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button id="cancel-pub" class="btn" style="background: #ccc;">Cancel</button>
                    <button id="confirm-pub" class="btn btn-primary">Publish Note</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('cancel-pub').onclick = () => document.body.removeChild(modal);

        document.getElementById('confirm-pub').onclick = async () => {
            const btn = document.getElementById('confirm-pub');
            btn.textContent = 'Publishing...';
            btn.disabled = true;

            const finalMetadata = {
                title: document.getElementById('final-title').value,
                year: document.getElementById('final-year').value,
                subject: document.getElementById('final-subject').value,
                abstract: document.getElementById('final-abstract').value,
                original_filename: data.original_filename
            };

            try {
                const res = await fetch(`${API_BASE}/upload/publish`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        temp_id: data.temp_id,
                        metadata: finalMetadata
                    })
                });

                if (!res.ok) throw new Error('Publish failed');

                document.body.removeChild(modal);
                uploadStatus.innerHTML = '<div style="color: green;">Published Successfully!</div>';
                fileInput.value = ''; // Reset
                if (typeof loadNotes === 'function') loadNotes(); // Refresh list
            } catch (err) {
                btn.textContent = 'Retry';
                btn.disabled = false;
                alert('Failed to publish: ' + err.message);
            }
        };
    }

    function handleFileSelect() {
        const file = fileInput.files[0];
        if (file) {
            filePreview.textContent = `Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
        }
    }
}
