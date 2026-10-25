import { Link } from 'react-router-dom';
import './CategoryTiles.css';

const CATEGORY_ICONS = {
  'Clothing': '👕',
  'Footwear': '👟',
  'Bags': '👜',
  'Home Essentials': '🏡',
  'Personal Care': '🧴',
  'Kitchen': '🍽️',
  'Stationery': '📓',
};

function CategoryTiles() {
  const categories = Object.keys(CATEGORY_ICONS);

  return (
    <div className="category-tiles">
      {categories.map((cat) => (
        <Link key={cat} to={`/?category=${encodeURIComponent(cat)}`} className="category-tile">
          <span className="category-icon">{CATEGORY_ICONS[cat]}</span>
          <span className="category-label">{cat}</span>
        </Link>
      ))}
    </div>
  );
}

export default CategoryTiles;