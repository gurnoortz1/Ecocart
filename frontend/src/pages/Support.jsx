import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import './Support.css';

const YOUR_PHONE = '919878724188';
const SUPPORT_EMAIL = 'ecocart.noreply@gmail.com';
const whatsappUrl = 'https://wa.me/' + YOUR_PHONE + '?text=Hi%2C%20I%20need%20help%20with%20my%20EcoCart%20order';
const callUrl = 'tel:+' + YOUR_PHONE;
const mailUrl = `mailto:${SUPPORT_EMAIL}?subject=EcoCart%20Support%20Request`;

const STATUS_STYLES = {
  'Open': 'status-open',
  'In Progress': 'status-progress',
  'Resolved': 'status-resolved',
};

function Support() {
  const [tab, setTab] = useState('contact');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [myQueries, setMyQueries] = useState([]);
  const [loadingQueries, setLoadingQueries] = useState(false);
  const token = localStorage.getItem('token');

  const loadMyQueries = () => {
    if (!token) return;
    setLoadingQueries(true);
    axios.get(`${API_URL}/api/support/myqueries`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setMyQueries(res.data))
      .finally(() => setLoadingQueries(false));
  };

  useEffect(() => {
    if (tab === 'queries') loadMyQueries();
  }, [tab]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Please log in to send a message.');
      return;
    }

    try {
      await axios.post(
        `${API_URL}/api/support`,
        { message },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSent(true);
      setMessage('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message.');
    }
  };

  return (
    <div className="support-container">
      <h1>Support</h1>
      <p className="support-intro">We're here to help — reach out however's easiest for you.</p>

      <div className="support-tabs">
        <button className={tab === 'contact' ? 'active' : ''} onClick={() => setTab('contact')}>Contact Us</button>
        <button className={tab === 'queries' ? 'active' : ''} onClick={() => setTab('queries')}>My Queries</button>
      </div>

      {tab === 'contact' && (
        <>
          <div className="support-options">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="support-option whatsapp">
              <span className="support-option-icon">💬</span>
              Chat on WhatsApp
            </a>
            <a href={callUrl} className="support-option call">
              <span className="support-option-icon">📞</span>
              Call Us
            </a>
          </div>

          <a href={mailUrl} className="support-email-link">
            ✉️ Or email us directly at <strong>{SUPPORT_EMAIL}</strong>
          </a>

          <div className="support-form-card">
            <h2>Or send us a message</h2>
            {error && <p className="support-error">{error}</p>}
            {sent ? (
              <p className="support-success">Thanks! We've received your message — check "My Queries" for updates.</p>
            ) : (
              <form onSubmit={handleSubmit}>
                <textarea
                  placeholder="Describe your issue..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  required
                />
                <button type="submit">Send Message</button>
              </form>
            )}
          </div>
        </>
      )}

      {tab === 'queries' && (
        <div className="queries-list">
          {!token ? (
            <p className="support-empty">Please log in to view your queries.</p>
          ) : loadingQueries ? (
            <p className="support-empty">Loading your queries...</p>
          ) : myQueries.length === 0 ? (
            <p className="support-empty">You haven't sent any queries yet.</p>
          ) : (
            myQueries.map((q) => (
              <div key={q._id} className="query-card">
                <div className="query-card-header">
                  <span className={`status-badge ${STATUS_STYLES[q.status]}`}>{q.status}</span>
                  <span className="query-date">{new Date(q.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="query-message">{q.message}</p>
                {q.adminReply && (
                  <div className="admin-reply-box">
                    <strong>EcoCart Support replied:</strong>
                    <p>{q.adminReply}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default Support;