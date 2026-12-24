import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DashboardLayout = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const getNavLinks = () => {
        const baseLinks = [
            { to: '/knowledge-base', label: '📚 Knowledge Base', roles: ['CUSTOMER', 'AGENT', 'ADMIN'] }
        ];

        if (user?.role === 'CUSTOMER') {
            return [
                { to: '/customer-dashboard', label: '🏠 My Dashboard', roles: ['CUSTOMER'] },
                { to: '/create-ticket', label: '🎫 Create Ticket', roles: ['CUSTOMER'] },
                ...baseLinks
            ];
        } else if (user?.role === 'AGENT') {
            return [
                { to: '/agent-dashboard', label: '📊 Agent Dashboard', roles: ['AGENT'] },
                ...baseLinks
            ];
        } else if (user?.role === 'ADMIN') {
            return [
                { to: '/admin-dashboard', label: '🔧 Admin Dashboard', roles: ['ADMIN'] },
                { to: '/agent-dashboard', label: '🎫 All Tickets', roles: ['ADMIN'] },
                { to: '/user-management', label: '👥 Users', roles: ['ADMIN'] },
                ...baseLinks
            ];
        }
        return baseLinks;
    };

    return (
        <div className="min-h-screen dashboard-background">
            <header className="bg-white/85 backdrop-blur-lg shadow-soft border-b border-primary-200/30 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center space-x-8">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-400 rounded-lg flex items-center justify-center">
                                    <span className="text-white font-bold text-sm">✨</span>
                                </div>
                                <span className="text-xl font-bold bg-gradient-to-r from-primary-600 via-secondary-600 to-accent-600 bg-clip-text text-transparent">
                                    CustomerSupport
                                </span>
                            </div>
                            <nav className="hidden md:flex space-x-1">
                                {getNavLinks().map((link) => (
                                    <Link
                                        key={link.to}
                                        to={link.to}
                                        className={`nav-link ${
                                            location.pathname === link.to
                                                ? 'nav-link-active'
                                                : 'nav-link-inactive'
                                        }`}
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                            </nav>
                        </div>
                        <div className="flex items-center space-x-4">
                            <div className="hidden sm:flex items-center space-x-3 bg-gradient-to-r from-primary-50 to-secondary-50 rounded-xl px-4 py-2 border border-primary-200/50">
                                <div className="flex items-center space-x-2">
                                    <div className="h-8 w-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center">
                                        <span className="text-xs font-semibold text-white">
                                            {user?.email?.charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">{user?.email}</p>
                                        <p className="text-xs text-primary-600 font-medium">
                                            {user?.role === 'CUSTOMER' && '👤 Customer'}
                                            {user?.role === 'AGENT' && '👨‍💼 Agent'}
                                            {user?.role === 'ADMIN' && '🔑 Admin'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="btn-danger btn-sm flex items-center space-x-2"
                            >
                                <span>🚪</span>
                                <span>Logout</span>
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            <main className="flex-grow py-8">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="fade-in">
                        {children}
                    </div>
                </div>
            </main>

        </div>
    );
};

export default DashboardLayout;