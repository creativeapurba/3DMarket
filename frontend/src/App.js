import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { ShoppingCart, Package, Download, Upload, LogOut, Search, User, Plus, Trash2, Menu, X } from 'lucide-react';
import '@/App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    }
  };

  const login = async (email, password) => {
    const response = await axios.post(`${API}/auth/login`, { email, password });
    setToken(response.data.token);
    setUser(response.data.user);
    localStorage.setItem('token', response.data.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
  };

  const register = async (email, password, role = 'user') => {
    const response = await axios.post(`${API}/auth/register`, { email, password, role });
    setToken(response.data.token);
    setUser(response.data.user);
    localStorage.setItem('token', response.data.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

// Cart Context
const CartContext = createContext();

const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);

  const addToCart = (model) => {
    if (!cart.find(item => item.id === model.id)) {
      setCart([...cart, model]);
      toast.success('Added to cart!');
    } else {
      toast.info('Already in cart');
    }
  };

  const removeFromCart = (modelId) => {
    setCart(cart.filter(item => item.id !== modelId));
    toast.success('Removed from cart');
  };

  const clearCart = () => setCart([]);

  const total = cart.reduce((sum, item) => sum + item.price, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, clearCart, total }}>
      {children}
    </CartContext.Provider>
  );
};

const useCart = () => useContext(CartContext);

// Navigation Component
const Navigation = () => {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 border-b border-cyan-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2">
            <Package className="h-8 w-8 text-cyan-600" />
            <span className="text-2xl font-bold bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent">
              3D Market
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-6">
            {user ? (
              <>
                <Link to="/" className="text-gray-700 hover:text-cyan-600 transition-colors" data-testid="nav-home-link">
                  Browse
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="text-gray-700 hover:text-cyan-600 transition-colors" data-testid="nav-admin-link">
                    Admin
                  </Link>
                )}
                <Link to="/purchases" className="text-gray-700 hover:text-cyan-600 transition-colors" data-testid="nav-purchases-link">
                  My Purchases
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/cart')}
                  className="relative"
                  data-testid="cart-button"
                >
                  <ShoppingCart className="h-5 w-5" />
                  {cart.length > 0 && (
                    <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 bg-cyan-600" data-testid="cart-count">
                      {cart.length}
                    </Badge>
                  )}
                </Button>
                <Button variant="ghost" size="sm" onClick={logout} data-testid="logout-button">
                  <LogOut className="h-5 w-5" />
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={() => navigate('/login')} data-testid="login-button">
                  Login
                </Button>
                <Button onClick={() => navigate('/register')} className="bg-gradient-to-r from-cyan-600 to-teal-600" data-testid="register-button">
                  Register
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="mobile-menu-button"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-cyan-100 bg-white/95 backdrop-blur-xl" data-testid="mobile-menu">
          <div className="px-4 py-4 space-y-3">
            {user ? (
              <>
                <Link to="/" className="block text-gray-700 hover:text-cyan-600" onClick={() => setMobileMenuOpen(false)}>
                  Browse
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="block text-gray-700 hover:text-cyan-600" onClick={() => setMobileMenuOpen(false)}>
                    Admin
                  </Link>
                )}
                <Link to="/purchases" className="block text-gray-700 hover:text-cyan-600" onClick={() => setMobileMenuOpen(false)}>
                  My Purchases
                </Link>
                <Link to="/cart" className="block text-gray-700 hover:text-cyan-600" onClick={() => setMobileMenuOpen(false)}>
                  Cart ({cart.length})
                </Link>
                <button onClick={() => { logout(); setMobileMenuOpen(false); }} className="block w-full text-left text-gray-700 hover:text-cyan-600">
                  Logout
                </button>
              </>
            ) : (
              <>
                <button onClick={() => { navigate('/login'); setMobileMenuOpen(false); }} className="block w-full text-left">
                  Login
                </button>
                <button onClick={() => { navigate('/register'); setMobileMenuOpen(false); }} className="block w-full text-left">
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

// Home Page - Browse Models
const HomePage = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  useEffect(() => {
    fetchModels();
  }, [category, search]);

  const fetchModels = async () => {
    try {
      const params = new URLSearchParams();
      if (category) params.append('category', category);
      if (search) params.append('search', search);
      const response = await axios.get(`${API}/models?${params}`);
      setModels(response.data);
    } catch (error) {
      toast.error('Failed to load models');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['Characters', 'Vehicles', 'Architecture', 'Props', 'Nature'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-teal-50">
      <Navigation />
      
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-cyan-600 to-teal-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Premium 3D Models
          </h1>
          <p className="text-lg sm:text-xl text-cyan-50 max-w-2xl">
            Download high-quality 3D models in OBJ and FBX formats
          </p>
        </div>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-teal-300 rounded-full blur-3xl"></div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search and Filter */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                placeholder="Search models..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="search-input"
              />
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={category === '' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCategory('')}
              className={category === '' ? 'bg-gradient-to-r from-cyan-600 to-teal-600' : ''}
              data-testid="filter-all"
            >
              All
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat}
                variant={category === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCategory(cat)}
                className={category === cat ? 'bg-gradient-to-r from-cyan-600 to-teal-600' : ''}
                data-testid={`filter-${cat.toLowerCase()}`}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        {/* Models Grid */}
        {loading ? (
          <div className="text-center py-12" data-testid="loading-spinner">
            <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-cyan-600 border-r-transparent"></div>
          </div>
        ) : models.length === 0 ? (
          <div className="text-center py-12" data-testid="no-models-message">
            <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No models found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" data-testid="models-grid">
            {models.map((model) => (
              <Card key={model.id} className="group hover:shadow-xl transition-all duration-300 border-0 bg-white/80 backdrop-blur-sm" data-testid={`model-card-${model.id}`}>
                <CardHeader className="p-0">
                  <div className="relative overflow-hidden rounded-t-lg aspect-square">
                    <img
                      src={model.preview_image_url}
                      alt={model.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      data-testid={`model-image-${model.id}`}
                    />
                    <Badge className="absolute top-2 right-2 bg-cyan-600" data-testid={`model-category-${model.id}`}>
                      {model.category}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <CardTitle className="text-lg mb-2" data-testid={`model-name-${model.id}`}>{model.name}</CardTitle>
                  <CardDescription className="line-clamp-2" data-testid={`model-description-${model.id}`}>
                    {model.description}
                  </CardDescription>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-2xl font-bold text-cyan-600" data-testid={`model-price-${model.id}`}>
                      ${model.price}
                    </span>
                  </div>
                </CardContent>
                <CardFooter className="p-4 pt-0 flex gap-2">
                  <Button
                    className="flex-1 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700"
                    onClick={() => navigate(`/model/${model.id}`)}
                    data-testid={`view-details-${model.id}`}
                  >
                    View Details
                  </Button>
                  {user && (
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => addToCart(model)}
                      data-testid={`add-to-cart-${model.id}`}
                    >
                      <ShoppingCart className="h-4 w-4" />
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Model Detail Page
const ModelDetailPage = () => {
  const { id } = useParams();
  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    fetchModel();
  }, [id]);

  const fetchModel = async () => {
    try {
      const response = await axios.get(`${API}/models/${id}`);
      setModel(response.data);
    } catch (error) {
      toast.error('Failed to load model');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-teal-50">
        <Navigation />
        <div className="flex items-center justify-center h-96" data-testid="loading-spinner">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-cyan-600 border-r-transparent"></div>
        </div>
      </div>
    );
  }

  if (!model) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-teal-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-12 text-center">
          <p className="text-gray-500">Model not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-teal-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <img
              src={model.preview_image_url}
              alt={model.name}
              className="w-full rounded-lg shadow-xl"
              data-testid="model-detail-image"
            />
          </div>
          <div className="space-y-6">
            <div>
              <Badge className="mb-2 bg-cyan-600" data-testid="model-detail-category">{model.category}</Badge>
              <h1 className="text-4xl font-bold mb-4" style={{ fontFamily: 'Space Grotesk, sans-serif' }} data-testid="model-detail-name">
                {model.name}
              </h1>
              <p className="text-gray-600 text-lg" data-testid="model-detail-description">{model.description}</p>
            </div>

            <div className="border-t border-b border-gray-200 py-4">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-cyan-600" data-testid="model-detail-price">${model.price}</span>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-lg">Available Formats:</h3>
              <div className="flex gap-2">
                <Badge variant="outline" className="text-sm">OBJ</Badge>
                <Badge variant="outline" className="text-sm">FBX</Badge>
              </div>
            </div>

            {user ? (
              <div className="flex gap-3">
                <Button
                  size="lg"
                  className="flex-1 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700"
                  onClick={() => addToCart(model)}
                  data-testid="add-to-cart-detail"
                >
                  <ShoppingCart className="mr-2 h-5 w-5" />
                  Add to Cart
                </Button>
              </div>
            ) : (
              <Button
                size="lg"
                className="w-full bg-gradient-to-r from-cyan-600 to-teal-600"
                onClick={() => navigate('/login')}
                data-testid="login-to-purchase"
              >
                Login to Purchase
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

function useParams() {
  const location = window.location.pathname;
  const parts = location.split('/');
  return { id: parts[parts.length - 1] };
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/model/:id" element={<ModelDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/purchases" element={<PurchasesPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

// Cart Page
const CartPage = () => {
  const { cart, removeFromCart, clearCart, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(false);

  const handleCheckout = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setProcessing(true);
      const modelIds = cart.map(m => m.id);
      await axios.post(`${API}/orders`, modelIds);
      toast.success('Purchase completed! Check your purchases.');
      clearCart();
      navigate('/purchases');
    } catch (error) {
      toast.error('Checkout failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-teal-50">
      <Navigation />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl font-bold mb-8" style={{ fontFamily: 'Space Grotesk, sans-serif' }} data-testid="cart-title">
          Shopping Cart
        </h1>

        {cart.length === 0 ? (
          <Card className="p-12 text-center" data-testid="empty-cart-message">
            <ShoppingCart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-4">Your cart is empty</p>
            <Button onClick={() => navigate('/')} data-testid="browse-models-button">
              Browse Models
            </Button>
          </Card>
        ) : (
          <div className="space-y-6">
            {cart.map((model) => (
              <Card key={model.id} data-testid={`cart-item-${model.id}`}>
                <CardContent className="p-6">
                  <div className="flex gap-6">
                    <img
                      src={model.preview_image_url}
                      alt={model.name}
                      className="w-24 h-24 object-cover rounded-lg"
                      data-testid={`cart-item-image-${model.id}`}
                    />
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold mb-2" data-testid={`cart-item-name-${model.id}`}>{model.name}</h3>
                      <p className="text-gray-600 text-sm mb-2">{model.category}</p>
                      <p className="text-xl font-bold text-cyan-600" data-testid={`cart-item-price-${model.id}`}>${model.price}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFromCart(model.id)}
                      data-testid={`remove-from-cart-${model.id}`}
                    >
                      <Trash2 className="h-5 w-5 text-red-500" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            <Card className="bg-gradient-to-r from-cyan-50 to-teal-50">
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-xl font-semibold">Total:</span>
                  <span className="text-3xl font-bold text-cyan-600" data-testid="cart-total">${total.toFixed(2)}</span>
                </div>
                <Button
                  size="lg"
                  className="w-full bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700"
                  onClick={handleCheckout}
                  disabled={processing}
                  data-testid="checkout-button"
                >
                  {processing ? 'Processing...' : 'Complete Purchase (Dev Mode)'}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

// Purchases Page
const PurchasesPage = () => {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchPurchases();
  }, [user]);

  const fetchPurchases = async () => {
    try {
      const response = await axios.get(`${API}/orders/my-purchases`);
      setPurchases(response.data);
    } catch (error) {
      toast.error('Failed to load purchases');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-teal-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl font-bold mb-8" style={{ fontFamily: 'Space Grotesk, sans-serif' }} data-testid="purchases-title">
          My Purchases
        </h1>

        {loading ? (
          <div className="text-center py-12" data-testid="loading-spinner">
            <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-cyan-600 border-r-transparent"></div>
          </div>
        ) : purchases.length === 0 ? (
          <Card className="p-12 text-center" data-testid="no-purchases-message">
            <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-4">No purchases yet</p>
            <Button onClick={() => navigate('/')} data-testid="start-shopping-button">
              Start Shopping
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="purchases-grid">
            {purchases.map((model) => (
              <Card key={model.id} className="hover:shadow-xl transition-shadow" data-testid={`purchase-card-${model.id}`}>
                <CardHeader className="p-0">
                  <img
                    src={model.preview_image_url}
                    alt={model.name}
                    className="w-full aspect-square object-cover rounded-t-lg"
                    data-testid={`purchase-image-${model.id}`}
                  />
                </CardHeader>
                <CardContent className="p-4">
                  <h3 className="text-lg font-semibold mb-2" data-testid={`purchase-name-${model.id}`}>{model.name}</h3>
                  <div className="space-y-2">
                    {model.obj_download_url && (
                      <a
                        href={model.obj_download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`download-obj-${model.id}`}
                      >
                        <Button size="sm" className="w-full" variant="outline">
                          <Download className="mr-2 h-4 w-4" />
                          Download OBJ
                        </Button>
                      </a>
                    )}
                    {model.fbx_download_url && (
                      <a
                        href={model.fbx_download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`download-fbx-${model.id}`}
                      >
                        <Button size="sm" className="w-full" variant="outline">
                          <Download className="mr-2 h-4 w-4" />
                          Download FBX
                        </Button>
                      </a>
                    )}
                    {!model.obj_download_url && !model.fbx_download_url && (
                      <p className="text-sm text-gray-500 text-center" data-testid="no-files-available">Files not uploaded yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Admin Page
const AdminPage = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    preview_image_url: '',
    category: 'Characters'
  });
  const [uploadingFiles, setUploadingFiles] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    fetchModels();
  }, [user]);

  const fetchModels = async () => {
    try {
      const response = await axios.get(`${API}/models`);
      setModels(response.data);
    } catch (error) {
      toast.error('Failed to load models');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await axios.post(`${API}/models`, {
        ...formData,
        price: parseFloat(formData.price)
      });
      toast.success('Model created successfully');
      setShowCreateDialog(false);
      setFormData({ name: '', description: '', price: '', preview_image_url: '', category: 'Characters' });
      fetchModels();
    } catch (error) {
      toast.error('Failed to create model');
    }
  };

  const handleUploadFiles = async (modelId, objFile, fbxFile) => {
    try {
      setUploadingFiles(true);
      const formData = new FormData();
      if (objFile) formData.append('obj_file', objFile);
      if (fbxFile) formData.append('fbx_file', fbxFile);

      await axios.post(`${API}/models/${modelId}/upload-files`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Files uploaded successfully');
      fetchModels();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload files');
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleDelete = async (modelId) => {
    if (!window.confirm('Are you sure you want to delete this model?')) return;
    
    try {
      await axios.delete(`${API}/models/${modelId}`);
      toast.success('Model deleted');
      fetchModels();
    } catch (error) {
      toast.error('Failed to delete model');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-teal-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }} data-testid="admin-title">
            Admin Dashboard
          </h1>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-cyan-600 to-teal-600" data-testid="create-model-button">
                <Plus className="mr-2 h-5 w-5" />
                Create Model
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="create-model-dialog">
              <DialogHeader>
                <DialogTitle>Create New Model</DialogTitle>
                <DialogDescription>Add a new 3D model to the marketplace</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    data-testid="model-name-input"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    data-testid="model-description-input"
                  />
                </div>
                <div>
                  <Label>Price ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    data-testid="model-price-input"
                  />
                </div>
                <div>
                  <Label>Preview Image URL</Label>
                  <Input
                    value={formData.preview_image_url}
                    onChange={(e) => setFormData({ ...formData, preview_image_url: e.target.value })}
                    data-testid="model-preview-input"
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <select
                    className="w-full p-2 border rounded-md"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    data-testid="model-category-select"
                  >
                    <option>Characters</option>
                    <option>Vehicles</option>
                    <option>Architecture</option>
                    <option>Props</option>
                    <option>Nature</option>
                  </select>
                </div>
                <Button
                  onClick={handleCreate}
                  className="w-full bg-gradient-to-r from-cyan-600 to-teal-600"
                  data-testid="submit-model-button"
                >
                  Create Model
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12" data-testid="loading-spinner">
            <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-cyan-600 border-r-transparent"></div>
          </div>
        ) : (
          <div className="space-y-4" data-testid="admin-models-list">
            {models.map((model) => (
              <Card key={model.id} data-testid={`admin-model-${model.id}`}>
                <CardContent className="p-6">
                  <div className="flex gap-6">
                    <img
                      src={model.preview_image_url}
                      alt={model.name}
                      className="w-32 h-32 object-cover rounded-lg"
                      data-testid={`admin-model-image-${model.id}`}
                    />
                    <div className="flex-1">
                      <h3 className="text-xl font-bold mb-2" data-testid={`admin-model-name-${model.id}`}>{model.name}</h3>
                      <p className="text-gray-600 mb-2">{model.description}</p>
                      <div className="flex gap-4 text-sm">
                        <span><strong>Price:</strong> ${model.price}</span>
                        <span><strong>Category:</strong> {model.category}</span>
                      </div>
                      <div className="mt-4 space-y-2">
                        <div className="flex gap-2">
                          <label className="flex-1">
                            <span className="text-sm text-gray-600">Upload OBJ:</span>
                            <input
                              type="file"
                              accept=".obj"
                              onChange={(e) => {
                                const objFile = e.target.files[0];
                                if (objFile) handleUploadFiles(model.id, objFile, null);
                              }}
                              className="block w-full text-sm mt-1"
                              disabled={uploadingFiles}
                              data-testid={`upload-obj-${model.id}`}
                            />
                          </label>
                          <label className="flex-1">
                            <span className="text-sm text-gray-600">Upload FBX:</span>
                            <input
                              type="file"
                              accept=".fbx"
                              onChange={(e) => {
                                const fbxFile = e.target.files[0];
                                if (fbxFile) handleUploadFiles(model.id, null, fbxFile);
                              }}
                              className="block w-full text-sm mt-1"
                              disabled={uploadingFiles}
                              data-testid={`upload-fbx-${model.id}`}
                            />
                          </label>
                        </div>
                        {(model.obj_file_id || model.fbx_file_id) && (
                          <div className="flex gap-2 text-sm text-green-600">
                            {model.obj_file_id && <span>✓ OBJ uploaded</span>}
                            {model.fbx_file_id && <span>✓ FBX uploaded</span>}
                          </div>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(model.id)}
                      data-testid={`delete-model-${model.id}`}
                    >
                      <Trash2 className="h-5 w-5 text-red-500" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Login Page
const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await login(email, password);
      toast.success('Login successful!');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-600 via-teal-600 to-cyan-700 flex items-center justify-center p-4">
      <Card className="w-full max-w-md" data-testid="login-card">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <Package className="h-12 w-12 text-cyan-600" />
          </div>
          <CardTitle className="text-2xl text-center">Welcome Back</CardTitle>
          <CardDescription className="text-center">Login to your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="login-email-input"
              />
            </div>
            <div>
              <Label>Password</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="login-password-input"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-cyan-600 to-teal-600"
              disabled={loading}
              data-testid="login-submit-button"
            >
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center">
          <p className="text-sm text-gray-600">
            Don't have an account?{' '}
            <button
              onClick={() => navigate('/register')}
              className="text-cyan-600 hover:underline"
              data-testid="goto-register-link"
            >
              Register
            </button>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

// Register Page
const RegisterPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await register(email, password, role);
      toast.success('Registration successful!');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-600 via-teal-600 to-cyan-700 flex items-center justify-center p-4">
      <Card className="w-full max-w-md" data-testid="register-card">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <Package className="h-12 w-12 text-cyan-600" />
          </div>
          <CardTitle className="text-2xl text-center">Create Account</CardTitle>
          <CardDescription className="text-center">Register for 3D Market</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="register-email-input"
              />
            </div>
            <div>
              <Label>Password</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                data-testid="register-password-input"
              />
            </div>
            <div>
              <Label>Account Type</Label>
              <select
                className="w-full p-2 border rounded-md"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                data-testid="register-role-select"
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-cyan-600 to-teal-600"
              disabled={loading}
              data-testid="register-submit-button"
            >
              {loading ? 'Creating account...' : 'Register'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <button
              onClick={() => navigate('/login')}
              className="text-cyan-600 hover:underline"
              data-testid="goto-login-link"
            >
              Login
            </button>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};