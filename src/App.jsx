import React, { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from '@/pages/Home';
import Fridge from '@/pages/Fridge';
import Family from '@/pages/Family';
import Settings from '@/pages/Settings';
import Account from '@/pages/Account';
import AddItemsMenu from '@/pages/AddItemsMenu';
import ManualEntry from '@/pages/ManualEntry';
import FoodCalendar from '@/pages/FoodCalendar';
import ReceiptImport from '@/pages/ReceiptImport';
import Login from '@/pages/Login';
import JoinFamily from '@/pages/JoinFamily';
import ExpiryNotifications from '@/components/ExpiryNotifications';
import { hasFirebase } from '@/lib/firebase';
import { registerServiceWorker } from '@/lib/notifications';

export default function App() {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return (
    <>
      <ExpiryNotifications />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/fridge" element={<Fridge />} />
        <Route path="/family" element={<Family />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/account" element={<Account />} />
        <Route path="/add-items-menu" element={<AddItemsMenu />} />
        <Route path="/manual-entry" element={<ManualEntry />} />
        <Route path="/receipt-import" element={<ReceiptImport />} />
        <Route path="/food-calendar" element={<FoodCalendar />} />
        {hasFirebase && (
          <>
            <Route path="/login" element={<Login />} />
            <Route path="/join/:code" element={<JoinFamily />} />
          </>
        )}
      </Routes>
    </>
  );
}
