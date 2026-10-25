import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import './Reviews.css';

function Reviews({ productId }) {
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');

  const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
  const isAdmin = currentUser?.role === 'admin';
  const token = localStorage.getItem('token');

  const loadReviews = () => {
    axios.get(`${API_URL}/api/reviews/${productId}`)
      .then((res) => {
        setReviews(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Please log in to write a review.');
      return;
    }

    try {
      await axios.post(
        `${API_URL}/api/reviews/${productId}`,
        { rating, comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComment('');
      setRating(5);
      loadReviews();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await axios.delete(`${API_URL}/api/reviews/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadReviews();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete review');
    }
  };

  const handleReplySubmit = async (id) => {
    try {
      await axios.put(
        `${API_URL}/api/reviews/${id}/reply`,
        { reply: replyText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReplyingTo(null);
      setReplyText('');
      loadReviews();
    } catch (err) {
      alert('Failed to submit reply');
    }
  };

  const averageRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <div className="reviews-section">
      <h2>Customer Reviews</h2>

      {averageRating && (
        <p className="average-rating">
          ⭐ {averageRating} out of 5 ({reviews.length} review{reviews.length !== 1 ? 's' : ''})
        </p>
      )}

      <form className="review-form" onSubmit={handleSubmit}>
        {error && <p className="review-error">{error}</p>}
        <label>Your Rating</label>
        <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
          <option value={5}>5 - Excellent</option>
          <option value={4}>4 - Good</option>
          <option value={3}>3 - Average</option>
          <option value={2}>2 - Poor</option>
          <option value={1}>1 - Terrible</option>
        </select>
        <textarea
          placeholder="Share your experience with this product..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          required
        />
        <button type="submit">Submit Review</button>
      </form>

      <div className="reviews-list">
        {loading ? (
          <p>Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p>No reviews yet. Be the first to review this product!</p>
        ) : (
          reviews.map((r) => (
            <div key={r._id} className="review-item">
              <div className="review-header">
                <strong>{r.userName}</strong>
                <span className="review-stars">{'⭐'.repeat(r.rating)}</span>
              </div>
              <p className="review-comment">{r.comment}</p>
              <p className="review-date">{new Date(r.createdAt).toLocaleDateString()}</p>

              {r.adminReply && (
                <div className="admin-reply-box">
                  <strong>EcoCart Team replied:</strong>
                  <p>{r.adminReply}</p>
                </div>
              )}

              {isAdmin && (
                <div className="admin-review-actions">
                  {replyingTo === r._id ? (
                    <div className="reply-input-row">
                      <input
                        type="text"
                        placeholder="Write a reply..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                      />
                      <button onClick={() => handleReplySubmit(r._id)}>Send</button>
                      <button className="cancel-reply-btn" onClick={() => setReplyingTo(null)}>Cancel</button>
                    </div>
                  ) : (
                    <>
                      <button className="admin-action-btn" onClick={() => { setReplyingTo(r._id); setReplyText(r.adminReply || ''); }}>
                        {r.adminReply ? 'Edit Reply' : 'Reply'}
                      </button>
                      <button className="admin-action-btn delete" onClick={() => handleDelete(r._id)}>Delete</button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Reviews;