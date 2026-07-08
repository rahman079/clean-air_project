import React, { useState, useEffect } from 'react';
import api from '../../services/api';

export default function ComplaintForm() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [coords, setCoords] = useState(null);
  const [description, setDescription] = useState('');
  const [addressText, setAddressText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setCoords(null)
      );
    }
  }, []);

  function handleFile(e) {
    const f = e.target.files[0];
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!file) return setError('Please attach a photo of the issue.');
    if (!coords) return setError('Location is required. Enable GPS or enter coordinates manually.');

    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('latitude', coords.lat);
      formData.append('longitude', coords.lng);
      formData.append('description', description);
      formData.append('addressText', addressText);

      const { data } = await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong submitting the complaint.');
      if (err.response?.data?.analysis) setResult(err.response.data);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <h1 className="font-display text-2xl font-semibold text-ink">Report a civic issue</h1>
      <p className="text-ink/60 text-sm mt-1">Take a clear, on-site photo. Our AI does the classification.</p>

      {result && (
        <div className={`mt-6 rounded-xl2 border p-5 ${result.duplicate ? 'bg-risk-medium/10 border-risk-medium/30' : 'bg-teal/5 border-teal/20'}`}>
          <p className="font-medium text-ink">{result.message}</p>
          {result.analysis && (
            <div className="mt-2 text-sm text-ink/70">
              Category: <strong>{result.analysis.category}</strong> · Confidence: <strong>{result.analysis.confidence}%</strong> · Severity: <strong>{result.analysis.severity}</strong>
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-4 text-sm text-risk-critical bg-risk-critical/10 border border-risk-critical/20 rounded-lg px-3 py-2">{error}</p>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label className="text-sm text-ink/70">Photo</label>
          <input type="file" accept="image/*" capture="environment" onChange={handleFile}
            className="mt-1 block w-full text-sm" />
          {preview && <img src={preview} alt="preview" className="mt-3 rounded-xl2 max-h-64 object-cover border border-ink/10" />}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-ink/70">Latitude</label>
            <input type="number" step="any" value={coords?.lat ?? ''} onChange={(e) => setCoords({ ...coords, lat: e.target.value })}
              className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2" placeholder="Auto-detected via GPS" />
          </div>
          <div>
            <label className="text-sm text-ink/70">Longitude</label>
            <input type="number" step="any" value={coords?.lng ?? ''} onChange={(e) => setCoords({ ...coords, lng: e.target.value })}
              className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2" placeholder="Auto-detected via GPS" />
          </div>
        </div>

        <div>
          <label className="text-sm text-ink/70">Landmark / address (optional)</label>
          <input value={addressText} onChange={(e) => setAddressText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2" placeholder="e.g. Near Gandhi Chowk" />
        </div>

        <div>
          <label className="text-sm text-ink/70">Notes (optional)</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
            className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2" />
        </div>

        <button disabled={busy} type="submit"
          className="w-full bg-teal hover:bg-teal-dark text-white rounded-lg py-2.5 font-medium transition-colors disabled:opacity-60">
          {busy ? 'Analyzing photo…' : 'Submit complaint'}
        </button>
      </form>
    </div>
  );
}
