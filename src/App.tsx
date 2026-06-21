import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { CartProvider } from './contexts/CartContext';
import { SettingsProvider } from './contexts/SettingsContext';
import Header from './components/customer/Header';
import Footer from './components/customer/Footer';
import AdminLayout from './components/admin/AdminLayout';

// Customer Pages
import Home from './pages/customer/Home';
import Products from './pages/customer/Products';
import ProductDetail from './pages/customer/ProductDetail';
import Cart from './pages/customer/Cart';
import Checkout from './pages/customer/Checkout';
import CategoryPage from './pages/customer/CategoryPage';
import CmsPage from './pages/customer/CmsPage';

// Admin Pages
import AdminLogin from './pages/admin/Login';
import Dashboard from './pages/admin/Dashboard';
import AdminProducts from './pages/admin/Products';
import AdminCategories from './pages/admin/Categories';
import AdminOrders from './pages/admin/Orders';
import AdminBanners from './pages/admin/Banners';
import AdminPages from './pages/admin/Pages';
import AdminSettings from './pages/admin/Settings';
import AdminPaymentSettings from './pages/admin/PaymentSettings';
import { isAdminLoggedIn } from './lib/api';

function CustomerLayout() {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function AdminRoute() {
  if (!isAdminLoggedIn()) {
    return <Navigate to="/admin/login" replace />;
  }
  return <AdminLayout><Outlet /></AdminLayout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <CartProvider>
          <Routes>
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/urunler" element={<Products />} />
              <Route path="/urun/:slug" element={<ProductDetail />} />
              <Route path="/kategori/:slug" element={<CategoryPage />} />
              <Route path="/sepet" element={<Cart />} />
              <Route path="/odeme" element={<Checkout />} />
              <Route path="/sayfa/:slug" element={<CmsPage />} />
            </Route>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<Dashboard />} />
              <Route path="/admin/urunler" element={<AdminProducts />} />
              <Route path="/admin/kategoriler" element={<AdminCategories />} />
              <Route path="/admin/siparisler" element={<AdminOrders />} />
              <Route path="/admin/bannerler" element={<AdminBanners />} />
              <Route path="/admin/sayfalar" element={<AdminPages />} />
              <Route path="/admin/ayarlar" element={<AdminSettings />} />
              <Route path="/admin/odeme-ayarlari" element={<AdminPaymentSettings />} />
            </Route>
          </Routes>
        </CartProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}