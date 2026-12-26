import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBackendReadiness } from '../context/BackendReadinessContext';
import { ticketService } from '../util/ticketService';
import { getErrorMessage } from '../util/errorMessages';
import DashboardLayout from '../components/DashboardLayout';
import RoleBasedAccess from '../components/RoleBasedAccess';
import BackendWaitState from '../components/BackendWaitState';

const TicketDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isReady, isChecking } = useBackendReadiness();
    const [ticket, setTicket] = useState(null);
    const [responses, setResponses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [error, setError] = useState('');
    const [newResponse, setNewResponse] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const fetchingRef = useRef(false);
    const submittingRef = useRef(false);
    const statusUpdatingRef = useRef(false);

    const fetchTicketDetails = useCallback(async () => {
        if (!isReady || fetchingRef.current) return;
        fetchingRef.current = true;
        setLoading(true);
        setError('');
        try {
            const ticketData = await ticketService.getTicketById(id);
            setTicket(ticketData);
            setResponses(ticketData.responses || []);
            setHasLoaded(true);
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to fetch ticket details'));
        } finally {
            setLoading(false);
            fetchingRef.current = false;
        }
    }, [id, isReady]);

    useEffect(() => {
        if (isReady) {
            fetchTicketDetails();
        }
    }, [isReady, fetchTicketDetails]);

    const handleAddResponse = async (e) => {
        e.preventDefault();
        if (!isReady || !newResponse.trim() || submittingRef.current) return;

        setSubmitting(true);
        submittingRef.current = true;
        setError('');
        try {
            await ticketService.addResponse(id, { responseText: newResponse });
            setNewResponse('');

            await fetchTicketDetails();

            if (user.role === 'AGENT' || user.role === 'ADMIN') {
                alert('Response added successfully. Customer will be notified of the update.');
            } else {
                alert('Response added successfully. Agent will be notified of your reply.');
            }
        } catch (err) {
            setError('Failed to add response: ' + getErrorMessage(err));
        } finally {
            setSubmitting(false);
            submittingRef.current = false;
        }
    };

    const handleStatusUpdate = async (newStatus) => {
        if (!isReady || statusUpdatingRef.current) return;
        statusUpdatingRef.current = true;
        setUpdatingStatus(true);
        setError('');
        try {
            await ticketService.updateTicketStatus(id, { status: newStatus });
            setTicket(prev => (prev ? { ...prev, status: newStatus } : prev));

            if (newStatus === 'Resolved') {
                alert('Ticket marked as resolved. Customer will be notified. Ticket will auto-close in 7 days if no further action is taken.');
            } else if (newStatus === 'In Progress') {
                alert('Ticket reopened and status changed to In Progress. Agent will be notified.');
            } else if (newStatus === 'Closed') {
                alert('Ticket has been closed.');
            }
        } catch (err) {
            setError('Failed to update ticket status: ' + getErrorMessage(err));
        } finally {
            setUpdatingStatus(false);
            statusUpdatingRef.current = false;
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

    if (!isReady && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="space-y-6">
                    <BackendWaitState resourceLabel="ticket details" />
                </div>
            </DashboardLayout>
        );
    }

    if (loading && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <span className="ml-2 text-gray-600">Loading ticket details...</span>
                </div>
            </DashboardLayout>
        );
    }

    if (!ticket) {
        return (
            <DashboardLayout>
                <div className="text-center py-12 space-y-4">
                    {error ? (
                        <div className="max-w-lg mx-auto bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                            {error}
                        </div>
                    ) : (
                        <>
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <p className="text-gray-500 text-lg font-medium mt-4">Ticket not found</p>
                        </>
                    )}
                    <div className="flex items-center justify-center gap-3">
                        {isReady && error && (
                            <button onClick={fetchTicketDetails} className="btn-secondary">
                                Retry
                            </button>
                        )}
                        <button onClick={() => navigate(-1)} className="btn-primary">
                            Go Back
                        </button>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    const actionsDisabled = !isReady || updatingStatus;

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div className="professional-card p-5 sm:p-8">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 min-w-0">
                            <button
                                onClick={() => navigate(-1)}
                                aria-label="Go back"
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 min-w-0">
                                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                                    <span className="text-white font-bold text-xs sm:text-sm">#{ticket.id}</span>
                                </div>
                                <div className="min-w-0">
                                    <h1 className="text-xl sm:text-3xl font-bold text-gray-900 break-words text-left m-0">{ticket.title}</h1>
                                    <p className="text-gray-600 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-left m-0">
                                        <span>{ticket.category?.name || 'Uncategorized'}</span>
                                        <span>•</span>
                                        <span>Created {new Date(ticket.createdAt).toLocaleDateString()}</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 flex-shrink-0">
                            <span className={`status-badge ${getStatusColor(ticket.status)}`}>
                                {ticket.status}
                            </span>
                            <RoleBasedAccess allowedRoles={['CUSTOMER']}>
                                {ticket.status === 'Resolved' && ticket.customer?.email === user.email && (
                                    <button
                                        onClick={() => handleStatusUpdate('In Progress')}
                                        disabled={actionsDisabled}
                                        className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {!isReady ? 'Starting server...' : updatingStatus ? 'Updating...' : 'Reopen Ticket'}
                                    </button>
                                )}
                            </RoleBasedAccess>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md flex items-center">
                        <svg className="w-5 h-5 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                        <span>{error}</span>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        {/* Ticket Details */}
                        <div className="professional-card p-6">
                            <div className="flex items-center space-x-2 mb-4">
                                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <h3 className="text-lg font-semibold text-gray-900">Issue Description</h3>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-4">
                                <p className="text-gray-700 whitespace-pre-line leading-relaxed">{ticket.description}</p>
                            </div>
                        </div>

                        {/* Responses */}
                        <div className="professional-card">
                            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                                <div className="flex items-center space-x-2">
                                    <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                    </svg>
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        Communication History
                                    </h3>
                                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-semibold">
                                        {responses.length} responses
                                    </span>
                                </div>
                            </div>
                            <div className="p-6">
                                {responses.length === 0 ? (
                                    <div className="text-center py-12">
                                        <div className="mx-auto h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                            <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                            </svg>
                                        </div>
                                        <p className="text-gray-500 font-medium">No responses yet</p>
                                        <p className="text-gray-400 text-sm mt-1">Be the first to respond to this ticket</p>
                                    </div>
                                ) : (
                                    <div className="space-y-6">
                                        {responses.map((response, index) => (
                                            <div key={response.id} className="relative">
                                                {index !== responses.length - 1 && (
                                                    <div className="absolute left-6 top-12 bottom-0 w-0.5 bg-gray-200"></div>
                                                )}
                                                <div className="flex space-x-4">
                                                    <div className="flex-shrink-0">
                                                        <div className={`h-12 w-12 rounded-full flex items-center justify-center ${
                                                            response.user?.role === 'AGENT' ? 'bg-emerald-100' :
                                                            response.user?.role === 'ADMIN' ? 'bg-purple-100' :
                                                            'bg-blue-100'
                                                        }`}>
                                                            <span className={`text-sm font-semibold ${
                                                                response.user?.role === 'AGENT' ? 'text-emerald-700' :
                                                                response.user?.role === 'ADMIN' ? 'text-purple-700' :
                                                                'text-blue-700'
                                                            }`}>
                                                                {(response.user?.name || response.user?.email)?.charAt(0).toUpperCase()}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="bg-gray-50 rounded-lg p-4">
                                                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                                                    <span className="font-semibold text-gray-900 break-words">
                                                                        {response.user?.name || response.user?.email}
                                                                    </span>
                                                                    <span className={`status-badge ${
                                                                        response.user?.role === 'AGENT' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                                                        response.user?.role === 'ADMIN' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                                                        'bg-blue-50 text-blue-700 border-blue-200'
                                                                    }`}>
                                                                        {response.user?.role}
                                                                    </span>
                                                                </div>
                                                                <span className="text-sm text-gray-500">
                                                                    {new Date(response.createdAt).toLocaleString()}
                                                                </span>
                                                            </div>
                                                            <p className="text-gray-700 whitespace-pre-line leading-relaxed">{response.responseText}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Add Response */}
                        <RoleBasedAccess allowedRoles={['AGENT', 'ADMIN', 'CUSTOMER']} fallback={null}>
                            {((user.role === 'AGENT' || user.role === 'ADMIN') ||
                              (user.role === 'CUSTOMER' && ticket?.customer?.email === user.email)) && (
                                <div className="professional-card p-6">
                                    <div className="flex items-center space-x-2 mb-4">
                                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                        </svg>
                                        <h3 className="text-lg font-semibold text-gray-900">Add Response</h3>
                                    </div>
                                    <form onSubmit={handleAddResponse} className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                Your Response
                                            </label>
                                            <textarea
                                                value={newResponse}
                                                onChange={(e) => setNewResponse(e.target.value)}
                                                rows={6}
                                                className="textarea-field"
                                                placeholder="Type your response to help resolve this ticket..."
                                                required
                                            />
                                        </div>
                                        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setNewResponse('')}
                                                className="btn-secondary w-full sm:w-auto whitespace-nowrap"
                                                disabled={submitting}
                                            >
                                                Clear
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={!isReady || submitting || !newResponse.trim()}
                                                className="btn-primary w-full sm:w-auto whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                                            >
                                                {!isReady ? (
                                                    <>
                                                        {isChecking && <div className="spinner h-4 w-4"></div>}
                                                        <span>Starting server...</span>
                                                    </>
                                                ) : submitting ? (
                                                    <>
                                                        <div className="spinner h-4 w-4"></div>
                                                        <span>Adding Response...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                                        </svg>
                                                        <span>Send Response</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}
                        </RoleBasedAccess>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Ticket Info */}
                        <div className="professional-card p-6">
                            <div className="flex items-center space-x-2 mb-6">
                                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <h3 className="text-lg font-semibold text-gray-900">Ticket Information</h3>
                            </div>
                            <dl className="space-y-4">
                                <div className="flex items-start space-x-3">
                                    <div className="flex-shrink-0">
                                        <div className="h-8 w-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                            <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Customer</dt>
                                        <dd className="text-sm text-gray-900 font-medium break-all sm:break-words">{ticket.customer?.email || 'N/A'}</dd>
                                    </div>
                                </div>
                                <div className="flex items-start space-x-3">
                                    <div className="flex-shrink-0">
                                        <div className="h-8 w-8 bg-purple-100 rounded-lg flex items-center justify-center">
                                            <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                            </svg>
                                        </div>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Category</dt>
                                        <dd className="text-sm text-gray-900 font-medium">{ticket.category?.name || 'Uncategorized'}</dd>
                                    </div>
                                </div>
                                <div className="flex items-start space-x-3">
                                    <div className="flex-shrink-0">
                                        <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                            ticket.priority?.name === 'High' ? 'bg-red-100' :
                                            ticket.priority?.name === 'Medium' ? 'bg-yellow-100' :
                                            'bg-green-100'
                                        }`}>
                                            <svg className={`w-4 h-4 ${
                                                ticket.priority?.name === 'High' ? 'text-red-600' :
                                                ticket.priority?.name === 'Medium' ? 'text-yellow-600' :
                                                'text-green-600'
                                            }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Priority</dt>
                                        <dd className="text-sm text-gray-900 font-medium">{ticket.priority?.name || 'Medium'}</dd>
                                    </div>
                                </div>
                                <div className="flex items-start space-x-3">
                                    <div className="flex-shrink-0">
                                        <div className="h-8 w-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                                            <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Assigned Agent</dt>
                                        <dd className="text-sm text-gray-900 font-medium">
                                            {ticket.assignedAgent?.name || ticket.assignedAgent?.email || 'Unassigned'}
                                        </dd>
                                    </div>
                                </div>
                                <div className="flex items-start space-x-3">
                                    <div className="flex-shrink-0">
                                        <div className="h-8 w-8 bg-gray-100 rounded-lg flex items-center justify-center">
                                            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <div>
                                        <dt className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Created</dt>
                                        <dd className="text-sm text-gray-900 font-medium">
                                            {new Date(ticket.createdAt).toLocaleString()}
                                        </dd>
                                    </div>
                                </div>
                            </dl>
                        </div>

                        {/* Actions */}
                        <RoleBasedAccess allowedRoles={['AGENT', 'ADMIN']}>
                            <div className="professional-card p-6">
                                <div className="flex items-center space-x-2 mb-6">
                                    <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
                                </div>
                                <div className="space-y-3">
                                    {ticket.status === 'New' && (
                                        <button
                                            onClick={() => handleStatusUpdate('In Progress')}
                                            disabled={actionsDisabled}
                                            className="w-full btn-primary flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h8m-9 5a9 9 0 1118 0 9 9 0 01-18 0z" />
                                            </svg>
                                            <span>{!isReady ? 'Starting server...' : 'Start Working'}</span>
                                        </button>
                                    )}
                                    {ticket.status === 'In Progress' && (
                                        <button
                                            onClick={() => handleStatusUpdate('Resolved')}
                                            disabled={actionsDisabled}
                                            className="w-full btn-success flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span>{!isReady ? 'Starting server...' : 'Mark as Resolved'}</span>
                                        </button>
                                    )}
                                    {ticket.status === 'Resolved' && user.role === 'ADMIN' && (
                                        <button
                                            onClick={() => handleStatusUpdate('Closed')}
                                            disabled={actionsDisabled}
                                            className="w-full bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2.5 px-6 rounded-lg transition-all duration-200 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                            </svg>
                                            <span>{!isReady ? 'Starting server...' : 'Close Ticket'}</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </RoleBasedAccess>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default TicketDetails;
