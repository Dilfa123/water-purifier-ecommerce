import { onAuthStateChanged } from 'firebase/auth';
import React, { useEffect, useState } from 'react';
import { auth } from './config/firebase';
import { CategoriesPage } from './pages/CategoriesPage';
import { CustomersPage } from './pages/CustomersPage';
import { DealersPage } from './pages/DealersPage';
import { LoginPage } from './pages/LoginPage';
import { OrdersPage } from './pages/OrdersPage';
import { OverviewPage } from './pages/OverviewPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { ProductsPage } from './pages/ProductsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ServicesPage } from './pages/ServicesPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  AdminDataState,
  logoutAdmin,
  subscribeCollection,
  verifyAdminUser,
} from './services/adminService';
import {
  Category,
  DealerApplication,
  OrderRecord,
  PaymentRecord,
  Product,
  ServiceRequestRecord,
  UserRecord,
} from './types';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard Overview' },
  { id: 'products', label: 'Product Management' },
  { id: 'categories', label: 'Category Management' },
  { id: 'orders', label: 'Order Management' },
  { id: 'customers', label: 'Customer Management' },
  { id: 'dealers', label: 'Dealer Management' },
  { id: 'services', label: 'Service Management' },
  { id: 'payments', label: 'Payment Management' },
  { id: 'reports', label: 'Reports & Analytics' },
  { id: 'settings', label: 'Settings' },
] as const;

export function App() {
  const [adminUser, setAdminUser] = useState<UserRecord | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activePage, setActivePage] = useState<string>('overview');
  const [data, setData] = useState<AdminDataState>({
    orders: [],
    products: [],
    categories: [],
    users: [],
    dealers: [],
    services: [],
    payments: [],
  });

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAdminUser(null);
        setCheckingAuth(false);
        return;
      }
      const verified = await verifyAdminUser(user.uid).catch(() => null);
      setAdminUser(verified);
      setCheckingAuth(false);
    });
  }, []);

  useEffect(() => {
    if (!adminUser) return;

    const unsubs = [
      subscribeCollection<OrderRecord>('orders', (orders) =>
        setData((d) => ({ ...d, orders }))
      ),
      subscribeCollection<Product>('products', (products) =>
        setData((d) => ({ ...d, products }))
      ),
      subscribeCollection<Category>('categories', (categories) =>
        setData((d) => ({ ...d, categories }))
      ),
      subscribeCollection<UserRecord>('users', (users) =>
        setData((d) => ({ ...d, users }))
      ),
      subscribeCollection<DealerApplication>('dealerApplications', (dealers) =>
        setData((d) => ({ ...d, dealers }))
      ),
      subscribeCollection<ServiceRequestRecord>('serviceRequests', (services) =>
        setData((d) => ({ ...d, services }))
      ),
      subscribeCollection<PaymentRecord>('payments', (payments) =>
        setData((d) => ({ ...d, payments }))
      ),
    ];

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [adminUser]);

  if (checkingAuth) {
    return (
      <div className="login-shell">
        <div className="login-card" style={{ textAlign: 'center' }}>
          Checking Administrator Session...
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return <LoginPage onSuccess={setAdminUser} />;
  }

  const pageTitle =
    NAV_ITEMS.find((n) => n.id === activePage)?.label ?? 'Dashboard';

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-eyebrow">Califnco Admin</div>
          <div className="brand-title">Water Purifiers</div>
        </div>

        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`nav-btn ${activePage === item.id ? 'active' : ''}`}
            onClick={() => setActivePage(item.id)}
          >
            {item.label}
          </button>
        ))}

        <div className="sidebar-footer">
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            {adminUser.name} ({adminUser.email})
          </div>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => void logoutAdmin()}
          >
            Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <h1 className="topbar-title">{pageTitle}</h1>
          <div className="topbar-meta">
            <span className="badge badge-success">Firestore Real-Time Sync</span>
            <span>Project: water-purifier-ecommerce-da98e</span>
          </div>
        </header>

        <main className="content">
          {activePage === 'overview' && (
            <OverviewPage data={data} onNavigate={setActivePage} />
          )}
          {activePage === 'products' && (
            <ProductsPage products={data.products} categories={data.categories} />
          )}
          {activePage === 'categories' && (
            <CategoriesPage categories={data.categories} products={data.products} />
          )}
          {activePage === 'orders' && <OrdersPage orders={data.orders} />}
          {activePage === 'customers' && (
            <CustomersPage users={data.users} orders={data.orders} />
          )}
          {activePage === 'dealers' && (
            <DealersPage
              dealers={data.dealers}
              users={data.users}
              orders={data.orders}
            />
          )}
          {activePage === 'services' && (
            <ServicesPage services={data.services} />
          )}
          {activePage === 'payments' && (
            <PaymentsPage payments={data.payments} />
          )}
          {activePage === 'reports' && <ReportsPage data={data} />}
          {activePage === 'settings' && <SettingsPage />}
        </main>
      </div>
    </div>
  );
}

export default App;
