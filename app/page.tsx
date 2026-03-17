'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

// ---- Types ----
interface GeoResult { displayName: string; lat: number; lon: number; type: string; }
interface CurrentWeather { temperature: number; feelsLike: number; humidity: number; windSpeed: number; pressure: number; uvIndex: number; icon: string; label: string; time: string; }
interface ForecastDay { date: string; icon: string; label: string; tempMax: number; tempMin: number; precipitation: number; windSpeed: number; sunrise: string; sunset: string; }
interface WeatherData { current: CurrentWeather; forecast: ForecastDay[]; timezone: string; }
interface WikiData { title: string | null; summary: string | null; url: string | null; }
interface VideoItem { videoId: string; title: string; channelTitle: string; thumbnail: string; url: string; embedUrl: string; }
interface HistoryRecord { id: number; location: string; latitude: number; longitude: number; startDate: string; endDate: string; temperature: number | null; feelsLike: number | null; humidity: number | null; windSpeed: number | null; condition: string | null; notes: string | null; createdAt: string; }

// ---- Helpers ----
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
function today() { return new Date().toISOString().split('T')[0]; }

export default function HomePage() {
  const [tab, setTab] = useState<'weather' | 'history'>('weather');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeoResult[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<GeoResult | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [wikiData, setWikiData] = useState<WikiData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [savingLoading, setSavingLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState(today());
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editNotes, setEditNotes] = useState<Record<number, string>>({});
  const [geoLocating, setGeoLocating] = useState(false);
  const [youtubeVideos, setYoutubeVideos] = useState<VideoItem[]>([]);

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // ---- Geocode search (debounced) ----
  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    setSelectedLocation(null);
    setWeatherData(null);
    setError(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (val.trim().length < 2) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      setGeoLoading(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(val)}`);
        const data = await res.json();
        if (res.ok) setSuggestions(data.results ?? []);
        else setSuggestions([]);
      } catch { setSuggestions([]); }
      setGeoLoading(false);
    }, 500);
  };

  // ---- Select a suggestion ----
  const handleSelectSuggestion = async (loc: GeoResult) => {
    setSelectedLocation(loc);
    setQuery(loc.displayName.split(',')[0]);
    setSuggestions([]);
    setYoutubeVideos([]);
    await fetchWeather(loc);
    fetchWiki(loc.lat, loc.lon);
    fetchYouTube(loc.displayName.split(',')[0]);
  };

  // ---- Fetch weather ----
  const fetchWeather = async (loc: GeoResult) => {
    setLoading(true);
    setError(null);
    setWeatherData(null);
    try {
      const res = await fetch(`/api/weather?lat=${loc.lat}&lon=${loc.lon}`);
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Failed to load weather.'); }
      else setWeatherData(data);
    } catch { setError('Network error. Please check your connection.'); }
    setLoading(false);
  };

  // ---- Fetch Wikipedia (geosearch by coordinates) ----
  const fetchWiki = async (lat: number, lon: number) => {
    setWikiData(null);
    try {
      const res = await fetch(`/api/wikipedia?lat=${lat}&lon=${lon}`);
      const data = await res.json();
      setWikiData(data);
    } catch { /* silent */ }
  };

  // ---- Fetch YouTube travel videos ----
  const fetchYouTube = async (locationName: string) => {
    setYoutubeVideos([]);
    try {
      const res = await fetch(`/api/youtube?location=${encodeURIComponent(locationName)}`);
      const data = await res.json();
      if (res.ok && data.videos) setYoutubeVideos(data.videos);
    } catch { /* silent */ }
  };

  // ---- Geolocation ----
  const handleGeolocate = () => {
    if (!navigator.geolocation) { setError('Geolocation not supported by your browser.'); return; }
    setGeoLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, {
            headers: { 'User-Agent': 'WeatherApp/1.0' },
          });
          const data = await res.json();
          const cityName = data.address?.city ?? data.address?.town ?? data.address?.village ?? 'My Location';
          const loc: GeoResult = {
            displayName: data.display_name ?? `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
            lat, lon, type: 'current',
          };
          setSelectedLocation(loc);
          setYoutubeVideos([]);
          setQuery(cityName);
          fetchWeather(loc);
          fetchWiki(lat, lon);
          fetchYouTube(cityName);
        } catch { setError('Could not reverse geocode your location.'); }
        setGeoLocating(false);
      },
      (err) => {
        setError(`Location access denied: ${err.message}`);
        setGeoLocating(false);
      }
    );
  };

  // ---- Save to DB ----
  const handleSave = async () => {
    if (!selectedLocation || !weatherData) return;
    setSavingLoading(true);
    setSaveMsg(null);
    const body = {
      location: selectedLocation.displayName.split(',').slice(0, 2).join(','),
      latitude: selectedLocation.lat,
      longitude: selectedLocation.lon,
      startDate,
      endDate,
      temperature: weatherData.current.temperature,
      feelsLike: weatherData.current.feelsLike,
      humidity: weatherData.current.humidity,
      windSpeed: weatherData.current.windSpeed,
      condition: `${weatherData.current.icon} ${weatherData.current.label}`,
    };
    try {
      const res = await fetch('/api/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (res.ok) { setSaveMsg('✅ Saved to history!'); }
      else { setSaveMsg(`❌ ${data.error}`); }
    } catch { setSaveMsg('❌ Network error while saving.'); }
    setSavingLoading(false);
    setTimeout(() => setSaveMsg(null), 4000);
  };

  // ---- Load History ----
  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      if (res.ok) {
        setHistory(data.records);
        const notes: Record<number, string> = {};
        data.records.forEach((r: HistoryRecord) => { notes[r.id] = r.notes ?? ''; });
        setEditNotes(notes);
      }
    } catch { /* silent */ }
    setHistoryLoading(false);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (tab === 'history') { loadHistory(); } }, [tab]);

  // ---- Update notes ----
  const handleUpdateNotes = async (id: number) => {
    try {
      const res = await fetch(`/api/history/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: editNotes[id] }),
      });
      if (res.ok) loadHistory();
    } catch { /* silent */ }
  };

  // ---- Delete record ----
  const handleDelete = async (id: number) => {
    if (!confirm('Delete this record?')) return;
    try {
      await fetch(`/api/history/${id}`, { method: 'DELETE' });
      loadHistory();
    } catch { /* silent */ }
  };

  // ---- Export ----
  const handleExport = (format: string) => {
    window.open(`/api/export?format=${format}`, '_blank');
  };

  // ---- Render ----
  return (
    <div className="app-wrapper">
      {/* Header */}
      <header className="app-header">
        <div className="logo">🌐 WeatherSphere</div>
        <div className="tagline">Real-time weather, 5-day forecasts, and history — built for the PM Accelerator Assessment</div>
        <button className="pm-badge" onClick={() => setShowModal(true)}>ℹ️ About PM Accelerator</button>
      </header>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab-btn ${tab === 'weather' ? 'active' : ''}`} onClick={() => setTab('weather')}>🌤 Weather</button>
        <button className={`tab-btn ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>📋 History &amp; DB</button>
      </div>

      {/* ===== WEATHER TAB ===== */}
      {tab === 'weather' && (
        <>
          {/* Search */}
          <div className="card search-section">
            <div className="search-row">
              <div className="search-input-wrap">
                <input
                  className="search-input"
                  type="text"
                  id="location-search"
                  placeholder="Search city, zip code, landmark, GPS coordinates…"
                  value={query}
                  onChange={handleQueryChange}
                  autoComplete="off"
                />
                {geoLoading && <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)' }}><span className="spinner" /></div>}
                {suggestions.length > 0 && (
                  <div className="suggestions">
                    {suggestions.map((s, i) => (
                      <div key={i} className="suggestion-item" onClick={() => handleSelectSuggestion(s)}>
                        📍 {s.displayName}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button className="btn btn-secondary" onClick={handleGeolocate} disabled={geoLocating} id="geolocate-btn">
                {geoLocating ? <span className="spinner" /> : '📡 My Location'}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && <div className="alert alert-error">⚠️ {error}</div>}

          {/* Loading */}
          {loading && (
            <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
              <span className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
              <p style={{ marginTop: 16, color: 'var(--text-secondary)' }}>Fetching weather data…</p>
            </div>
          )}

          {/* Weather Results */}
          {weatherData && selectedLocation && (
            <>
              <div className="card" style={{ marginBottom: 20 }}>
                {/* Current Weather */}
                <div className="weather-hero">
                  <div className="weather-main">
                    <div className="weather-icon-big">{weatherData.current.icon}</div>
                    <div className="weather-temp">{weatherData.current.temperature}°C</div>
                    <div className="weather-label">{weatherData.current.label}</div>
                    <div className="weather-location">📍 {selectedLocation.displayName.split(',').slice(0, 3).join(', ')}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {weatherData.timezone} · Updated {new Date(weatherData.current.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div className="weather-stats">
                    <div className="stat-box">
                      <span className="stat-label">Feels Like</span>
                      <span className="stat-value">{weatherData.current.feelsLike}°C</span>
                    </div>
                    <div className="stat-box">
                      <span className="stat-label">Humidity</span>
                      <span className="stat-value">{weatherData.current.humidity}%</span>
                    </div>
                    <div className="stat-box">
                      <span className="stat-label">Wind Speed</span>
                      <span className="stat-value">{weatherData.current.windSpeed} km/h</span>
                    </div>
                    <div className="stat-box">
                      <span className="stat-label">UV Index</span>
                      <span className="stat-value">{weatherData.current.uvIndex ?? 'N/A'}</span>
                    </div>
                    <div className="stat-box">
                      <span className="stat-label">Pressure</span>
                      <span className="stat-value">{weatherData.current.pressure ? `${Math.round(weatherData.current.pressure)} hPa` : 'N/A'}</span>
                    </div>
                    <div className="stat-box" style={{ gridColumn: 'span 1' }}>
                      <span className="stat-label">Sunrise/Sunset</span>
                      <span className="stat-value" style={{ fontSize: '0.85rem' }}>
                        {weatherData.forecast[0]?.sunrise?.split('T')[1]?.slice(0, 5)} / {weatherData.forecast[0]?.sunset?.split('T')[1]?.slice(0, 5)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 7-day Forecast */}
                <div className="forecast-title">7-Day Forecast</div>
                <div className="forecast-grid">
                  {weatherData.forecast.slice(0, 7).map((day, i) => (
                    <div key={day.date} className={`forecast-card ${i === 0 ? 'today' : ''}`}>
                      <div className="forecast-date">{i === 0 ? 'Today' : formatDate(day.date)}</div>
                      <div className="forecast-icon">{day.icon}</div>
                      <div className="forecast-label">{day.label}</div>
                      <div className="forecast-temp-max">{day.tempMax}°</div>
                      <div className="forecast-temp-min">{day.tempMin}°</div>
                      {day.precipitation > 0 && <div className="forecast-rain">💧 {day.precipitation}mm</div>}
                    </div>
                  ))}
                </div>

                {/* Wikipedia Section */}
                {wikiData?.summary && (
                  <div className="wiki-section">
                    <div className="wiki-title">📖 About This Location</div>
                    <div className="wiki-heading">{wikiData.title}</div>
                    <div className="wiki-text">{wikiData.summary}</div>
                    {wikiData.url && <a href={wikiData.url} target="_blank" rel="noopener noreferrer" className="wiki-link">Read more on Wikipedia →</a>}
                  </div>
                )}

                {/* Google Maps Embed */}
                {selectedLocation && (
                  <div className="media-section">
                    <div>
                      <div className="forecast-title" style={{ marginBottom: 10 }}>🗺️ Location Map</div>
                      <div className="map-container">
                        <iframe
                          title="Google Maps"
                          src={`https://www.google.com/maps/embed/v1/view?key=${process.env.NEXT_PUBLIC_GOOGLE_API_KEY}&center=${selectedLocation.lat},${selectedLocation.lon}&zoom=11&maptype=roadmap`}
                          allowFullScreen
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>
                    </div>

                    {/* YouTube Videos */}
                    {youtubeVideos.length > 0 && (
                      <div>
                        <div className="forecast-title" style={{ marginBottom: 10 }}>🎬 Explore {selectedLocation.displayName.split(',')[0]} on YouTube</div>
                        <div className="videos-grid">
                          {youtubeVideos.map(video => (
                            <a key={video.videoId} href={video.url} target="_blank" rel="noopener noreferrer" className="video-card" style={{ textDecoration: 'none' }}>
                              <div className="video-thumbnail">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={video.thumbnail} alt={video.title} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0 }} />
                                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.2)', transition: 'background 0.2s' }}>
                                  <div style={{ width: 48, height: 48, background: 'rgba(255,0,0,0.85)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem' }}>▶</div>
                                </div>
                              </div>
                              <div className="video-info">
                                <div className="video-title">{video.title}</div>
                                <div className="video-channel">📺 {video.channelTitle}</div>
                              </div>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Save Panel */}
                <div className="save-panel">
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>💾 Save to History:</span>
                  <input type="date" className="date-input" value={startDate} onChange={e => setStartDate(e.target.value)} />
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>to</span>
                  <input type="date" className="date-input" value={endDate} onChange={e => setEndDate(e.target.value)} />
                  <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={savingLoading} id="save-btn">
                    {savingLoading ? <span className="spinner" /> : '+ Save Record'}
                  </button>
                  {saveMsg && <span style={{ fontSize: '0.85rem', color: saveMsg.startsWith('✅') ? 'var(--success)' : 'var(--danger)' }}>{saveMsg}</span>}
                </div>
              </div>
            </>
          )}

          {/* No results yet */}
          {!loading && !weatherData && !error && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '3rem', marginBottom: 16 }}>🌍</div>
              <div>Search for a location or use My Location to get started</div>
            </div>
          )}
        </>
      )}

      {/* ===== HISTORY TAB ===== */}
      {tab === 'history' && (
        <div className="card">
          <div className="history-header">
            <h2 className="history-title">📋 Weather History</h2>
            <div className="export-group">
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', alignSelf: 'center' }}>Export as:</span>
              {['json', 'csv', 'xml', 'md'].map(f => (
                <button key={f} className="export-btn" onClick={() => handleExport(f)}>{f.toUpperCase()}</button>
              ))}
            </div>
          </div>

          {historyLoading && (
            <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner" style={{ width: 28, height: 28 }} /></div>
          )}

          {!historyLoading && history.length === 0 && (
            <div className="history-empty">
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📭</div>
              <div>No records yet. Search for a location and save it!</div>
            </div>
          )}

          {!historyLoading && history.length > 0 && (
            <div className="history-list">
              {history.map(record => (
                <div key={record.id} className="history-item">
                  <div className="history-item-info">
                    <div className="history-location">
                      {record.condition?.split(' ')[0]} {record.location.split(',')[0]}
                    </div>
                    <div className="history-meta">
                      📅 {record.startDate} → {record.endDate} · 🕒 Saved {new Date(record.createdAt).toLocaleDateString()}
                    </div>
                    <div className="history-weather">
                      🌡️ {record.temperature ?? '—'}°C &nbsp;|&nbsp;
                      💧 {record.humidity ?? '—'}% &nbsp;|&nbsp;
                      💨 {record.windSpeed ?? '—'} km/h &nbsp;|&nbsp;
                      {record.condition ?? '—'}
                    </div>
                    <textarea
                      className="history-notes-input"
                      placeholder="Add notes…"
                      rows={2}
                      value={editNotes[record.id] ?? ''}
                      onChange={e => setEditNotes(prev => ({ ...prev, [record.id]: e.target.value }))}
                    />
                  </div>
                  <div className="history-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => handleUpdateNotes(record.id)}>💾 Save Notes</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(record.id)}>🗑 Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <footer className="app-footer">
        <p>Built by <strong>Hizkyas</strong> · PM Accelerator Technical Assessment · {new Date().getFullYear()}</p>
      </footer>

      {/* PM Accelerator Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            <h2>🚀 About PM Accelerator</h2>
            <p>
              <strong>Product Manager Accelerator</strong> is a leading community and accelerator program
              dedicated to helping aspiring and experienced product managers break into top tech companies,
              accelerate their careers, and land their dream PM roles.
            </p>
            <p>
              Through mentorship, hands-on projects, interview prep, and a thriving global community,
              PM Accelerator equips its members with the skills, network, and confidence needed to succeed
              in product management across industries.
            </p>
            <p>
              🔗 <a href="https://www.linkedin.com/school/pmaccelerator/" target="_blank" rel="noopener noreferrer">
                Product Manager Accelerator on LinkedIn
              </a>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
