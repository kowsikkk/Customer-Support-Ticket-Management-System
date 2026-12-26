import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBackendReadiness } from '../context/BackendReadinessContext';
import { ticketService } from '../util/ticketService';
import { getErrorMessage } from '../util/errorMessages';
import DashboardLayout from '../components/DashboardLayout';
import RoleBasedAccess from '../components/RoleBasedAccess';
import BackendWaitState from '../components/BackendWaitState';

// Reusable Ticket Table Component
const TicketTable = ({
    tickets,
    onAssign,
    onStatusUpdate,
    onUnassign,
    navigate,
    showAssignButton,
    isReady,
    actionTicketId,
}) => {
    const busy = !isReady || actionTicketId !== null;
    return (
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="table-header">Ticket Details</th>
                        <th className="table-header">Status</th>
                        <th className="table-header">Priority</th>
                        <th className="table-header">Customer</th>
                        <th className="table-header">Created</th>
                        <th className="table-header">Actions</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {tickets.map((ticket) => (
                        <tr key={ticket.id} className="table-row">
                            <td className="table-cell">
                                <div className="flex items-start space-x-3">
                                    <div className="flex-shrink-0">
                                        <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                                            <span className="text-white text-sm font-bold">#{ticket.id}</span>
                                        </div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 truncate max-w-xs">
                                            {ticket.title}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {ticket.category?.name || 'Uncategorized'}
                                        </p>
                                    </div>
                                </div>
                            </td>
                            <td className="table-cell">
                                <span className={`status-badge ${
                                    ticket.status === 'New' ? 'status-new' :
                                    ticket.status === 'In Progress' ? 'status-in-progress' :
                                    ticket.status === 'Resolved' ? 'status-resolved' :
                                    'status-closed'
                                }`}>
                                    {ticket.status}
                                </span>
                            </td>
                            <td className="table-cell">
                                <span className={`status-badge ${
                                    ticket.priority?.name === 'High' ? 'priority-high' :
                                    ticket.priority?.name === 'Medium' ? 'priority-medium' :
                                    'priority-low'
                                }`}>
                                    {ticket.priority?.name || 'N/A'}
                                </span>
                            </td>
                            <td className="table-cell">
                                <div className="flex items-center space-x-2">
                                    <div className="h-6 w-6 bg-gray-300 rounded-full flex items-center justify-center">
                                        <span className="text-xs font-semibold text-gray-600">
                                            {(ticket.customer?.name || ticket.customer?.email || 'U').charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <span className="text-sm text-gray-900">
                                        {ticket.customer?.name || ticket.customer?.email || 'Unknown'}
                                    </span>
                                </div>
                            </td>
                            <td className="table-cell">
                                <div className="text-sm text-gray-900">
                                    {new Date(ticket.createdAt).toLocaleDateString()}
                                </div>
                                <div className="text-xs text-gray-500">
                                    {new Date(ticket.createdAt).toLocaleTimeString()}
                                </div>
                            </td>
                            <td className="table-cell">
                                <div className="flex items-center space-x-2">
                                    <RoleBasedAccess allowedRoles={['AGENT', 'ADMIN']}>
                                        {showAssignButton && (
                                            <button
                                                onClick={() => onAssign(ticket.id)}
                                                disabled={busy}
                                                className="btn-primary btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {actionTicketId === ticket.id ? 'Assigning...' : 'Assign to Me'}
                                            </button>
                                        )}
                                        {!showAssignButton && ticket.status !== 'Resolved' && ticket.status !== 'Closed' && (
                                            <>
                                                <button
                                                    onClick={() => onStatusUpdate(ticket.id, 'Resolved')}
                                                    disabled={busy}
                                                    className="btn-success btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    Mark Resolved
                                                </button>
                                                <button
                                                    onClick={() => onUnassign(ticket.id)}
                                                    disabled={busy}
                                                    className="bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg px-3 py-1.5 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    Unassign
                                                </button>
                                            </>
                                        )}
                                    </RoleBasedAccess>
                                    <button
                                        onClick={() => navigate(`/ticket/${ticket.id}`)}
                                        className="btn-secondary btn-sm"
                                    >
                                        View
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

const AgentDashboard = () => {
    const [tickets, setTickets] = useState([]);
    const [myTickets, setMyTickets] = useState([]);
    const [unassignedTickets, setUnassignedTickets] = useState([]);
    const [otherAssignedTickets, setOtherAssignedTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [error, setError] = useState('');
    const [actionTicketId, setActionTicketId] = useState(null);
    const [myTicketsSearch, setMyTicketsSearch] = useState('');
    const [unassignedSearch, setUnassignedSearch] = useState('');
    const [otherAssignedSearch, setOtherAssignedSearch] = useState('');
    const fetchingRef = useRef(false);
    const { user, loading: authLoading } = useAuth();
    const { isReady } = useBackendReadiness();
    const navigate = useNavigate();

    const fetchData = useCallback(async () => {
        if (!isReady || fetchingRef.current) return;
        fetchingRef.current = true;
        setLoading(true);
        setError('');
        try {
            const ticketsData = await ticketService.getAllTickets();
            setTickets(ticketsData);
            setHasLoaded(true);
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to fetch data'));
        } finally {
            setLoading(false);
            fetchingRef.current = false;
        }
    }, [isReady]);

    useEffect(() => {
        if (!authLoading && user && user.id && isReady) {
            fetchData();
        }
    }, [user, authLoading, isReady, fetchData]);

    useEffect(() => {
        if (user && user.id) {
            const assigned = tickets.filter(ticket => ticket.assignedAgent?.id === user.id);
            const unassigned = tickets.filter(ticket => !ticket.assignedAgent);
            const otherAssigned = tickets.filter(
                ticket => ticket.assignedAgent && ticket.assignedAgent.id !== user.id
            );

            setMyTickets(assigned);
            setUnassignedTickets(unassigned);
            setOtherAssignedTickets(otherAssigned);
        }
    }, [tickets, user]);

    const filterMyTickets = (ticketList) => {
        if (!myTicketsSearch) return ticketList;
        return ticketList.filter(ticket =>
            ticket.title.toLowerCase().includes(myTicketsSearch.toLowerCase()) ||
            ticket.description.toLowerCase().includes(myTicketsSearch.toLowerCase())
        );
    };

    const filterUnassignedTickets = (ticketList) => {
        if (!unassignedSearch) return ticketList;
        return ticketList.filter(ticket =>
            ticket.title.toLowerCase().includes(unassignedSearch.toLowerCase()) ||
            ticket.description.toLowerCase().includes(unassignedSearch.toLowerCase())
        );
    };

    const filterOtherAssignedTickets = (ticketList) => {
        if (!otherAssignedSearch) return ticketList;
        return ticketList.filter(ticket =>
            ticket.title.toLowerCase().includes(otherAssignedSearch.toLowerCase()) ||
            ticket.description.toLowerCase().includes(otherAssignedSearch.toLowerCase())
        );
    };

    const handleAssignToMe = async (ticketId) => {
        if (!isReady || actionTicketId !== null) return;
        setActionTicketId(ticketId);
        setError('');
        try {
            await ticketService.assignTicket(ticketId, { assignedAgentId: user.id });
            await fetchData();
        } catch (err) {
            setError('Failed to assign ticket: ' + getErrorMessage(err));
        } finally {
            setActionTicketId(null);
        }
    };

    const handleStatusUpdate = async (ticketId, newStatus) => {
        if (!isReady || actionTicketId !== null) return;
        setActionTicketId(ticketId);
        setError('');
        try {
            await ticketService.updateTicketStatus(ticketId, { status: newStatus });
            await fetchData();
        } catch (err) {
            setError('Failed to update ticket status: ' + getErrorMessage(err));
        } finally {
            setActionTicketId(null);
        }
    };

    const handleUnassign = async (ticketId) => {
        if (!isReady || actionTicketId !== null) return;
        setActionTicketId(ticketId);
        setError('');
        try {
            await ticketService.unassignTicket(ticketId);
            await fetchData();
        } catch (err) {
            setError('Failed to unassign ticket: ' + getErrorMessage(err));
        } finally {
            setActionTicketId(null);
        }
    };

    const renderHeader = () => (
        <div className="professional-card p-5 sm:p-8">
            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
                <div className="h-11 w-11 sm:h-12 sm:w-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <svg className="h-6 w-6 sm:h-7 sm:w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                </div>
                <div className="min-w-0">
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 break-words">Agent Dashboard</h1>
                    <p className="text-gray-600 mt-1 text-sm sm:text-base">Manage and track support tickets efficiently</p>
                </div>
            </div>
        </div>
    );

    if (authLoading) {
        return (
            <DashboardLayout>
                <div className="min-h-screen flex items-center justify-center">
                    <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-blue-600"></div>
                </div>
            </DashboardLayout>
        );
    }

    if (!isReady && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="space-y-6">
                    {renderHeader()}
                    <BackendWaitState resourceLabel="ticket queue" />
                </div>
            </DashboardLayout>
        );
    }

    if (loading && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="min-h-screen flex items-center justify-center">
                    <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-blue-600"></div>
                </div>
            </DashboardLayout>
        );
    }

    const getTicketStats = () => {
        const total = tickets.length;
        const newTickets = tickets.filter(t => t.status === 'New').length;
        const inProgress = tickets.filter(t => t.status === 'In Progress').length;
        const resolved = tickets.filter(t => t.status === 'Resolved').length;
        const myTicketsCount = myTickets.length;
        const unassignedCount = unassignedTickets.length;

        return { total, newTickets, inProgress, resolved, myTickets: myTicketsCount, unassigned: unassignedCount };
    };

    const stats = getTicketStats();

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {renderHeader()}

                {/* Error Message */}
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center">
                            <svg className="w-5 h-5 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                            <span>{error}</span>
                        </div>
                        {isReady && (
                            <button type="button" onClick={fetchData} className="btn-secondary btn-sm flex-shrink-0">
                                Retry
                            </button>
                        )}
                    </div>
                )}

                {!hasLoaded && !error && <BackendWaitState resourceLabel="ticket queue" />}

                {hasLoaded && (
                    <>
                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
                            <div className="professional-card p-6">
                                <div className="flex items-center">
                                    <div className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                        </svg>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">New</p>
                                        <p className="text-3xl font-bold text-blue-600">{stats.newTickets}</p>
                                    </div>
                                </div>
                            </div>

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

                            <div className="professional-card p-6">
                                <div className="flex items-center">
                                    <div className="p-3 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Resolved</p>
                                        <p className="text-3xl font-bold text-emerald-600">{stats.resolved}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="professional-card p-6">
                                <div className="flex items-center">
                                    <div className="p-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">My Assigned Tickets</p>
                                        <p className="text-3xl font-bold text-purple-600">{stats.myTickets}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="professional-card p-6 border-2 border-red-200 bg-red-50">
                                <div className="flex items-center">
                                    <div className="p-3 bg-gradient-to-r from-red-500 to-red-600 rounded-xl">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                        </svg>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Unassigned</p>
                                        <p className="text-3xl font-bold text-red-600">{stats.unassigned}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* My Tickets Section */}
                        <div className="professional-card overflow-hidden">
                            <div className="px-4 sm:px-6 py-4 border-b border-gray-200 bg-purple-50">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                                        <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                        <span>My Assigned Tickets</span>
                                    </h3>
                                    <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-semibold">
                                        {filterMyTickets(myTickets).length} tickets
                                    </span>
                                </div>
                            </div>

                            <div className="px-6 py-4 border-b border-gray-200">
                                <input
                                    type="text"
                                    placeholder="Search my assigned tickets..."
                                    className="input-field max-w-md"
                                    value={myTicketsSearch}
                                    onChange={(e) => setMyTicketsSearch(e.target.value)}
                                />
                            </div>

                            {filterMyTickets(myTickets).length === 0 ? (
                                <div className="text-center py-16">
                                    <div className="mx-auto h-24 w-24 bg-purple-100 rounded-full flex items-center justify-center mb-6">
                                        <svg className="h-12 w-12 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No assigned tickets</h3>
                                    <p className="text-gray-600">You don't have any tickets assigned to you yet</p>
                                </div>
                            ) : (
                                <TicketTable
                                    tickets={filterMyTickets(myTickets)}
                                    onAssign={handleAssignToMe}
                                    onStatusUpdate={handleStatusUpdate}
                                    onUnassign={handleUnassign}
                                    navigate={navigate}
                                    showAssignButton={false}
                                    isReady={isReady}
                                    actionTicketId={actionTicketId}
                                />
                            )}
                        </div>

                        {/* Unassigned Tickets Section */}
                        <div className="professional-card overflow-hidden">
                            <div className="px-4 sm:px-6 py-4 border-b border-gray-200 bg-red-50">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                                        <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                        </svg>
                                        <span>Unassigned Tickets</span>
                                    </h3>
                                    <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-semibold">
                                        {filterUnassignedTickets(unassignedTickets).length} tickets
                                    </span>
                                </div>
                            </div>

                            <div className="px-6 py-4 border-b border-gray-200">
                                <input
                                    type="text"
                                    placeholder="Search unassigned tickets..."
                                    className="input-field max-w-md"
                                    value={unassignedSearch}
                                    onChange={(e) => setUnassignedSearch(e.target.value)}
                                />
                            </div>

                            {filterUnassignedTickets(unassignedTickets).length === 0 ? (
                                <div className="text-center py-16">
                                    <div className="mx-auto h-24 w-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
                                        <svg className="h-12 w-12 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-xl font-semibold text-gray-900 mb-2">All tickets assigned!</h3>
                                    <p className="text-gray-600">Great job! All tickets have been assigned to agents</p>
                                </div>
                            ) : (
                                <TicketTable
                                    tickets={filterUnassignedTickets(unassignedTickets)}
                                    onAssign={handleAssignToMe}
                                    onStatusUpdate={handleStatusUpdate}
                                    onUnassign={handleUnassign}
                                    navigate={navigate}
                                    showAssignButton={true}
                                    isReady={isReady}
                                    actionTicketId={actionTicketId}
                                />
                            )}
                        </div>

                        {/* Assigned to Other Agents (Admin overview) */}
                        {user?.role === 'ADMIN' && (
                            <div className="professional-card overflow-hidden">
                                <div className="px-4 sm:px-6 py-4 border-b border-gray-200 bg-blue-50">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="text-lg font-semibold text-gray-900">Assigned to Agents</h3>
                                        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
                                            {filterOtherAssignedTickets(otherAssignedTickets).length} tickets
                                        </span>
                                    </div>
                                </div>

                                <div className="px-6 py-4 border-b border-gray-200">
                                    <input
                                        type="text"
                                        placeholder="Search agent-assigned tickets..."
                                        className="input-field max-w-md"
                                        value={otherAssignedSearch}
                                        onChange={(e) => setOtherAssignedSearch(e.target.value)}
                                    />
                                </div>

                                {filterOtherAssignedTickets(otherAssignedTickets).length === 0 ? (
                                    <div className="text-center py-12">
                                        <p className="text-gray-600">No tickets assigned to other agents</p>
                                    </div>
                                ) : (
                                    <TicketTable
                                        tickets={filterOtherAssignedTickets(otherAssignedTickets)}
                                        onAssign={handleAssignToMe}
                                        onStatusUpdate={handleStatusUpdate}
                                        onUnassign={handleUnassign}
                                        navigate={navigate}
                                        showAssignButton={false}
                                        isReady={isReady}
                                        actionTicketId={actionTicketId}
                                    />
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        </DashboardLayout>
    );
};

export default AgentDashboard;
