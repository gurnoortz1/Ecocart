import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import { useCart } from '../context/CartContext';
import './Checkout.css';

function Checkout() {
  const { cartItems, cartTotal, clearCart } = useCart();
  const [address, setAddress] = useState(null);
  const [placed, setPlaced] = useState(false);
  const [error, setError] = useState('');
  const [loadingAddress, setLoadingAddress] = useState(true);
  const [processing, setProcessing] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoadingAddress(false);
      return;
    }

    axios.get(`${API_URL}/api/auth/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        setAddress(res.data.address || null);
        setLoadingAddress(false);
      })
      .catch(() => setLoadingAddress(false));
  }, []);

  const handlePayment = async () => {
    setError('');

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please log in before placing an order.');
      return;
    }

    if (!address || !address.street) {
      setError('You have no saved delivery address. Please add one in your profile first.');
      return;
    }

    setProcessing(true);

    try {
      const { data: razorpayOrder } = await axios.post(
        `${API_URL}/api/payment/create-order`,
        { amount: cartTotal },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const options = {
        key: 'rzp_test_TJdlLZdVYqWBK5',
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'EcoCart',
        description: 'Sustainable shopping order payment',
        order_id: razorpayOrder.id,
        handler: async function (response) {
          try {
            const verifyRes = await axios.post(
              `${API_URL}/api/payment/verify`,
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              { headers: { Authorization: `Bearer ${token}` } }
            );

            if (verifyRes.data.verified) {
              const items = cartItems.map((item) => ({
                product: item._id,
                name: item.name,
                image: item.image,
                price: item.price,
                quantity: item.quantity,
              }));

              const formattedAddress = `${address.recipientName}, ${address.street}, ${address.city} - ${address.pincode} (Phone: ${address.phone})`;

              await axios.post(
                `${API_URL}/api/orders`,
                {
                  items,
                  totalAmount: cartTotal,
                  address: formattedAddress,
                  paymentId: response.razorpay_payment_id,
                  paymentStatus: 'Paid',
                },
                { headers: { Authorization: `Bearer ${token}` } }
              );

              setPlaced(true);
              clearCart();
              setTimeout(() => navigate('/orders'), 2000);
            } else {
              setError('Payment verification failed. Please try again.');
            }
          } catch (err) {
            setError('Something went wrong after payment. Please contact support.');
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: function () {
            setProcessing(false);
          },
        },
        prefill: {
          name: address.recipientName,
          contact: address.phone,
        },
        theme: {
          color: '#2f855a',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start payment');
      setProcessing(false);
    }
  };

  if (cartItems.length === 0 && !placed) {
    return <p style={{ textAlign: 'center', padding: '2rem' }}>Your cart is empty.</p>;
  }

  if (placed) {
    return (
      <div className="checkout-success">
        <h2>Payment successful! Order placed.</h2>
        <p>Redirecting you to your orders...</p>
      </div>
    );
  }

  return (
    <div className="checkout-container">
      <h1>Checkout</h1>
      {error && (
        <p className="checkout-error">
          {error}{' '}
          {error.includes('log in') && <Link to="/login">Login here</Link>}
          {error.includes('profile') && <Link to="/profile">Go to Profile</Link>}
        </p>
      )}

      <div className="checkout-address-box">
        <h3>Delivering to:</h3>
        {loadingAddress ? (
          <p>Loading your saved address...</p>
        ) : address && address.street ? (
          <>
            <p><strong>{address.recipientName}</strong></p>
            <p>{address.street}</p>
            <p>{address.city} - {address.pincode}</p>
            <p>{address.phone}</p>
          </>
        ) : (
          <p>No address saved yet.</p>
        )}
        <Link to="/profile" className="change-address-link">Change delivery address</Link>
      </div>

      <div className="checkout-total">Total: ₹{cartTotal}</div>
      <button className="place-order-btn" onClick={handlePayment} disabled={processing}>
        {processing ? 'Processing...' : 'Pay Now'}
      </button>

      <p className="test-mode-note">
        Test mode: use card number 4111 1111 1111 1111, any future expiry, any CVV, to simulate a successful payment.
      </p>
    </div>
  );
}

export default Checkout;