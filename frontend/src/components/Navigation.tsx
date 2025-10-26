'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, Package, LogOut, Menu, X, User } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

interface NavigationProps {
  cart?: any[];
}

export default function Navigation({ cart = [] }: NavigationProps) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetchUser();
  }, [pathname]);

  const fetchUser = async () => {
    try {
      const response = await axios.get('/api/auth/me');
      setUser(response.data);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post('/api/auth/logout');
      setUser(null);
      toast.success('Logged out successfully');
      router.push('/login');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  return (
    <nav className="sticky top-0 z-50 glass border-b border-cyan-100/50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/marketplace" className="flex items-center space-x-3 group">
            <div className="relative">
              <Package className="h-9 w-9 text-cyan-600 group-hover:scale-110 transition-transform" />
              <div className="absolute inset-0 bg-cyan-400 blur-xl opacity-0 group-hover:opacity-30 transition-opacity"></div>
            </div>
            <span className="text-2xl font-bold gradient-text" style={{ fontFamily: 'Playfair Display, serif' }}>
              3D Nexus
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-6">
            {!loading && (
              user ? (
                <>
                  <Link
                    href="/marketplace"
                    className="text-gray-700 hover:text-cyan-600 transition-colors font-medium"
                    data-testid="nav-marketplace-link"
                  >
                    Marketplace
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      href="/admin"
                      className="text-gray-700 hover:text-cyan-600 transition-colors font-medium"
                      data-testid="nav-admin-link"
                    >
                      Admin
                    </Link>
                  )}
                  <Link
                    href="/purchases"
                    className="text-gray-700 hover:text-cyan-600 transition-colors font-medium"
                    data-testid="nav-purchases-link"
                  >
                    My Purchases
                  </Link>
                  <Link href="/cart">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="relative"
                      data-testid="cart-button"
                    >
                      <ShoppingCart className="h-5 w-5" />
                      {cart.length > 0 && (
                        <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0" data-testid="cart-count">
                          {cart.length}
                        </Badge>
                      )}
                    </Button>
                  </Link>
                  <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="logout-button">
                    <LogOut className="h-5 w-5" />
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost" data-testid="login-button">Login</Button>
                  </Link>
                  <Link href="/register">
                    <Button data-testid="register-button">Get Started</Button>
                  </Link>
                </>
              )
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
        <div className="md:hidden border-t border-cyan-100 glass" data-testid="mobile-menu">
          <div className="px-4 py-4 space-y-3">
            {user ? (
              <>
                <Link href="/marketplace" className="block text-gray-700 hover:text-cyan-600" onClick={() => setMobileMenuOpen(false)}>
                  Marketplace
                </Link>
                {user.role === 'admin' && (
                  <Link href="/admin" className="block text-gray-700 hover:text-cyan-600" onClick={() => setMobileMenuOpen(false)}>
                    Admin
                  </Link>
                )}
                <Link href="/purchases" className="block text-gray-700 hover:text-cyan-600" onClick={() => setMobileMenuOpen(false)}>
                  My Purchases
                </Link>
                <Link href="/cart" className="block text-gray-700 hover:text-cyan-600" onClick={() => setMobileMenuOpen(false)}>
                  Cart ({cart.length})
                </Link>
                <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="block w-full text-left text-gray-700 hover:text-cyan-600">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="ghost" className="w-full">Login</Button>
                </Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}