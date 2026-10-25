import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './LocationPicker.css';

// Fix Leaflet's default marker icon not loading correctly with bundlers like Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function LocationPicker({ onConfirm, onClose }) {
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resolvedAddress, setResolvedAddress] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Your browser does not support location detection. Click anywhere on the map instead.');
      setPosition({ lat: 20.5937, lng: 78.9629 });
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLoading(false);
      },
      () => {
        setError('Could not access your location. Click anywhere on the map to pick manually.');
        setPosition({ lat: 20.5937, lng: 78.9629 });
        setLoading(false);
      }
    );
  }, []);

  const handlePick = async (lat, lng) => {
    setPosition({ lat, lng });
    setResolvedAddress(null);

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      const data = await res.json();
      setResolvedAddress(data);
    } catch (err) {
      setError('Could not fetch address details for this location.');
    }
  };

  useEffect(() => {
    if (position && !loading) {
      handlePick(position.lat, position.lng);
    }
  }, [loading]);

  const handleConfirm = () => {
    if (!resolvedAddress) return;

    const addr = resolvedAddress.address || {};
    const street = [addr.house_number, addr.road, addr.suburb].filter(Boolean).join(', ');
    const city = addr.city || addr.town || addr.village || addr.county || '';
    const pincode = addr.postcode || '';

    onConfirm({ street, city, pincode });
  };

  return (
    <div className="location-picker-overlay">
      <div className="location-picker-modal">
        <div className="location-picker-header">
          <h3>Pick your delivery location</h3>
          <button className="location-close-btn" onClick={onClose}>×</button>
        </div>

        {error && <p className="location-error">{error}</p>}

        {loading ? (
          <p className="location-loading">Getting your location...</p>
        ) : (
          <>
            <div className="location-map-wrapper">
              <MapContainer center={[position.lat, position.lng]} zoom={16} style={{ height: '350px', width: '100%' }}>
                <TileLayer
                  attribution='&copy; OpenStreetMap contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[position.lat, position.lng]} />
                <ClickHandler onPick={handlePick} />
              </MapContainer>
            </div>
            <p className="location-hint">Tap anywhere on the map to move the pin to your exact spot.</p>

            {resolvedAddress && (
              <div className="location-preview">
                <strong>Detected address:</strong>
                <p>{resolvedAddress.display_name}</p>
              </div>
            )}

            <div className="location-picker-buttons">
              <button className="location-confirm-btn" onClick={handleConfirm} disabled={!resolvedAddress}>
                Use this location
              </button>
              <button className="location-cancel-btn" onClick={onClose}>Cancel</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default LocationPicker;