import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DashboardLayout = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [location.pathname]);

    const handleLogout = () => {
        setMobileMenuOpen(false);
        logout();
        navigate('/');
    };

    const getRoleLabel = () => {
        if (user?.role === 'CUSTOMER') return '👤 Customer';
        if (user?.role === 'AGENT') return '👨‍💼 Agent';
        if (user?.role === 'ADMIN') return '🔑 Admin';
        return '';
    };

    const getNavLinks = () => {
        const baseLinks = [
            { to: '/knowledge-base', label: '📚 Knowledge Base', roles: ['CUSTOMER', 'AGENT', 'ADMIN'] },
        ];

        if (user?.role === 'CUSTOMER') {
            return [
                { to: '/customer-dashboard', label: '🏠 My Dashboard', roles: ['CUSTOMER'] },
                { to: '/create-ticket', label: '🎫 Create Ticket', roles: ['CUSTOMER'] },
                ...baseLinks,
            ];
        } else if (user?.role === 'AGENT') {
            return [
                { to: '/agent-dashboard', label: '📊 Agent Dashboard', roles: ['AGENT'] },
                ...baseLinks,
            ];
        } else if (user?.role === 'ADMIN') {
            return [
                { to: '/admin-dashboard', label: '🔧 Admin Dashboard', roles: ['ADMIN'] },
                { to: '/agent-dashboard', label: '🎫 All Tickets', roles: ['ADMIN'] },
                { to: '/user-management', label: '👥 Users', roles: ['ADMIN'] },
                ...baseLinks,
            ];
        }
        return baseLinks;
    };

    const navLinks = getNavLinks();

    return (
        <div className="min-h-screen dashboard-background overflow-x-clip">
            <header className="bg-white/85 backdrop-blur-lg shadow-soft border-b border-primary-200/30 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16 gap-2 min-w-0">
                        <div className="flex items-center gap-3 lg:gap-6 min-w-0 flex-1">
                            <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
                                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-400 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <span className="text-white font-bold text-sm">✨</span>
                                </div>
                                <span className="text-base sm:text-xl font-bold bg-gradient-to-r from-primary-600 via-secondary-600 to-accent-600 bg-clip-text text-transparent whitespace-nowrap">
                                    CustomerSupport
                                </span>
                            </div>
                            <nav className="hidden lg:flex items-center space-x-1 min-w-0" aria-label="Primary navigation">
                                {navLinks.map((link) => (
                                    <Link
                                        key={link.to}
                                        to={link.to}
                                        className={`nav-link whitespace-nowrap px-3 py-2 text-sm ${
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

                        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                            <div className="hidden lg:flex items-center space-x-2 bg-gradient-to-r from-primary-50 to-secondary-50 rounded-xl px-3 py-1.5 border border-primary-200/50 max-w-[200px] xl:max-w-[260px] min-w-0">
                                <div className="h-7 w-7 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center flex-shrink-0">
                                    <span className="text-xs font-semibold text-white">
                                        {user?.email?.charAt(0).toUpperCase()}
                                    </span>
                                </div>
                                <div className="min-w-0 text-left">
                                    <p className="m-0 text-left text-xs font-medium text-slate-900 truncate" title={user?.email}>
                                        {user?.email}
                                    </p>
                                    <p className="m-0 text-left text-xs text-primary-600 font-medium whitespace-nowrap">
                                        {getRoleLabel()}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleLogout}
                                className="hidden sm:inline-flex btn-danger btn-sm items-center gap-1.5 whitespace-nowrap flex-shrink-0 px-3 py-1.5"
                            >
                                <span aria-hidden="true">🚪</span>
                                <span>Logout</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen((open) => !open)}
                                aria-label="Toggle navigation menu"
                                aria-expanded={mobileMenuOpen}
                                aria-controls="mobile-navigation-menu"
                                className="lg:hidden inline-flex items-center justify-center p-2 rounded-lg text-gray-700 border border-primary-200 bg-white hover:bg-primary-50 focus:outline-none focus:ring-2 focus:ring-primary-500 flex-shrink-0"
                            >
                                {mobileMenuOpen ? (
                                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                ) : (
                                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <div
                        id="mobile-navigation-menu"
                        className="lg:hidden border-t border-primary-100 bg-white px-3 pt-3 pb-4 shadow-md"
                    >
                        <div className="flex items-center gap-3 bg-primary-50 rounded-xl px-3 py-2.5 border border-primary-200/50 mb-3 min-w-0">
                            <div className="h-8 w-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-xs font-semibold text-white">
                                    {user?.email?.charAt(0).toUpperCase()}
                                </span>
                            </div>
                            <div className="min-w-0 flex-1 text-left">
                                <p className="m-0 text-left text-sm font-medium text-slate-900 truncate">
                                    {user?.email}
                                </p>
                                <p className="m-0 text-left text-xs text-primary-600 font-medium">
                                    {getRoleLabel()}
                                </p>
                            </div>
                        </div>

                        <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.to}
                                    to={link.to}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`nav-link w-full text-left ${
                                        location.pathname === link.to
                                            ? 'nav-link-active'
                                            : 'nav-link-inactive hover:bg-primary-50'
                                    }`}
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </nav>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="sm:hidden mt-3 w-full btn-danger btn-sm flex items-center justify-center gap-2"
                        >
                            <span aria-hidden="true">🚪</span>
                            <span>Logout</span>
                        </button>
                    </div>
                )}
            </header>

            <main className="flex-grow py-5 sm:py-8">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-w-0">
                    <div className="fade-in min-w-0">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default DashboardLayout;
