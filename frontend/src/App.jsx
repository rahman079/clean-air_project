import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';

import CitizenHome from './pages/citizen/CitizenHome';
import ComplaintForm from './pages/citizen/ComplaintForm';
import ComplaintHistory from './pages/citizen/ComplaintHistory';

import Dashboard from './pages/gov/Dashboard';
import Heatmap from './pages/gov/Heatmap';
import Analytics from './pages/gov/Analytics';
import AdminPanel from './pages/gov/AdminPanel';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/citizen" element={<ProtectedRoute allowedRoles={['citizen']}><CitizenHome /></ProtectedRoute>} />
          <Route path="/citizen/report" element={<ProtectedRoute allowedRoles={['citizen']}><ComplaintForm /></ProtectedRoute>} />
          <Route path="/citizen/history" element={<ProtectedRoute allowedRoles={['citizen']}><ComplaintHistory /></ProtectedRoute>} />

          <Route path="/gov/dashboard" element={<ProtectedRoute allowedRoles={['officer', 'admin']}><Dashboard /></ProtectedRoute>} />
          <Route path="/gov/heatmap" element={<ProtectedRoute allowedRoles={['officer', 'admin']}><Heatmap /></ProtectedRoute>} />
          <Route path="/gov/analytics" element={<ProtectedRoute allowedRoles={['officer', 'admin']}><Analytics /></ProtectedRoute>} />
          <Route path="/gov/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminPanel /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
