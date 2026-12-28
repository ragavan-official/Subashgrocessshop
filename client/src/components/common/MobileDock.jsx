import { useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingCart, Truck, Package, User } from 'lucide-react';
import { Dock } from '../reactbits';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

export default function MobileDock() {
  const location = useLocation();
  const navigate = useNavigate();
  const { cart } = useCart();
  const { isAuthenticated } = useAuth();

  // Hide dock inside admin panel
  if (location.pathname.startsWith('/admin')) return null;

  const items = [
    {
      label: 'Home',
      icon: Home,
      active: location.pathname === '/',
      onClick: () => navigate('/'),
    },
    {
      label: 'Categories',
      icon: LayoutGrid,
      active: location.pathname.startsWith('/categories') || location.pathname.startsWith('/product'),
      onClick: () => navigate('/products'),
    },
    {
      label: 'Cart',
      icon: ShoppingCart,
      badge: cart.totalItems,
      active: location.pathname === '/cart' || location.pathname === '/checkout',
      onClick: () => navigate('/cart'),
    },
    {
      label: 'Track',
      icon: Truck,
      active: location.pathname.startsWith('/track'),
      onClick: () => navigate('/track'),
    },
    {
      label: 'Orders',
      icon: Package,
      active: location.pathname.startsWith('/orders'),
      onClick: () =>
        isAuthenticated
          ? navigate('/orders')
          : navigate('/login', { state: { from: '/orders' } }),
    },
    {
      label: 'Profile',
      icon: User,
      active: location.pathname === '/profile' || location.pathname === '/login',
      onClick: () =>
        isAuthenticated
          ? navigate('/profile')
          : navigate('/login', { state: { from: '/profile' } }),
    },
  ];

  return <Dock items={items} />;
}
