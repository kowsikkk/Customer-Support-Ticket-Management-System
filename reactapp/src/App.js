import React from 'react';
import Login from './pages/Login';
import Register from './pages/Register';
import CustomerDashboard from './pages/CustomerDashboard';
import AgentDashboard from './pages/AgentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import KnowledgeBase from './pages/KnowledgeBase';
import CreateTicket from './pages/CreateTicket';
import TicketDetails from './pages/TicketDetails';
import UserManagement from './pages/UserManagement';
import { AuthProvider } from './context/AuthContext';
import { BackendReadinessProvider } from './context/BackendReadinessContext';
import BackendStatusBanner from './components/BackendStatusBanner';
import ProtectedRoute from './components/ProtectedRoute';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './App.css';

const App = () => {
    return (
        <BackendReadinessProvider>
            <AuthProvider>
                <BrowserRouter>
                    <BackendStatusBanner />
                    <Routes>
                        <Route path="/" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route
                            path="/customer-dashboard"
                            element={
                                <ProtectedRoute allowedRoles={['CUSTOMER']}>
                                    <CustomerDashboard />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/agent-dashboard"
                            element={
                                <ProtectedRoute allowedRoles={['AGENT', 'ADMIN']}>
                                    <AgentDashboard />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/admin-dashboard"
                            element={
                                <ProtectedRoute allowedRoles={['ADMIN']}>
                                    <AdminDashboard />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/knowledge-base"
                            element={
                                <ProtectedRoute>
                                    <KnowledgeBase />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/create-ticket"
                            element={
                                <ProtectedRoute allowedRoles={['CUSTOMER']}>
                                    <CreateTicket />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/ticket/:id"
                            element={
                                <ProtectedRoute>
                                    <TicketDetails />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/user-management"
                            element={
                                <ProtectedRoute allowedRoles={['ADMIN']}>
                                    <UserManagement />
                                </ProtectedRoute>
                            }
                        />
                    </Routes>
                </BrowserRouter>
            </AuthProvider>
        </BackendReadinessProvider>
    );
};

export default App;
