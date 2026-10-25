import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import './Navbar.css';

function Navbar() {
  const { cartCount } = useCart();
  const [user, setUser] = useState(null);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const stored = localStorage.getItem('user');
    setUser(stored ? JSON.parse(stored) : null);
  }, [location]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/?q=${encodeURIComponent(query)}`);
  };

  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        <span className="leaf">🌿</span>
        <span className="logo-text-group">
          <span className="logo-text">EcoCart</span>
          <span className="logo-subtext">shop greener</span>
        </span>
      </Link>

      <form className="navbar-search" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search for eco-friendly products..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      <div className="nav-links">
        {user ? (
          <span className="nav-greeting">Hi, {user.name?.split(' ')[0]}</span>
        ) : (
          <Link to="/login" className="nav-btn">Login</Link>
        )}
        {user?.role === 'admin' && (
          <Link to="/admin" className="nav-btn nav-admin-btn">Admin</Link>
        )}
        <Link to="/profile" className="nav-btn">Profile</Link>
        <Link to="/support" className="nav-btn">Support</Link>
        <Link to="/cart" className="nav-btn nav-cart">Cart <span className="cart-badge">{cartCount}</span></Link>
      </div>
    </nav>
  );
}

export default Navbar;