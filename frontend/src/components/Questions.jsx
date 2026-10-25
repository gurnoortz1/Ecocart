import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import './Questions.css';

function Questions({ productId }) {
  const [questions, setQuestions] = useState([]);
  const [questionText, setQuestionText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [answeringTo, setAnsweringTo] = useState(null);
  const [answerText, setAnswerText] = useState('');

  const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
  const isAdmin = currentUser?.role === 'admin';
  const token = localStorage.getItem('token');

  const loadQuestions = () => {
    axios.get(`${API_URL}/api/questions/${productId}`)
      .then((res) => {
        setQuestions(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadQuestions();
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Please log in to ask a question.');
      return;
    }

    try {
      await axios.post(
        `${API_URL}/api/questions/${productId}`,
        { question: questionText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setQuestionText('');
      loadQuestions();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit question');
    }
  };

  const handleAnswerSubmit = async (id) => {
    try {
      await axios.put(
        `${API_URL}/api/questions/${id}/answer`,
        { answer: answerText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnsweringTo(null);
      setAnswerText('');
      loadQuestions();
    } catch (err) {
      alert('Failed to submit answer');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await axios.delete(`${API_URL}/api/questions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadQuestions();
    } catch (err) {
      alert('Failed to delete question');
    }
  };

  return (
    <div className="questions-section">
      <h2>Questions & Answers</h2>
      <p className="questions-subtext">Have a question about this product? Ask before you buy.</p>

      <form className="question-form" onSubmit={handleSubmit}>
        {error && <p className="review-error">{error}</p>}
        <textarea
          placeholder="Ask a question about this product..."
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          rows={2}
          required
        />
        <button type="submit">Ask Question</button>
      </form>

      <div className="questions-list">
        {loading ? (
          <p>Loading questions...</p>
        ) : questions.length === 0 ? (
          <p>No questions yet. Be the first to ask!</p>
        ) : (
          questions.map((q) => (
            <div key={q._id} className="question-item">
              <div className="question-header">
                <strong>{q.userName} asked:</strong>
                <span className="question-date">{new Date(q.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="question-text">{q.question}</p>

              {q.adminAnswer && (
                <div className="admin-reply-box">
                  <strong>EcoCart Team answered:</strong>
                  <p>{q.adminAnswer}</p>
                </div>
              )}

              {isAdmin && (
                <div className="admin-review-actions">
                  {answeringTo === q._id ? (
                    <div className="reply-input-row">
                      <input
                        type="text"
                        placeholder="Write an answer..."
                        value={answerText}
                        onChange={(e) => setAnswerText(e.target.value)}
                      />
                      <button onClick={() => handleAnswerSubmit(q._id)}>Send</button>
                      <button className="cancel-reply-btn" onClick={() => setAnsweringTo(null)}>Cancel</button>
                    </div>
                  ) : (
                    <>
                      <button className="admin-action-btn" onClick={() => { setAnsweringTo(q._id); setAnswerText(q.adminAnswer || ''); }}>
                        {q.adminAnswer ? 'Edit Answer' : 'Answer'}
                      </button>
                      <button className="admin-action-btn delete" onClick={() => handleDelete(q._id)}>Delete</button>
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

export default Questions;