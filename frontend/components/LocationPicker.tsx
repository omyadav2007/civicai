'use client';

import { useRef, useState } from 'react';
import { Navigation, MapPin } from 'lucide-react';

export interface ReportLocation { latitude: number | null; longitude: number | null; address: string }
interface Props extends ReportLocation {
  onChange: (value: ReportLocation) => void;
  errors?: Record<string, string>;
}
export default function LocationPicker({ latitude, longitude, address, onChange, errors = {} }: Props) {
  const latest = useRef({ latitude, longitude, address });
  latest.current = { latitude, longitude, address };
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const valid = latitude !== null && longitude !== null && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

  function locate() {
    if (!navigator.geolocation) { setMessage('Location is unavailable. Continue with a street address or landmark.'); return; }
    setBusy(true);
    setMessage('');
    const original = latest.current;
    navigator.geolocation.getCurrentPosition(async position => {
      const lat = Number(position.coords.latitude.toFixed(6));
      const lon = Number(position.coords.longitude.toFixed(6));
      try {
        if (latest.current.latitude !== original.latitude || latest.current.longitude !== original.longitude) return;
        onChange({ ...latest.current, latitude: lat, longitude: lon });
        if (latest.current.address.trim()) { setMessage('Map pin added. Check that it matches the issue address.'); return; }
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18`, { signal: AbortSignal.timeout(8000) });
        const result = response.ok && await response.json();
        if (!result.display_name) throw new Error('Address unavailable');
        if (latest.current.latitude === lat && latest.current.longitude === lon && !latest.current.address) {
          onChange({ latitude: lat, longitude: lon, address: result.display_name.slice(0,255) });
        }
        setMessage('Check the address and map pin before submitting.');
      } catch { setMessage('Map pin added. Address lookup failed. Enter a street address or landmark.'); }
      finally { setBusy(false); }
    }, err => {
      setBusy(false);
      setMessage((err.code === 1 ? 'Location permission denied.' : 'Location unavailable.') + ' Enter a street address or landmark to continue.');
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  return <div className="location-fields">
    <label htmlFor="address">Street address or landmark</label>
    <input id="address" required maxLength={255} value={address} aria-invalid={!!errors.address} aria-describedby="address-hint address-error" placeholder="Near Gate 2, Ring Road, Sector 4" onChange={e => onChange({ latitude, longitude, address: e.target.value })} />
    <small id="address-hint">Include the street or a nearby landmark so someone can find the issue.</small>
    <span className="field-error" id="address-error">{errors.address}</span>
    <button type="button" className="civic-button civic-button-secondary" disabled={busy} onClick={locate}><Navigation size={16} />{busy ? 'Finding location…' : 'Use current location'}</button>
    <p role="status">{message}</p>
    <details className="coordinate-fields"><summary>Map coordinates (optional)</summary>
      <div>{(['latitude','longitude'] as const).map(key => <label key={key}>{key === 'latitude' ? 'Latitude' : 'Longitude'}
        <input id={key} name={key} type="number" step="any" min={key === 'latitude' ? -90 : -180} max={key === 'latitude' ? 90 : 180} value={(key === 'latitude' ? latitude : longitude) ?? ''} aria-invalid={!!errors[key]} aria-describedby={key + '-error'} onChange={e => onChange({ latitude, longitude, address, [key]: e.target.value ? Number(e.target.value) : null })} />
        <span className="field-error" id={key + '-error'}>{errors[key]}</span>
      </label>)}</div>
    </details>
    {valid ? <figure className="map-frame"><iframe title="Map showing the report location" loading="lazy" referrerPolicy="no-referrer" src={`https://www.openstreetmap.org/export/embed.html?bbox=${Math.max(-180,longitude-.005)},${Math.max(-90,latitude-.003)},${Math.min(180,longitude+.005)},${Math.min(90,latitude+.003)}&layer=mapnik&marker=${latitude},${longitude}`} /><figcaption><a href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`} target="_blank" rel="noreferrer">Open location in OpenStreetMap ↗</a> · © OpenStreetMap contributors</figcaption></figure>
      : <p className="map-placeholder"><MapPin size={16} />A map pin is optional. Use current location or add coordinates to see a preview.</p>}
  </div>;
}
