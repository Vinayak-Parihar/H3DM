import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import MenuPage from './pages/MenuPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import DashboardLayout from './layouts/DashboardLayout';
import OwnersPage from './pages/admin/OwnersPage';
import AddUserPage from './pages/admin/AddUserPage';
import HotelsPage from './pages/owner/HotelsPage';
import MenuItemsPage from './pages/owner/MenuItemsPage';
import StatsPage from './pages/owner/StatsPage';
import OrdersPage from './pages/owner/OrdersPage';

// model-viewer is ~1 MB: load it only on the AR page
const ARViewPage = lazy(() => import('./pages/ARViewPage'));

function App() {
  return (
    <>
      <Toaster position="top-right" />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/menu/:hotelSlug" element={<MenuPage />} />
          <Route path="/ar/:itemId" element={<ARViewPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route element={<DashboardLayout role="admin" />}>
            <Route path="/admin/owners" element={<OwnersPage />} />
            <Route path="/admin/users/new" element={<AddUserPage />} />
          </Route>

          <Route element={<DashboardLayout role="owner" />}>
            <Route path="/owner/hotels" element={<HotelsPage />} />
            <Route path="/owner/hotels/:hotelSlug/menu" element={<MenuItemsPage />} />
            <Route path="/owner/hotels/:hotelSlug/stats" element={<StatsPage />} />
            <Route path="/owner/hotels/:hotelSlug/orders" element={<OrdersPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
