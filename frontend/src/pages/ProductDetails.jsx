import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import { useCart } from '../context/CartContext';
import Reviews from '../components/Reviews';
import Questions from '../components/Questions';
import './ProductDetails.css';

function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    axios.get(`${API_URL}/api/products/${id}`)
      .then((res) => {
        setProduct(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching product:', err);
        setLoading(false);
      });
  }, [id]);

  const handleBuyNow = () => {
    addToCart(product);
    navigate('/checkout');
  };

  if (loading) return <p style={{ textAlign: 'center' }}>Loading product...</p>;
  if (!product) return <p style={{ textAlign: 'center' }}>Product not found.</p>;

  return (
    <>
      <div className="details-container">
        <img src={product.image} alt={product.name} className="details-image" />
        <div className="details-info">
          <h1>{product.name}</h1>
          <p className="details-eco-tag">{product.ecoTag}</p>
          <p className="details-description">{product.description}</p>
          <p className="details-price">₹{product.price}</p>
          <p className="details-stock">
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </p>
          <div className="details-buttons">
            <button className="add-cart-btn" onClick={() => addToCart(product)}>Add to Cart</button>
            <button className="buy-now-btn" onClick={handleBuyNow}>Buy Now</button>
          </div>
        </div>
      </div>

      <Reviews productId={product._id} />
      <Questions productId={product._id} />
    </>
  );
}

export default ProductDetails;