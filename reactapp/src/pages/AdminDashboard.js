import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ticketService } from '../util/ticketService';
import { userService } from '../util/userService';
import DashboardLayout from '../components/DashboardLayout';

const AdminDashboard = () => {
    const [stats, setStats] = useState({
        totalTickets: 0,
        newTickets: 0,
        inProgress: 0,
        resolved: 0,
        closed: 0,
        totalUsers: 0,
        totalAgents: 0,
        totalCustomers: 0
    });
    const [recentTickets, setRecentTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const [ticketsData, usersData] = await Promise.all([
                ticketService.getAllTickets(),
                userService.getAllUsers()
            ]);

            // Calculate ticket stats
            const ticketStats = {
                totalTickets: ticketsData.length,
                newTickets: ticketsData.filter(t => t.status === 'New').length,
                inProgress: ticketsData.filter(t => t.status === 'In Progress').length,
                resolved: ticketsData.filter(t => t.status === 'Resolved').length,
                closed: ticketsData.filter(t => t.status === 'Closed').length,
                totalUsers: usersData.length,
                totalAgents: usersData.filter(u => u.role === 'AGENT').length,
                totalCustomers: usersData.filter(u => u.role === 'CUSTOMER').length
            };

            setStats(ticketStats);
            setRecentTickets(ticketsData.slice(0, 5));
        } catch (error) {
            setError('Failed to fetch dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'New': return 'status-new';
            case 'In Progress': return 'status-in-progress';
            case 'Resolved': return 'status-resolved';
            case 'Closed': return 'status-closed';
            default: return 'status-closed';
        }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="min-h-96 flex items-center justify-center">
                    <div className="text-center">
                        <div className="spinner h-12 w-12 mx-auto mb-4"></div>
                        <p className="text-gray-600 font-medium">Loading dashboard...</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-8">
                {/* Header */}
                <div className="professional-card p-8">
                    <div className="flex items-center space-x-4">
                        <div className="h-12 w-12 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center">
                            <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
                            <p className="text-gray-600 mt-1">Complete system overview and management</p>
                        </div>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="alert alert-error flex items-center space-x-3">
                        <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                        <span className="font-semibold">{error}</span>
                    </div>
                )}

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Total Tickets */}
                    <div className="professional-card p-6">
                        <div className="flex items-center">
                            <div className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Total Tickets</p>
                                <p className="text-3xl font-bold text-gray-900">{stats.totalTickets}</p>
                            </div>
                        </div>
                    </div>

                    {/* New Tickets */}
                    <div className="professional-card p-6">
                        <div className="flex items-center">
                            <div className="p-3 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">New Tickets</p>
                                <p className="text-3xl font-bold text-emerald-600">{stats.newTickets}</p>
                            </div>
                        </div>
                    </div>

                    {/* In Progress */}
                    <div className="professional-card p-6">
                        <div className="flex items-center">
                            <div className="p-3 bg-gradient-to-r from-amber-500 to-amber-600 rounded-xl">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">In Progress</p>
                                <p className="text-3xl font-bold text-amber-600">{stats.inProgress}</p>
                            </div>
                        </div>
                    </div>

                    {/* Total Users */}
                    <div className="professional-card p-6">
                        <div className="flex items-center">
                            <div className="p-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Total Users</p>
                                <p className="text-3xl font-bold text-purple-600">{stats.totalUsers}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Secondary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="professional-card p-6 text-center">
                        <div className="text-2xl font-bold text-gray-900">{stats.resolved}</div>
                        <div className="text-sm text-gray-600 font-medium">Resolved Tickets</div>
                    </div>
                    <div className="professional-card p-6 text-center">
                        <div className="text-2xl font-bold text-gray-900">{stats.closed}</div>
                        <div className="text-sm text-gray-600 font-medium">Closed Tickets</div>
                    </div>
                    <div className="professional-card p-6 text-center">
                        <div className="text-2xl font-bold text-gray-900">{stats.totalAgents}</div>
                        <div className="text-sm text-gray-600 font-medium">Support Agents</div>
                    </div>
                    <div className="professional-card p-6 text-center">
                        <div className="text-2xl font-bold text-gray-900">{stats.totalCustomers}</div>
                        <div className="text-sm text-gray-600 font-medium">Customers</div>
                    </div>
                </div>

                {/* Recent Tickets */}
                <div className="professional-card">
                    <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>Recent Tickets</span>
                            </h3>
                            <button
                                onClick={() => navigate('/agent-dashboard')}
                                className="btn-secondary btn-sm"
                            >
                                View All Tickets
                            </button>
                        </div>
                    </div>
                    
                    {recentTickets.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="mx-auto h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <p className="text-gray-500 font-medium">No tickets available</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-200">
                            {recentTickets.map((ticket) => (
                                <div key={ticket.id} className="p-6 hover:bg-gray-50 transition-colors duration-150">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-start space-x-4">
                                            <div className="flex-shrink-0">
                                                <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                                                    <span className="text-white text-sm font-bold">#{ticket.id}</span>
                                                </div>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-lg font-semibold text-gray-900 truncate">
                                                    {ticket.title}
                                                </h4>
                                                <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                                    <span>Customer: {ticket.customer?.email}</span>
                                                    <span>•</span>
                                                    <span>Created: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                                                    {ticket.category && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{ticket.category.name}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-3">
                                            <span className={`status-badge ${getStatusColor(ticket.status)}`}>
                                                {ticket.status}
                                            </span>
                                            <button
                                                onClick={() => navigate(`/ticket/${ticket.id}`)}
                                                className="btn-secondary btn-sm"
                                            >
                                                View
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="professional-card p-6 text-center">
                        <div className="mx-auto h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                            <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">User Management</h3>
                        <p className="text-gray-600 mb-4">Manage users, roles, and permissions</p>
                        <button
                            onClick={() => navigate('/user-management')}
                            className="btn-primary w-full"
                        >
                            Manage Users
                        </button>
                    </div>

                    <div className="professional-card p-6 text-center">
                        <div className="mx-auto h-12 w-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-4">
                            <svg className="h-6 w-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Knowledge Base</h3>
                        <p className="text-gray-600 mb-4">Manage articles and documentation</p>
                        <button
                            onClick={() => navigate('/knowledge-base')}
                            className="btn-primary w-full"
                        >
                            Manage Articles
                        </button>
                    </div>

                    <div className="professional-card p-6 text-center">
                        <div className="mx-auto h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                            <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">All Tickets</h3>
                        <p className="text-gray-600 mb-4">View and manage all support tickets</p>
                        <button
                            onClick={() => navigate('/agent-dashboard')}
                            className="btn-primary w-full"
                        >
                            View All Tickets
                        </button>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default AdminDashboard;