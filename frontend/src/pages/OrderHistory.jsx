import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import './OrderHistory.css';

const STATUS_STEPS = ['Placed', 'Shipped', 'Out for Delivery', 'Delivered'];

function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please log in to view your orders.');
      setLoading(false);
      return;
    }

    axios.get(`${API_URL}/api/orders/myorders`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        setOrders(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load orders');
        setLoading(false);
      });
  }, []);

  if (loading) return <p style={{ textAlign: 'center' }}>Loading your orders...</p>;

  if (error) {
    return (
      <div className="orders-empty">
        <p>{error}</p>
        <Link to="/login" className="login-link-btn">Login</Link>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="orders-empty">
        <p>You haven't placed any orders yet.</p>
        <Link to="/" className="login-link-btn">Start Shopping</Link>
      </div>
    );
  }

  return (
    <div className="orders-container">
      <h1>My Orders</h1>
      {orders.map((order) => {
        const currentStep = order.status === 'Cancelled' ? -1 : STATUS_STEPS.indexOf(order.status);
        return (
          <div key={order._id} className="order-card">
            <div className="order-header">
              <span>Order #{order._id.slice(-6).toUpperCase()}</span>
              <span>{new Date(order.createdAt).toLocaleDateString()}</span>
            </div>

            <div className="order-items">
              {order.items.map((item, idx) => (
                <div key={idx} className="order-item">
                  <img src={item.image} alt={item.name} />
                  <span>{item.name} × {item.quantity}</span>
                </div>
              ))}
            </div>

            <p className="order-total">Total: ₹{order.totalAmount}</p>
            <p className="order-address">Delivering to: {order.address}</p>

            {order.status === 'Cancelled' ? (
              <p className="order-cancelled">Order Cancelled</p>
            ) : (
              <div className="tracking-bar">
                {STATUS_STEPS.map((step, idx) => (
                  <div key={step} className={`tracking-step ${idx <= currentStep ? 'active' : ''}`}>
                    <div className="tracking-dot" />
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default OrderHistory;