import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import './ShopAssistant.css';

const COLOR_WORDS = ['black', 'white', 'red', 'blue', 'green', 'yellow', 'brown', 'grey', 'gray', 'beige', 'pink', 'purple', 'orange', 'natural', 'bamboo', 'mint'];

const FILLER_WORDS = [
  'show me', 'show', 'find', 'search for', 'looking for', 'i want', 'do you have',
  'any', 'some', 'the', 'a', 'an', 'please', 'of', 'color', 'colour', 'me',
  'and', 'what', 'about', 'how', 'is', 'there', 'you', 'have', 'got',
  'only', 'just', 'also', 'still', 'now', 'ones', 'one', 'this', 'that', 'for',
];

const CATEGORY_ALIASES = {
  'Clothing': ['clothes', 'clothing', 'cloth', 'apparel', 'wear', 'wears'],
  'Footwear': ['footwear', 'footwears'],
  'Bags': ['bags'],
  'Home Essentials': ['home', 'household', 'essentials'],
  'Personal Care': ['toiletry', 'toiletries'],
  'Kitchen': ['kitchen', 'kitchenware'],
  'Stationery': ['stationery', 'stationary'],
};

const SYNONYMS = {
  tshirt: ['tshirt', 'tee', 'tshirts', 'tees'],
  jean: ['jeans', 'denim'],
  bag: ['bag', 'bags', 'tote', 'totes'],
  shoe: ['shoe', 'shoes', 'sneaker', 'sneakers'],
};

const RECOMMEND_PATTERNS = {
  topRated: [
    'best products', 'best product', 'top rated', 'highest rated', 'best rated',
    'top products', 'best items', 'best today', 'whats best', 'what is best',
    'best right now', 'best options', 'best one', 'best ones',
  ],
  mostReviewed: ['most reviewed', 'most popular', 'popular products', 'most rated'],
  recommend: [
    'recommend', 'what should i buy', 'suggest something', 'suggestion',
    'what do you suggest', 'any suggestions', 'help me choose', 'help me pick',
  ],
  deals: ['best deals', 'deals today', 'good deals', 'cheapest', 'best value', 'todays deals', 'good deal'],
};

function compact(str) {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normalize(text) {
  return text.toLowerCase().replace(/[^\w\s]/g, '').trim();
}

function singularize(word) {
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1);
  return word;
}

function detectRecommendIntent(query) {
  const normalized = normalize(query);
  for (const [intent, phrases] of Object.entries(RECOMMEND_PATTERNS)) {
    if (phrases.some((p) => normalized.includes(p))) {
      return intent;
    }
  }
  return null;
}

const CONVO_REPLIES = [
  { patterns: ['thanks', 'thank you', 'thankyou', 'ty', 'thnx'], replies: [
    "You're welcome! 🌿 Happy to help you shop a little greener.",
    "Anytime! Every eco-friendly pick helps the planet breathe a bit easier 🌱",
    "No problem at all — glad I could dig that up for you!",
  ]},
  { patterns: ['ok', 'okay', 'cool', 'nice', 'great', 'awesome', 'perfect', 'sounds good', 'alright'], replies: [
    "Great! Let me know if you want to hunt for anything else 🌿",
    "Nice! I'll be right here if you need more eco-finds.",
    "Awesome — happy shopping! Mother Earth thanks you 🌍",
  ]},
  { patterns: ['hi', 'hello', 'hey', 'yo', 'sup'], replies: [
    "Hey there! 🌿 What are you shopping for today?",
    "Hello! Tell me what you're looking for, or ask what's best today!",
  ]},
  { patterns: ['bye', 'goodbye', 'see you', 'cya', 'later'], replies: [
    "Bye! Come back anytime you need more sustainable finds 🌱",
    "See you soon! Keep it green 🌿",
  ]},
  { patterns: ['who are you', 'what are you', 'what is this'], replies: [
    "I'm the EcoCart Assistant! I help you find eco-friendly products by color, price, or category — or ask me what's best or most popular!",
  ]},
];

function getConvoReply(query) {
  const normalized = normalize(query);
  for (const group of CONVO_REPLIES) {
    if (group.patterns.some((p) => normalized === p || normalized.startsWith(p + ' ') || normalized.endsWith(' ' + p))) {
      return group.replies[Math.floor(Math.random() * group.replies.length)];
    }
  }
  return null;
}

function parseQuery(query) {
  const lower = query.toLowerCase();
  let maxPrice = null;
  let minPrice = null;

  const underMatch = lower.match(/(?:under|below|less than|cheaper than)\s*(?:rs\.?|₹|inr)?\s*(\d+)/);
  if (underMatch) maxPrice = parseInt(underMatch[1]);

  const overMatch = lower.match(/(?:over|above|more than)\s*(?:rs\.?|₹|inr)?\s*(\d+)/);
  if (overMatch) minPrice = parseInt(overMatch[1]);

  const betweenMatch = lower.match(/between\s*(?:rs\.?|₹|inr)?\s*(\d+)\s*(?:and|to|-)\s*(?:rs\.?|₹|inr)?\s*(\d+)/);
  if (betweenMatch) {
    minPrice = parseInt(betweenMatch[1]);
    maxPrice = parseInt(betweenMatch[2]);
  }

  const foundColor = COLOR_WORDS.find((c) => lower.includes(c));

  let keywordText = lower
    .replace(/between\s*(?:rs\.?|₹|inr)?\s*\d+\s*(?:and|to|-)\s*(?:rs\.?|₹|inr)?\s*\d+/g, '')
    .replace(/(?:under|below|less than|cheaper than|over|above|more than)\s*(?:rs\.?|₹|inr)?\s*\d+/g, '')
    .replace(/[^\w\s]/g, ' ');

  FILLER_WORDS.forEach((word) => {
    keywordText = keywordText.replace(new RegExp(`\\b${word}\\b`, 'g'), ' ');
  });

  if (foundColor) {
    keywordText = keywordText.replace(new RegExp(`\\b${foundColor}\\b`), ' ');
  }

  keywordText = keywordText.replace(/\s+/g, ' ').trim();
  const rawKeywords = keywordText.split(/\s+/).filter((w) => w.length > 2);

  let matchedCategory = null;
  for (const word of rawKeywords) {
    const singular = singularize(word);
    for (const [catName, aliases] of Object.entries(CATEGORY_ALIASES)) {
      if (aliases.includes(word) || aliases.includes(singular)) {
        matchedCategory = catName;
        break;
      }
    }
    if (matchedCategory) break;
  }

  const keywords = new Set();
  rawKeywords.forEach((w) => {
    const singular = singularize(w);
    const isCategoryWord = Object.values(CATEGORY_ALIASES).some((aliases) => aliases.includes(w) || aliases.includes(singular));
    if (isCategoryWord) return;

    keywords.add(compact(singular));
    keywords.add(compact(w));
    Object.entries(SYNONYMS).forEach(([base, variants]) => {
      if (base === singular || base === w || variants.includes(w) || variants.includes(singular)) {
        keywords.add(compact(base));
        variants.forEach((v) => keywords.add(compact(v)));
      }
    });
  });

  return {
    maxPrice,
    minPrice,
    color: foundColor || null,
    keywords: Array.from(keywords).filter((k) => k.length > 2),
    category: matchedCategory,
  };
}

function matchProducts(products, filters) {
  return products.filter((p) => {
    if (filters.maxPrice !== null && p.price > filters.maxPrice) return false;
    if (filters.minPrice !== null && p.price < filters.minPrice) return false;

    if (filters.category && p.category.toLowerCase() !== filters.category.toLowerCase()) return false;

    if (filters.color) {
      const haystack = compact(`${p.name} ${p.description} ${p.color || ''}`);
      if (!haystack.includes(filters.color)) return false;
    }

    if (filters.keywords.length > 0) {
      const haystack = compact(`${p.name} ${p.description} ${p.category} ${p.ecoTag}`);
      const anyMatch = filters.keywords.some((k) => haystack.includes(k));
      if (!anyMatch) return false;
    }

    return true;
  });
}

function PlantMascot({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="60" y="78" width="14" height="14" rx="5" fill="#6b9b6f" />
      <rect x="26" y="78" width="14" height="14" rx="5" fill="#7fae82" />
      <rect x="70" y="52" width="13" height="15" rx="6" fill="#6b9b6f" transform="rotate(18 76 59)" />
      <rect x="17" y="52" width="13" height="15" rx="6" fill="#7fae82" transform="rotate(-18 24 59)" />
      <rect x="24" y="34" width="52" height="46" rx="18" fill="#8fc794" />
      <circle cx="32" cy="70" r="6" fill="#6fae76" opacity="0.6" />
      <circle cx="70" cy="62" r="5" fill="#6fae76" opacity="0.5" />
      <rect x="30" y="18" width="40" height="26" rx="14" fill="#a3d7a6" />
      <path d="M46 12 C42 4 33 3 28 8 C33 14 41 15 46 12 Z" fill="#4caf6b" />
      <path d="M50 12 C53 3 63 1 70 7 C63 14 55 15 50 12 Z" fill="#5fc27f" />
      <circle cx="48" cy="9" r="4" fill="#7fd694" />
      <circle cx="41" cy="33" r="3.4" fill="#2f4a3a" />
      <circle cx="59" cy="33" r="3.4" fill="#2f4a3a" />
      <circle cx="42.2" cy="31.5" r="1.1" fill="#fff" />
      <circle cx="60.2" cy="31.5" r="1.1" fill="#fff" />
      <path d="M42 40 C46 44 54 44 58 40" stroke="#2f4a3a" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="33" cy="37" r="3.2" fill="#ffb3ab" opacity="0.7" />
      <circle cx="67" cy="37" r="3.2" fill="#ffb3ab" opacity="0.7" />
      <ellipse cx="33" cy="93" rx="9" ry="4" fill="#5c8f60" />
      <ellipse cx="67" cy="93" rx="9" ry="4" fill="#5c8f60" />
    </svg>
  );
}

function ShopAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'bot', text: "Hi! I'm your EcoCart assistant 🌿 Tell me what you're looking for, or ask what's best today!" },
  ]);
  const [input, setInput] = useState('');
  const [products, setProducts] = useState([]);
  const [reviewSummary, setReviewSummary] = useState([]);
  const [lastTopic, setLastTopic] = useState({ color: null, keywords: [], category: null });
  const endRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open && products.length === 0) {
      axios.get(`${API_URL}/api/products`).then((res) => setProducts(res.data));
      axios.get(`${API_URL}/api/reviews/summary/all`).then((res) => setReviewSummary(res.data)).catch(() => setReviewSummary([]));
    }
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getRecommendations = (intent) => {
    if (intent === 'deals') {
      const sorted = [...products].sort((a, b) => a.price - b.price);
      return { text: "Here are today's best value picks 💚", results: sorted.slice(0, 6) };
    }

    const withStats = products
      .map((p) => {
        const stat = reviewSummary.find((s) => s._id === p._id);
        return { ...p, avgRating: stat ? stat.avgRating : 0, reviewCount: stat ? stat.reviewCount : 0 };
      })
      .filter((p) => p.reviewCount > 0);

    if (withStats.length === 0) {
      return { text: "No products have reviews yet, so I can't rank them — but here are a few eco favorites to check out!", results: [...products].slice(0, 6) };
    }

    if (intent === 'mostReviewed') {
      const sorted = [...withStats].sort((a, b) => b.reviewCount - a.reviewCount);
      return { text: "These are getting the most attention from other shoppers 🌿", results: sorted.slice(0, 6) };
    }

    const sorted = [...withStats].sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
    return { text: "Here's what other eco-shoppers are loving right now 🌱", results: sorted.slice(0, 6) };
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = { role: 'user', text: input };

    const convoReply = getConvoReply(input);
    if (convoReply) {
      setMessages((prev) => [...prev, userMessage, { role: 'bot', text: convoReply }]);
      setInput('');
      return;
    }

    const recommendIntent = detectRecommendIntent(input);
    if (recommendIntent) {
      const { text, results } = getRecommendations(recommendIntent);
      setMessages((prev) => [...prev, userMessage, { role: 'bot', text, products: results }]);
      setInput('');
      return;
    }

    const parsed = parseQuery(input);
    const hasOwnTopic = Boolean(parsed.color || parsed.keywords.length > 0 || parsed.category);

    let filters;
    if (hasOwnTopic) {
      filters = { maxPrice: parsed.maxPrice, minPrice: parsed.minPrice, color: parsed.color, keywords: parsed.keywords, category: parsed.category };
      setLastTopic({ color: parsed.color, keywords: parsed.keywords, category: parsed.category });
    } else {
      filters = { maxPrice: parsed.maxPrice, minPrice: parsed.minPrice, color: lastTopic.color, keywords: lastTopic.keywords, category: lastTopic.category };
    }

    const results = matchProducts(products, filters);

    let replyText;
    if (results.length === 0) {
      replyText = "I couldn't find anything matching that. Try a different color, price, or keyword!";
    } else {
      replyText = `Found ${results.length} product${results.length > 1 ? 's' : ''} for you:`;
    }

    const botMessage = { role: 'bot', text: replyText, products: results.slice(0, 6) };

    setMessages((prev) => [...prev, userMessage, botMessage]);
    setInput('');
  };

  return (
    <>
      <button className="assistant-fab" onClick={() => setOpen(!open)} aria-label="Open shopping assistant">
        <PlantMascot size={34} />
      </button>

      {open && (
        <div className="assistant-window">
          <div className="assistant-header">
            <span className="assistant-header-title">
              <PlantMascot size={26} />
              EcoCart Assistant
            </span>
            <button className="assistant-close" onClick={() => setOpen(false)}>×</button>
          </div>

          <div className="assistant-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`assistant-message ${m.role}`}>
                <p>{m.text}</p>
                {m.products && m.products.length > 0 && (
                  <div className="assistant-product-grid">
                    {m.products.map((p) => (
                      <div key={p._id} className="assistant-product-card" onClick={() => { navigate(`/product/${p._id}`); setOpen(false); }}>
                        <img src={p.image} alt={p.name} />
                        <span className="assistant-product-name">{p.name}</span>
                        <span className="assistant-product-price">
                          ₹{p.price}{p.avgRating > 0 && ` · ⭐${p.avgRating.toFixed(1)}`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form className="assistant-input-row" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="e.g. black t-shirts under 450, or what's best today"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit">Send</button>
          </form>
        </div>
      )}
    </>
  );
}

export default ShopAssistant;