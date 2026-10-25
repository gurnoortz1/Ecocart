import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import './AdminDashboard.css';

const STATUS_OPTIONS = ['Placed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];
const SUPPORT_STATUS_OPTIONS = ['Open', 'In Progress', 'Resolved'];

function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [blockedEmails, setBlockedEmails] = useState([]);
  const [supportQueries, setSupportQueries] = useState([]);
  const [categoryList, setCategoryList] = useState([]);
  const [tab, setTab] = useState('products');
  const [editingProduct, setEditingProduct] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('');
  const [ecoTag, setEcoTag] = useState('');
  const [stock, setStock] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [message, setMessage] = useState('');

  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedUserOrders, setSelectedUserOrders] = useState([]);
  const [userEditMode, setUserEditMode] = useState(false);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userStreet, setUserStreet] = useState('');
  const [userCity, setUserCity] = useState('');
  const [userPincode, setUserPincode] = useState('');
  const [userMessage, setUserMessage] = useState('');

  const [blockEmailInput, setBlockEmailInput] = useState('');
  const [blockReasonInput, setBlockReasonInput] = useState('');

  const [replyingToQuery, setReplyingToQuery] = useState(null);
  const [queryReplyText, setQueryReplyText] = useState('');

  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const openQueryCount = supportQueries.filter((q) => q.status === 'Open').length;

  const resetForm = () => {
    setName(''); setDescription(''); setPrice(''); setCategory(''); setColor('');
    setEcoTag(''); setStock(''); setImageFile(null); setEditingProduct(null);
  };

  const loadProducts = () => {
    axios.get(`${API_URL}/api/products`).then((res) => setProducts(res.data));
  };

  const loadOrders = () => {
    axios.get(`${API_URL}/api/admin/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((res) => setOrders(res.data)).catch(() => setOrders([]));
  };

  const loadUsers = () => {
    axios.get(`${API_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((res) => setUsers(res.data)).catch(() => setUsers([]));
  };

  const loadBlockedEmails = () => {
    axios.get(`${API_URL}/api/admin/blocked-emails`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((res) => setBlockedEmails(res.data)).catch(() => setBlockedEmails([]));
  };

  const loadSupportQueries = () => {
    axios.get(`${API_URL}/api/admin/support`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((res) => setSupportQueries(res.data)).catch(() => setSupportQueries([]));
  };

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) setUser(JSON.parse(stored));
    loadProducts();
    axios.get(`${API_URL}/api/products/categories/list`).then((res) => setCategoryList(res.data));
    if (token) loadSupportQueries();
  }, []);

  useEffect(() => {
    if (tab === 'orders') loadOrders();
    if (tab === 'users') loadUsers();
    if (tab === 'blocked') loadBlockedEmails();
    if (tab === 'support') loadSupportQueries();
  }, [tab]);

  const handleEditClick = (product) => {
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description);
    setPrice(product.price);
    setCategory(product.category);
    setColor(product.color || '');
    setEcoTag(product.ecoTag);
    setStock(product.stock);
    setImageFile(null);
    setShowAddForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await axios.delete(`${API_URL}/api/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadProducts();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('price', price);
    formData.append('category', category);
    formData.append('color', color);
    formData.append('ecoTag', ecoTag);
    formData.append('stock', stock);
    if (imageFile) formData.append('image', imageFile);

    try {
      if (editingProduct) {
        await axios.put(`${API_URL}/api/products/${editingProduct._id}`, formData, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
        });
        setMessage('Product updated successfully!');
      } else {
        await axios.post(`${API_URL}/api/products`, formData, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
        });
        setMessage('Product added successfully!');
      }
      resetForm();
      setShowAddForm(false);
      loadProducts();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await axios.put(`${API_URL}/api/orders/${orderId}/status`, { status: newStatus });
      loadOrders();
      if (selectedUser) openUserDetails(selectedUser._id);
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const openUserDetails = async (userId) => {
    try {
      const res = await axios.get(`${API_URL}/api/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedUser(res.data.user);
      setSelectedUserOrders(res.data.orders);
      setUserName(res.data.user.name);
      setUserEmail(res.data.user.email);
      setUserPhone(res.data.user.phone);
      setUserStreet(res.data.user.address?.street || '');
      setUserCity(res.data.user.address?.city || '');
      setUserPincode(res.data.user.address?.pincode || '');
      setUserEditMode(false);
      setUserMessage('');
    } catch (err) {
      alert('Failed to load user details');
    }
  };

  const handleUserSave = async (e) => {
    e.preventDefault();
    setUserMessage('');
    try {
      const res = await axios.put(
        `${API_URL}/api/admin/users/${selectedUser._id}`,
        {
          name: userName,
          email: userEmail,
          phone: userPhone,
          role: selectedUser.role,
          address: {
            recipientName: selectedUser.address?.recipientName || userName,
            phone: userPhone,
            street: userStreet,
            city: userCity,
            pincode: userPincode,
          },
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelectedUser(res.data);
      setUserMessage('User updated successfully!');
      setUserEditMode(false);
      loadUsers();
    } catch (err) {
      setUserMessage(err.response?.data?.message || 'Failed to update user');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Delete this user permanently? This cannot be undone.')) return;
    try {
      await axios.delete(`${API_URL}/api/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedUser(null);
      loadUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleBlockEmail = async (e) => {
    e.preventDefault();
    if (!blockEmailInput) return;
    try {
      await axios.post(
        `${API_URL}/api/admin/blocked-emails`,
        { email: blockEmailInput, reason: blockReasonInput },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBlockEmailInput('');
      setBlockReasonInput('');
      loadBlockedEmails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to block email');
    }
  };

  const handleUnblockEmail = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/admin/blocked-emails/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadBlockedEmails();
    } catch (err) {
      alert('Failed to unblock email');
    }
  };

  const handleQueryStatusChange = async (id, status) => {
    try {
      await axios.put(`${API_URL}/api/admin/support/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadSupportQueries();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleQueryReplySubmit = async (id) => {
    try {
      await axios.put(`${API_URL}/api/admin/support/${id}`, { reply: queryReplyText, status: 'In Progress' }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReplyingToQuery(null);
      setQueryReplyText('');
      loadSupportQueries();
    } catch (err) {
      alert('Failed to send reply');
    }
  };

  if (!user) {
    return <p style={{ textAlign: 'center', padding: '2rem' }}>Loading...</p>;
  }

  if (user.role !== 'admin') {
    return (
      <div className="admin-denied">
        <h2>Access denied</h2>
        <p>This page is only available to admin accounts.</p>
        <button onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <h1>Admin Dashboard</h1>

      {openQueryCount > 0 && (
        <div className="admin-notification-banner" onClick={() => setTab('support')}>
          🔔 You have {openQueryCount} new support {openQueryCount === 1 ? 'query' : 'queries'} waiting for a reply.
        </div>
      )}

      <div className="admin-tabs">
        <button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>Products</button>
        <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>Orders</button>
        <button className={tab === 'users' ? 'active' : ''} onClick={() => { setTab('users'); setSelectedUser(null); }}>Users</button>
        <button className={tab === 'blocked' ? 'active' : ''} onClick={() => setTab('blocked')}>Blocked Emails</button>
        <button className={tab === 'support' ? 'active' : ''} onClick={() => setTab('support')}>
          Support{openQueryCount > 0 ? ` (${openQueryCount})` : ''}
        </button>
      </div>

      {tab === 'products' && (
        <>
          <button className="admin-add-btn" onClick={() => { resetForm(); setShowAddForm(!showAddForm); }}>
            {showAddForm ? 'Cancel' : '+ Add New Product'}
          </button>

          {showAddForm && (
            <form className="admin-product-form" onSubmit={handleSubmit}>
              <h3>{editingProduct ? 'Edit Product' : 'Add Product'}</h3>
              {message && <p className="admin-message">{message}</p>}
              <input type="text" placeholder="Product name" value={name} onChange={(e) => setName(e.target.value)} required />
              <textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} required />
              <div className="admin-form-row">
                <input type="number" placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} required />
                <input type="number" placeholder="Stock" value={stock} onChange={(e) => setStock(e.target.value)} required />
              </div>
              <div className="admin-form-row">
                <select value={category} onChange={(e) => setCategory(e.target.value)} required>
                  <option value="">Select category</option>
                  {categoryList.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input type="text" placeholder="Eco Tag (e.g. Reusable)" value={ecoTag} onChange={(e) => setEcoTag(e.target.value)} required />
              </div>
              <input type="text" placeholder="Color (e.g. Black) - optional" value={color} onChange={(e) => setColor(e.target.value)} />
              <label className="admin-file-label">
                {editingProduct ? 'Replace image (optional)' : 'Product image'}
                <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} required={!editingProduct} />
              </label>
              <button type="submit">{editingProduct ? 'Save Changes' : 'Add Product'}</button>
            </form>
          )}

          <div className="admin-product-list">
            {products.map((p) => (
              <div key={p._id} className="admin-product-row">
                <img src={p.image} alt={p.name} />
                <div className="admin-product-info">
                  <strong>{p.name}</strong>
                  <span>₹{p.price} · Stock: {p.stock}{p.color ? ` · ${p.color}` : ''} · {p.category}</span>
                </div>
                <div className="admin-product-actions">
                  <button onClick={() => handleEditClick(p)}>Edit</button>
                  <button className="delete-btn" onClick={() => handleDelete(p._id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'orders' && (
        <div className="admin-orders-list">
          {orders.length === 0 ? (
            <p>No orders yet.</p>
          ) : (
            orders.map((o) => (
              <div key={o._id} className="admin-order-row">
                <div>
                  <strong>Order #{o._id.slice(-6).toUpperCase()}</strong>
                  <p>{o.user?.name} ({o.user?.email})</p>
                  <p>₹{o.totalAmount} · {o.paymentStatus}</p>
                </div>
                <select
                  className="status-select"
                  value={o.status}
                  onChange={(e) => handleOrderStatusChange(o._id, e.target.value)}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'users' && !selectedUser && (
        <div className="admin-users-list">
          {users.length === 0 ? (
            <p>No users yet.</p>
          ) : (
            users.map((u) => (
              <div key={u._id} className="admin-user-row" onClick={() => openUserDetails(u._id)}>
                <div>
                  <strong>{u.name}</strong>
                  <p>{u.email}</p>
                </div>
                <span className="user-role-badge">{u.role}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'users' && selectedUser && (
        <div className="user-detail-view">
          <button className="back-btn" onClick={() => setSelectedUser(null)}>← Back to Users</button>

          <div className="user-detail-card">
            <div className="user-detail-header">
              <h2>{selectedUser.name}</h2>
              {!userEditMode && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="edit-address-btn" onClick={() => setUserEditMode(true)}>Edit</button>
                  <button className="delete-btn" onClick={() => handleDeleteUser(selectedUser._id)}>Delete User</button>
                </div>
              )}
            </div>

            {userMessage && !userEditMode && <p className="admin-message">{userMessage}</p>}

            {!userEditMode ? (
              <>
                <p><strong>Email:</strong> {selectedUser.email}</p>
                <p><strong>Phone:</strong> {selectedUser.phone}</p>
                <p><strong>Role:</strong> {selectedUser.role}</p>
                <p><strong>Address:</strong> {selectedUser.address?.street ? `${selectedUser.address.street}, ${selectedUser.address.city} - ${selectedUser.address.pincode}` : 'Not set'}</p>
              </>
            ) : (
              <form className="user-edit-form" onSubmit={handleUserSave}>
                {userMessage && <p className="admin-message">{userMessage}</p>}
                <label>Name</label>
                <input type="text" value={userName} onChange={(e) => setUserName(e.target.value)} required />
                <label>Email</label>
                <input type="email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} required />
                <label>Phone</label>
                <input type="tel" value={userPhone} onChange={(e) => setUserPhone(e.target.value)} required />
                <label>Street</label>
                <input type="text" value={userStreet} onChange={(e) => setUserStreet(e.target.value)} />
                <div className="admin-form-row">
                  <div>
                    <label>City</label>
                    <input type="text" value={userCity} onChange={(e) => setUserCity(e.target.value)} />
                  </div>
                  <div>
                    <label>Pincode</label>
                    <input type="text" value={userPincode} onChange={(e) => setUserPincode(e.target.value)} />
                  </div>
                </div>
                <div className="admin-form-row">
                  <button type="submit">Save</button>
                  <button type="button" className="cancel-btn" onClick={() => setUserEditMode(false)}>Cancel</button>
                </div>
              </form>
            )}
          </div>

          <h3 className="user-orders-heading">Orders ({selectedUserOrders.length})</h3>
          {selectedUserOrders.length === 0 ? (
            <p>This user hasn't placed any orders yet.</p>
          ) : (
            <div className="admin-orders-list">
              {selectedUserOrders.map((o) => (
                <div key={o._id} className="admin-order-row">
                  <div>
                    <strong>Order #{o._id.slice(-6).toUpperCase()}</strong>
                    <p>{o.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</p>
                    <p>₹{o.totalAmount} · {o.paymentStatus}</p>
                  </div>
                  <select
                    className="status-select"
                    value={o.status}
                    onChange={(e) => handleOrderStatusChange(o._id, e.target.value)}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'blocked' && (
        <div className="blocked-emails-section">
          <form className="admin-product-form" onSubmit={handleBlockEmail}>
            <h3>Block an email address</h3>
            <input type="email" placeholder="email@example.com" value={blockEmailInput} onChange={(e) => setBlockEmailInput(e.target.value)} required />
            <input type="text" placeholder="Reason (optional)" value={blockReasonInput} onChange={(e) => setBlockReasonInput(e.target.value)} />
            <button type="submit">Block Email</button>
          </form>

          <div className="admin-users-list">
            {blockedEmails.length === 0 ? (
              <p>No blocked emails.</p>
            ) : (
              blockedEmails.map((b) => (
                <div key={b._id} className="admin-user-row">
                  <div>
                    <strong>{b.email}</strong>
                    {b.reason && <p>{b.reason}</p>}
                  </div>
                  <button className="delete-btn" onClick={() => handleUnblockEmail(b._id)}>Unblock</button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'support' && (
        <div className="admin-support-list">
          {supportQueries.length === 0 ? (
            <p>No support queries yet.</p>
          ) : (
            supportQueries.map((q) => (
              <div key={q._id} className="admin-query-card">
                <div className="admin-query-header">
                  <div>
                    <strong>{q.userName}</strong>
                    <span className="admin-query-email">{q.userEmail}</span>
                  </div>
                  <select
                    className="status-select"
                    value={q.status}
                    onChange={(e) => handleQueryStatusChange(q._id, e.target.value)}
                  >
                    {SUPPORT_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <p className="admin-query-message">{q.message}</p>
                <p className="admin-query-date">{new Date(q.createdAt).toLocaleString()}</p>

                {q.adminReply && (
                  <div className="admin-reply-box">
                    <strong>Your reply:</strong>
                    <p>{q.adminReply}</p>
                  </div>
                )}

                {replyingToQuery === q._id ? (
                  <div className="reply-input-row">
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={queryReplyText}
                      onChange={(e) => setQueryReplyText(e.target.value)}
                    />
                    <button onClick={() => handleQueryReplySubmit(q._id)}>Send</button>
                    <button className="cancel-reply-btn" onClick={() => setReplyingToQuery(null)}>Cancel</button>
                  </div>
                ) : (
                  <button
                    className="admin-action-btn"
                    onClick={() => { setReplyingToQuery(q._id); setQueryReplyText(q.adminReply || ''); }}
                  >
                    {q.adminReply ? 'Edit Reply' : 'Reply'}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;