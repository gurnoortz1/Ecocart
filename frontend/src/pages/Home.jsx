import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import ProductCard from '../components/ProductCard';
import CategoryTiles from '../components/CategoryTiles';
import './Home.css';

function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [priceRange, setPriceRange] = useState('any');
  const [sortBy, setSortBy] = useState('featured');
  const [user, setUser] = useState(null);
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const activeCategory = searchParams.get('category') || '';

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) setUser(JSON.parse(stored));

    setLoading(true);
    const url = activeCategory
      ? `${API_URL}/api/products?category=${encodeURIComponent(activeCategory)}`
      : `${API_URL}/api/products`;

    axios.get(url)
      .then((res) => {
        setProducts(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching products:', err);
        setLoading(false);
      });
  }, [activeCategory]);

  let filtered = products.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase())
  );

  if (priceRange === 'under200') filtered = filtered.filter((p) => p.price < 200);
  else if (priceRange === '200-500') filtered = filtered.filter((p) => p.price >= 200 && p.price <= 500);
  else if (priceRange === 'above500') filtered = filtered.filter((p) => p.price > 500);

  if (sortBy === 'price-low') filtered = [...filtered].sort((a, b) => a.price - b.price);
  else if (sortBy === 'price-high') filtered = [...filtered].sort((a, b) => b.price - a.price);
  else if (sortBy === 'name') filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));

  if (loading) return <p style={{ textAlign: 'center', padding: '2rem' }}>Loading products...</p>;

  return (
    <div className="home-page">
      <div className="promo-banner">
        <span className="promo-tag">TODAY ONLY</span>
        <h2>Eco Saver Sale</h2>
        <p>Free delivery above ₹499, extra 10% off on prepaid orders, and reusable packaging on selected items.</p>
      </div>

      <CategoryTiles />

      <div className="home-layout">
        <aside className="home-sidebar">
          <h3>Filters</h3>

          <label>Price range</label>
          <select value={priceRange} onChange={(e) => setPriceRange(e.target.value)}>
            <option value="any">Any price</option>
            <option value="under200">Under ₹200</option>
            <option value="200-500">₹200 - ₹500</option>
            <option value="above500">Above ₹500</option>
          </select>

          <label>Sort by</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="featured">Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name</option>
          </select>

          {user && (
            <div className="sidebar-welcome">
              <p className="welcome-name">Welcome, {user.name}</p>
              {user.address?.city && (
                <p className="welcome-address">
                  Delivering to {user.address.city} {user.address.pincode}
                </p>
              )}
            </div>
          )}
        </aside>

        <main className="home-main">
          <p className="curated-label">CURATED MARKETPLACE</p>
          <div className="home-heading-row">
            <h1>{activeCategory || 'Popular products'}</h1>
            <span className="product-count">{filtered.length} products</span>
          </div>

          {filtered.length === 0 ? (
            <p>No products found{activeCategory ? ` in ${activeCategory}` : ''}.</p>
          ) : (
            <div className="product-grid">
              {filtered.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default Home;