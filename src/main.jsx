import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API_URL = 'https://anagnost.onrender.com';

function timestamp() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function App() {
  const [openRouterKey, setOpenRouterKey] = useState('');
  const [cleanupEnabled, setCleanupEnabled] = useState(true);
  const [cleanupModel, setCleanupModel] = useState('openrouter/free');
  const [ebookTitle, setEbookTitle] = useState('');
  const [ebookAuthor, setEbookAuthor] = useState('');
  const [includeRawAppendix, setIncludeRawAppendix] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState({ status: 'unknown', message: 'Checking backend availability...' });
  const [logs, setLogs] = useState([
    { id: crypto.randomUUID(), level: 'info', text: 'Anagnost is ready. Upload a paper to generate an EPUB.', time: timestamp() },
  ]);

  const canConvert = useMemo(() => Boolean(pdfFile) && (!cleanupEnabled || Boolean(openRouterKey)), [pdfFile, cleanupEnabled, openRouterKey]);

  function addLog(level, text) {
    setLogs((current) => [{ id: crypto.randomUUID(), level, text, time: timestamp() }, ...current]);
  }

  async function wakeBackend(silent = false) {
    const healthUrl = `${API_URL}/health`;
    setHealth({ status: 'checking', message: 'Waking backend...' });
    if (!silent) addLog('info', `Checking backend health at ${healthUrl}`);

    try {
      const response = await fetch(healthUrl, { method: 'GET' });
      if (!response.ok) throw new Error(`Health check failed with ${response.status}`);
      const payload = await response.json();
      setHealth({ status: 'ok', message: `Backend online: ${payload.version}` });
      if (!silent) addLog('success', `Backend is awake and reporting version ${payload.version}.`);
      return true;
    } catch (error) {
      setHealth({ status: 'error', message: 'Backend unavailable right now' });
      if (!silent) addLog('error', `Backend wake-up failed: ${error.message}`);
      return false;
    }
  }

  useEffect(() => {
    wakeBackend(true);
  }, []);

  async function handleConvert(event) {
    event.preventDefault();
    if (!canConvert || !pdfFile) {
      addLog('error', 'Choose a PDF and complete the required fields before converting.');
      return;
    }

    setBusy(true);
    addLog('info', `Preparing conversion for ${pdfFile.name}.`);

    const formData = new FormData();
    formData.append('pdf', pdfFile);
    formData.append('cleanup_enabled', String(cleanupEnabled));
    formData.append('cleanup_model', cleanupModel);
    formData.append('include_raw_appendix', String(includeRawAppendix));
    if (ebookTitle.trim()) formData.append('ebook_title', ebookTitle.trim());
    if (ebookAuthor.trim()) formData.append('ebook_author', ebookAuthor.trim());

    const headers = {};
    if (cleanupEnabled && openRouterKey.trim()) {
      headers['X-OpenRouter-Key'] = openRouterKey.trim();
    }

    try {
      await wakeBackend();
      addLog('info', 'Sending your PDF to the live conversion API. Render free may take a little longer on the first request.');

      const response = await fetch(`${API_URL}/api/v1/convert`, {
        method: 'POST',
        body: formData,
        headers,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Conversion failed with ${response.status}`);
      }

      const blob = await response.blob();
      const disposition = response.headers.get('Content-Disposition') || '';
      const suggestedName = disposition.match(/filename="([^"]+)"/)?.[1] || `${pdfFile.name.replace(/\.pdf$/i, '') || 'paper'}.epub`;
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      anchor.download = suggestedName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(downloadUrl);

      addLog('success', `Download ready: ${suggestedName}. Equations: ${response.headers.get('X-Detected-Equations') || 'unknown'}, figures: ${response.headers.get('X-Detected-Figures') || 'unknown'}.`);
    } catch (error) {
      addLog('error', `Conversion failed: ${error.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="site-shell">
      <div className="backdrop-orb orb-left" />
      <div className="backdrop-orb orb-right" />

      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Anagnost</p>
          <h1>Readable academic papers, ready for your e-reader.</h1>
          <p className="lede">
            Upload a paper, optionally clean noisy headings and equations with OpenRouter, and download a polished EPUB from the live Anagnost service.
          </p>
          <div className="hero-meta">
            <span className={`status-chip status-${health.status}`}>{health.message}</span>
            <span className="status-chip status-fixed">API fixed to anagnost.onrender.com</span>
          </div>
        </div>

        <aside className="hero-card">
          <h2>How It Works</h2>
          <ol>
            <li>Upload a PDF of an academic paper.</li>
            <li>Optionally supply your OpenRouter key for semantic cleanup.</li>
            <li>Download an EPUB with figures and rendered equations.</li>
          </ol>
          <button type="button" className="ghost-button" onClick={() => wakeBackend(false)} disabled={busy}>
            Wake Backend
          </button>
        </aside>
      </header>

      <main className="content-grid">
        <section className="panel upload-panel">
          <div className="panel-head">
            <div>
              <p className="section-kicker">Convert</p>
              <h2>Create an EPUB</h2>
            </div>
          </div>

          <form className="form-grid" onSubmit={handleConvert}>
            <label className="file-drop">
              <span className="label-title">Academic PDF</span>
              <input type="file" accept="application/pdf" onChange={(event) => setPdfFile(event.target.files?.[0] ?? null)} />
              <strong>{pdfFile ? pdfFile.name : 'Choose a PDF file'}</strong>
              <small>PDF parsing and EPUB generation happen on the hosted backend.</small>
            </label>

            <div className="two-up">
              <label>
                <span className="label-title">Ebook title</span>
                <input value={ebookTitle} onChange={(event) => setEbookTitle(event.target.value)} placeholder="Optional title override" />
              </label>
              <label>
                <span className="label-title">Ebook author</span>
                <input value={ebookAuthor} onChange={(event) => setEbookAuthor(event.target.value)} placeholder="Optional author override" />
              </label>
            </div>

            <div className="toggle-card">
              <label className="toggle-row">
                <input type="checkbox" checked={cleanupEnabled} onChange={(event) => setCleanupEnabled(event.target.checked)} />
                <span>
                  <strong>Use OpenRouter cleanup</strong>
                  <small>Best for removing `Keywords`, `CCS Concepts`, arXiv metadata, and improving equation text.</small>
                </span>
              </label>
            </div>

            <div className="two-up">
              <label>
                <span className="label-title">OpenRouter key</span>
                <input
                  type="password"
                  value={openRouterKey}
                  onChange={(event) => setOpenRouterKey(event.target.value)}
                  placeholder={cleanupEnabled ? 'Required when cleanup is enabled' : 'Not needed if cleanup is off'}
                />
              </label>
              <label>
                <span className="label-title">Cleanup model</span>
                <input value={cleanupModel} onChange={(event) => setCleanupModel(event.target.value)} placeholder="openrouter/free" />
              </label>
            </div>

            <label className="toggle-row compact-toggle">
              <input type="checkbox" checked={includeRawAppendix} onChange={(event) => setIncludeRawAppendix(event.target.checked)} />
              <span>Include raw extraction appendix in the EPUB</span>
            </label>

            <div className="action-row">
              <button type="submit" className="primary-button" disabled={!canConvert || busy}>
                {busy ? 'Generating EPUB...' : 'Convert and Download'}
              </button>
              <p className="support-copy">Live backend: <code>{API_URL}</code></p>
            </div>
          </form>
        </section>

        <section className="panel info-panel">
          <p className="section-kicker">Production Notes</p>
          <h2>Hosted for a live workflow</h2>
          <ul className="notes-list">
            <li>The frontend is designed for GitHub Pages as a static site.</li>
            <li>The backend URL is fixed to the live Render deployment.</li>
            <li>The activity log below explains cold starts, retries, and failures clearly.</li>
            <li>If Render free has gone idle, the wake-up step usually resolves it before conversion starts.</li>
          </ul>
        </section>

        <section className="panel log-panel">
          <div className="panel-head">
            <div>
              <p className="section-kicker">Observability</p>
              <h2>Activity log</h2>
            </div>
          </div>
          <div className="log-stream">
            {logs.map((entry) => (
              <article key={entry.id} className={`log-entry log-${entry.level}`}>
                <div className="log-meta">
                  <span>{entry.time}</span>
                  <span>{entry.level}</span>
                </div>
                <p>{entry.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
