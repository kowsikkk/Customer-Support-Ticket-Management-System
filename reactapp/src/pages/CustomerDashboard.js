import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ticketService } from '../util/ticketService';
import { useBackendReadiness } from '../context/BackendReadinessContext';
import { getErrorMessage } from '../util/errorMessages';
import DashboardLayout from '../components/DashboardLayout';
import RoleBasedAccess from '../components/RoleBasedAccess';
import BackendWaitState from '../components/BackendWaitState';

const CustomerDashboard = () => {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [error, setError] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [ticketsPerPage, setTicketsPerPage] = useState(5);
    const [actionInFlightId, setActionInFlightId] = useState(null);
    const fetchingRef = useRef(false);
    const { isReady } = useBackendReadiness();
    const navigate = useNavigate();

    const fetchTickets = useCallback(async () => {
        if (!isReady || fetchingRef.current) return;
        fetchingRef.current = true;
        setLoading(true);
        setError('');
        try {
            const data = await ticketService.getMyTickets();
            setTickets(data);
            setHasLoaded(true);
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to fetch tickets'));
        } finally {
            setLoading(false);
            fetchingRef.current = false;
        }
    }, [isReady]);

    useEffect(() => {
        if (isReady) {
            fetchTickets();
        }
    }, [isReady, fetchTickets]);

    const handleReopenTicket = async (ticketId) => {
        if (!isReady || actionInFlightId !== null) return;
        setActionInFlightId(ticketId);
        setError('');
        try {
            await ticketService.updateTicketStatus(ticketId, { status: 'In Progress' });
            await fetchTickets();
            alert('Ticket has been reopened and status changed to In Progress.');
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to reopen ticket'));
        } finally {
            setActionInFlightId(null);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'New':
                return 'status-new';
            case 'In Progress':
                return 'status-in-progress';
            case 'Resolved':
                return 'status-resolved';
            case 'Closed':
                return 'status-closed';
            default:
                return 'status-closed';
        }
    };

    const renderHeader = () => (
        <div className="professional-card p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
                <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent mb-2">
                        My Support Tickets
                    </h1>
                    <p className="text-slate-600">Track and manage your support requests</p>
                </div>
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                    <Link
                        to="/knowledge-base"
                        className="btn-secondary btn-sm flex items-center space-x-2"
                    >
                        <span>Knowledge Base</span>
                    </Link>
                    <Link
                        to="/create-ticket"
                        className="btn-primary btn-sm flex items-center space-x-2"
                    >
                        <span>Create New Ticket</span>
                    </Link>
                </div>
            </div>
        </div>
    );

    if (!isReady && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="space-y-8">
                    {renderHeader()}
                    <BackendWaitState resourceLabel="tickets" />
                </div>
            </DashboardLayout>
        );
    }

    if (loading && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="min-h-screen flex items-center justify-center">
                    <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-primary-600"></div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-8">
                {renderHeader()}

                {/* Error Message */}
                {error && (
                    <div className="mb-6 bg-red-50 border border-red-400 text-red-800 px-6 py-4 rounded-md shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center space-x-3">
                            <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="font-semibold">{error}</span>
                        </div>
                        {isReady && (
                            <button
                                type="button"
                                onClick={fetchTickets}
                                className="btn-secondary btn-sm flex-shrink-0"
                            >
                                Retry
                            </button>
                        )}
                    </div>
                )}

                {/* Tickets Section */}
                {!isReady ? (
                    <BackendWaitState resourceLabel="tickets" />
                ) : !hasLoaded && error ? null : (
                    <div className="professional-card">
                        {tickets.length === 0 ? (
                            <div className="text-center py-16">
                                <div className="mx-auto h-24 w-24 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-full flex items-center justify-center mb-6">
                                </div>
                                <h3 className="text-xl font-semibold text-gray-900 mb-2">No tickets yet</h3>
                                <p className="text-gray-600 mb-6">You haven't created any support tickets yet. Get started by creating your first ticket.</p>
                                <Link
                                    to="/create-ticket"
                                    className="btn-primary btn-lg"
                                >
                                    Create Your First Ticket
                                </Link>
                            </div>
                        ) : (
                            <div>
                                <div className="px-4 sm:px-6 py-4 border-b border-gray-200 flex flex-wrap justify-between items-center gap-3">
                                    <h3 className="text-lg font-semibold text-gray-900 m-0">Your Tickets ({tickets.length})</h3>
                                    <select
                                        value={ticketsPerPage}
                                        onChange={(e) => {
                                            setTicketsPerPage(Number(e.target.value));
                                            setCurrentPage(1);
                                        }}
                                        className="text-sm border border-gray-300 rounded-md px-3 py-1 w-auto"
                                    >
                                        <option value={5}>5 per page</option>
                                        <option value={10}>10 per page</option>
                                        <option value={20}>20 per page</option>
                                    </select>
                                </div>
                                <div className="divide-y divide-gray-200">
                                    {tickets
                                        .slice((currentPage - 1) * ticketsPerPage, currentPage * ticketsPerPage)
                                        .map((ticket) => (
                                        <div key={ticket.id} className="p-4 sm:p-6">
                                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3">
                                                        <h4 className="text-base sm:text-lg font-semibold text-gray-900 break-words text-left m-0">
                                                            {ticket.title}
                                                        </h4>
                                                        <span className={`status-badge whitespace-nowrap ${getStatusColor(ticket.status)}`}>
                                                            {ticket.status}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-gray-500 mb-3">
                                                        <div className="flex items-center space-x-1">
                                                            <span>ID: #{ticket.id}</span>
                                                        </div>
                                                        <div className="flex items-center space-x-1">
                                                            <span>Created: {new Date(ticket.createdAt).toLocaleDateString()}</span>
                                                        </div>
                                                        {ticket.category && (
                                                            <div className="flex items-center space-x-1">
                                                                <span>{ticket.category.name}</span>
                                                            </div>
                                                        )}
                                                        {ticket.assignedAgent && (
                                                            <div className="flex items-center space-x-1 break-all sm:break-normal">
                                                                <span>Agent: {ticket.assignedAgent.name || ticket.assignedAgent.email}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <p className="text-gray-600 text-sm line-clamp-2 text-left m-0">
                                                        {ticket.description}
                                                    </p>
                                                </div>
                                                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-shrink-0">
                                                    {ticket.status === 'Resolved' && (
                                                        <RoleBasedAccess allowedRoles={['CUSTOMER']}>
                                                            <button
                                                                onClick={() => handleReopenTicket(ticket.id)}
                                                                disabled={!isReady || actionInFlightId !== null}
                                                                className="btn-secondary btn-sm whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                {actionInFlightId === ticket.id ? 'Reopening...' : 'Reopen'}
                                                            </button>
                                                        </RoleBasedAccess>
                                                    )}
                                                    <button
                                                        onClick={() => navigate(`/ticket/${ticket.id}`)}
                                                        className="btn-primary btn-sm whitespace-nowrap"
                                                    >
                                                        View Details
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {Math.ceil(tickets.length / ticketsPerPage) > 1 && (
                                    <div className="px-4 sm:px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                                        <div className="text-sm text-gray-700 text-center sm:text-left">
                                            Showing {((currentPage - 1) * ticketsPerPage) + 1} to {Math.min(currentPage * ticketsPerPage, tickets.length)} of {tickets.length} tickets
                                        </div>
                                        <div className="flex flex-wrap justify-center gap-2">
                                            <button
                                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                                disabled={currentPage === 1}
                                                className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                            >
                                                Previous
                                            </button>
                                            {Array.from({ length: Math.ceil(tickets.length / ticketsPerPage) }, (_, i) => i + 1).map(page => (
                                                <button
                                                    key={page}
                                                    onClick={() => setCurrentPage(page)}
                                                    className={`px-3 py-1 text-sm border rounded-md ${
                                                        currentPage === page
                                                            ? 'bg-primary-600 text-white border-primary-600'
                                                            : 'border-gray-300 hover:bg-gray-50'
                                                    }`}
                                                >
                                                    {page}
                                                </button>
                                            ))}
                                            <button
                                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(tickets.length / ticketsPerPage)))}
                                                disabled={currentPage === Math.ceil(tickets.length / ticketsPerPage)}
                                                className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default CustomerDashboard;
