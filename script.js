
  /* ─── THEME COLORS ─── */
  const COLORS = [
    { bg:'#1a1a2e', border:'#2a2a4e', accent:'#a78bfa', text:'#ede9fe' },
    { bg:'#1a2e1a', border:'#2a4e2a', accent:'#4ade80', text:'#dcfce7' },
    { bg:'#2e1a1a', border:'#4e2a2a', accent:'#f87171', text:'#fee2e2' },
    { bg:'#1a2a2e', border:'#2a404e', accent:'#38bdf8', text:'#e0f2fe' },
    { bg:'#2e2a1a', border:'#4e401a', accent:'#fbbf24', text:'#fef9c3' },
    { bg:'#2a1a2e', border:'#40284e', accent:'#f472b6', text:'#fce7f3' },
  ];

  /* ─── STATE ─── */
  let notes = JSON.parse(localStorage.getItem('notesApp_v1') || '[]');
  let editId = null;
  let selColor = 0;

  function persist() {
    localStorage.setItem('notesApp_v1', JSON.stringify(notes));
  }

  /* ─── TOAST ─── */
  function showToast(msg, type='success') {
    const t = document.getElementById('toast');
    t.className = `toast ${type}`;
    document.getElementById('toastMsg').textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ─── COLOR DOTS ─── */
  function buildColorRow() {
    document.getElementById('colorRow').innerHTML = COLORS.map((c, i) =>
      `<div class="color-dot${i===selColor?' selected':''}"
        style="background:${c.accent}"
        onclick="pickColor(${i})" title="Color ${i+1}"></div>`
    ).join('');
  }
  function pickColor(i) { selColor = i; buildColorRow(); }

  /* ─── EDITOR ─── */
  function openEditor(id = null) {
    editId = id;
    const overlay = document.getElementById('overlay');
    if (id) {
      const n = notes.find(x => x.id === id);
      document.getElementById('editorHeading').textContent = 'Edit Note';
      document.getElementById('noteTitle').value = n.title;
      document.getElementById('noteBody').value = n.body;
      selColor = n.color || 0;
    } else {
      document.getElementById('editorHeading').textContent = 'New Note';
      document.getElementById('noteTitle').value = '';
      document.getElementById('noteBody').value = '';
      selColor = Math.floor(Math.random() * COLORS.length);
    }
    buildColorRow();
    overlay.classList.add('open');
    setTimeout(() => document.getElementById('noteTitle').focus(), 50);
  }

  function closeEditor() {
    document.getElementById('overlay').classList.remove('open');
    editId = null;
  }

  function handleOverlayClick(e) {
    if (e.target === document.getElementById('overlay')) closeEditor();
  }

  /* ─── SAVE ─── */
  function saveNote() {
    const title = document.getElementById('noteTitle').value.trim();
    const body  = document.getElementById('noteBody').value.trim();
    if (!title && !body) { showToast('Please add a title or content!', 'error'); return; }

    const now = new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });

    if (editId) {
      const idx = notes.findIndex(n => n.id === editId);
      if (idx > -1) {
        notes[idx] = { ...notes[idx], title: title || 'Untitled', body, color: selColor, updated: now };
      }
      showToast('Note updated ✓');
    } else {
      notes.unshift({
        id: Date.now() + '_' + Math.random().toString(36).slice(2),
        title: title || 'Untitled',
        body,
        color: selColor,
        created: now,
        updated: now
      });
      showToast('Note saved ✓');
    }

    persist();
    renderNotes();
    closeEditor();
  }

  /* ─── DELETE ─── */
  function deleteNote(id, e) {
    e.stopPropagation();
    if (!confirm('Delete this note? This cannot be undone.')) return;
    notes = notes.filter(n => n.id !== id);
    persist();
    renderNotes();
    showToast('Note deleted', 'error');
  }

  /* ─── RENDER ─── */
  function escHtml(s) {
    return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function renderNotes() {
    const q = (document.getElementById('searchInput').value || '').toLowerCase();
    const filtered = notes.filter(n =>
      n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
    );

    /* stats */
    const words = notes.reduce((a, n) => a + (n.body ? n.body.split(/\s+/).filter(Boolean).length : 0), 0);
    document.getElementById('statsRow').innerHTML = notes.length ? `
      <div class="stat-pill"><b>${notes.length}</b> notes</div>
      <div class="stat-pill"><b>${words.toLocaleString()}</b> words</div>
      <div class="stat-pill">Last saved: <b>${notes[0]?.updated || '—'}</b></div>
    ` : '';

    /* section */
    document.getElementById('sectionTitle').textContent = q ? `Results for "${q}"` : 'All Notes';
    document.getElementById('countBadge').textContent = `${filtered.length} note${filtered.length !== 1 ? 's' : ''}`;

    const list = document.getElementById('notesList');

    if (!filtered.length) {
      list.innerHTML = `<div class="empty-state">
        <span class="big-icon">${notes.length ? '🔍' : '📭'}</span>
        <h2>${notes.length ? 'No results found' : 'No notes yet'}</h2>
        <p>${notes.length ? 'Try a different search term.' : 'Click "+ New Note" to create your first note.'}</p>
        ${!notes.length ? `<button class="btn btn-primary" onclick="openEditor()">+ Create a note</button>` : ''}
      </div>`;
      return;
    }

    list.innerHTML = `<div class="notes-grid">${filtered.map(n => {
      const c = COLORS[n.color || 0];
      return `<div class="note-card"
          style="background:${c.bg}; border-color:${c.border}; --card-accent:${c.accent}; --card-text:${c.text};"
          onclick="openEditor('${n.id}')">
        <h3>${escHtml(n.title)}</h3>
        <p>${escHtml(n.body) || '<em style="opacity:.4">No content</em>'}</p>
        <div class="card-footer">
          <span class="card-date">${n.updated || n.created || ''}</span>
          <div class="card-actions">
            <button class="card-btn" onclick="openEditor('${n.id}');event.stopPropagation()" title="Edit">✏️</button>
            <button class="card-btn del" onclick="deleteNote('${n.id}',event)" title="Delete">🗑️</button>
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;
  }

  /* ─── KEYBOARD SHORTCUT ─── */
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openEditor(); }
    if (e.key === 'Escape') closeEditor();
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (document.getElementById('overlay').classList.contains('open')) saveNote();
    }
  });

  /* ─── INIT ─── */
  renderNotes();