import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import LocationPicker from '../components/LocationPicker';
import './Profile.css';

function Profile() {
  const [user, setUser] = useState(null);
  const [checkedLogin, setCheckedLogin] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [message, setMessage] = useState('');
  const [addressMessage, setAddressMessage] = useState('');
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const navigate = useNavigate();

  const loadFromUser = (u) => {
    setName(u.name);
    setEmail(u.email);
    setPhone(u.phone);
    setRecipientName(u.address?.recipientName || u.name);
    setAddrPhone(u.address?.phone || u.phone);
    setStreet(u.address?.street || '');
    setCity(u.address?.city || '');
    setPincode(u.address?.pincode || '');
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setCheckedLogin(true);
      return;
    }

    axios.get(`${API_URL}/api/auth/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        setUser(res.data);
        loadFromUser(res.data);
        setCheckedLogin(true);
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
        setCheckedLogin(true);
      });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMessage('');
    const token = localStorage.getItem('token');

    try {
      const res = await axios.put(
        `${API_URL}/api/auth/profile`,
        { name, email, phone, address: user.address },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUser(res.data);
      localStorage.setItem('user', JSON.stringify(res.data));
      setMessage('Profile updated successfully!');
      setEditingProfile(false);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setAddressMessage('');
    const token = localStorage.getItem('token');

    try {
      const res = await axios.put(
        `${API_URL}/api/auth/profile`,
        {
          name: user.name,
          email: user.email,
          phone: user.phone,
          address: { recipientName, phone: addrPhone, street, city, pincode },
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUser(res.data);
      localStorage.setItem('user', JSON.stringify(res.data));
      setAddressMessage('Address saved successfully!');
      setEditingAddress(false);
    } catch (err) {
      setAddressMessage(err.response?.data?.message || 'Failed to save address');
    }
  };

  const handleLocationConfirm = ({ street: newStreet, city: newCity, pincode: newPincode }) => {
    setStreet(newStreet);
    setCity(newCity);
    setPincode(newPincode);
    setShowLocationPicker(false);
  };

  if (!checkedLogin) return <p style={{ textAlign: 'center', padding: '2rem' }}>Loading profile...</p>;

  if (!user) {
    return (
      <div className="profile-container">
        <p>You're not logged in.</p>
        <button className="login-redirect-btn" onClick={() => navigate('/login')}>Go to Login</button>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <h1>My Profile</h1>

      <div className="profile-summary-card">
        {!editingProfile ? (
          <>
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Phone:</strong> {user.phone}</p>
            <button className="edit-address-btn" onClick={() => setEditingProfile(true)}>Edit Details</button>
          </>
        ) : (
          <form className="address-form" onSubmit={handleSaveProfile}>
            {message && <p className="profile-message">{message}</p>}
            <label>Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label>Phone</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            <div className="address-form-buttons">
              <button type="submit">Save</button>
              <button type="button" className="cancel-btn" onClick={() => { setEditingProfile(false); loadFromUser(user); }}>Cancel</button>
            </div>
          </form>
        )}
      </div>

      <div className="address-card">
        <div className="address-card-header">
          <div>
            <h2>Delivery address</h2>
            <p className="address-subtext">Used for checkout and delivery estimates.</p>
          </div>
          {!editingAddress && (
            <button className="edit-address-btn" onClick={() => setEditingAddress(true)}>Edit</button>
          )}
        </div>

        {!editingAddress ? (
          user.address?.street ? (
            <div className="address-display">
              <p><strong>{user.address.recipientName}</strong></p>
              <p>{user.address.phone}</p>
              <p>{user.address.street}</p>
              <p>{user.address.city} - {user.address.pincode}</p>
            </div>
          ) : (
            <p className="address-empty">No address saved yet.</p>
          )
        ) : (
          <form className="address-form" onSubmit={handleSaveAddress}>
            {addressMessage && <p className="profile-message">{addressMessage}</p>}

            <button type="button" className="use-location-btn" onClick={() => setShowLocationPicker(true)}>
              📍 Use current location
            </button>

            <label>Recipient name</label>
            <input type="text" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} required />

            <label>Phone</label>
            <input type="tel" value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} required />

            <label>Street address</label>
            <textarea value={street} onChange={(e) => setStreet(e.target.value)} rows={2} required />

            <div className="address-form-row">
              <div>
                <label>City</label>
                <input type="text" value={city} onChange={(e) => setCity(e.target.value)} required />
              </div>
              <div>
                <label>Pincode</label>
                <input type="text" value={pincode} onChange={(e) => setPincode(e.target.value)} required />
              </div>
            </div>

            <div className="address-form-buttons">
              <button type="submit">Save address</button>
              <button type="button" className="cancel-btn" onClick={() => { setEditingAddress(false); loadFromUser(user); }}>Cancel</button>
            </div>
          </form>
        )}
      </div>

      <button className="logout-btn" onClick={handleLogout}>Logout</button>

      {showLocationPicker && (
        <LocationPicker
          onConfirm={handleLocationConfirm}
          onClose={() => setShowLocationPicker(false)}
        />
      )}
    </div>
  );
}

export default Profile;