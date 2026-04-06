import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import RequireRole from './components/RequireRole.jsx';

// Storefront pages
import Home         from './pages/Home.jsx';
import Products     from './pages/Products.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart         from './pages/Cart.jsx';
import Checkout     from './pages/Checkout.jsx';
import Login        from './pages/Login.jsx';
import Register     from './pages/Register.jsx';
import MyOrders     from './pages/MyOrders.jsx';
import Article      from './pages/Article.jsx';

// Admin pages
import ProductsAdmin  from './pages/admin/ProductsAdmin.jsx';
import OrdersAdmin    from './pages/admin/OrdersAdmin.jsx';
import InventoryAdmin from './pages/admin/InventoryAdmin.jsx';
import CrmPage        from './pages/admin/CrmPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/"           element={<Home />} />
        <Route path="/products"   element={<Products />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/news/:id"   element={<Article />} />
        <Route path="/login"      element={<Login />} />
        <Route path="/register"   element={<Register />} />

        {/* Authenticated */}
        <Route path="/cart"    element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/account/orders" element={<MyOrders />} />

        {/* Admin — store_manager or developer */}
        <Route path="/admin/products" element={
          <RequireRole role="store_manager"><ProductsAdmin /></RequireRole>
        } />
        <Route path="/admin/orders" element={
          <RequireRole role="store_manager"><OrdersAdmin /></RequireRole>
        } />
        <Route path="/admin/inventory" element={
          <RequireRole role="store_manager"><InventoryAdmin /></RequireRole>
        } />
        <Route path="/admin/crm" element={
          <RequireRole role="store_manager"><CrmPage /></RequireRole>
        } />

        {/* 404 */}
        <Route path="*" element={
          <div className="flex-center" style={{ minHeight: 'calc(100vh - 68px)' }}>
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ fontSize: '6rem', color: 'var(--text-muted)' }}>404</h1>
              <p className="text-secondary mb-6">Page not found</p>
              <a href="/" className="btn btn-primary">Go home</a>
            </div>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  );
}
