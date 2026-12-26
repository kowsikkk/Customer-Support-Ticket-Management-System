import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBackendReadiness } from '../context/BackendReadinessContext';
import { ticketService } from '../util/ticketService';
import { configService } from '../util/configService';
import { getErrorMessage } from '../util/errorMessages';
import DashboardLayout from '../components/DashboardLayout';
import RoleBasedAccess from '../components/RoleBasedAccess';

const CreateTicket = () => {
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        categoryId: '',
        priorityId: '',
    });
    const [categories, setCategories] = useState([]);
    const [priorities, setPriorities] = useState([]);
    const [configLoaded, setConfigLoaded] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const fetchingConfigRef = useRef(false);
    const submittingRef = useRef(false);
    const { user } = useAuth();
    const { isReady, isChecking } = useBackendReadiness();
    const navigate = useNavigate();

    const fetchConfigData = useCallback(async () => {
        if (!isReady || fetchingConfigRef.current) return;
        fetchingConfigRef.current = true;
        try {
            const [categoriesData, prioritiesData] = await Promise.all([
                configService.getCategories(),
                configService.getPriorities(),
            ]);
            setCategories(categoriesData);
            setPriorities(prioritiesData);
            setConfigLoaded(true);
            if (prioritiesData.length > 0) {
                setFormData(prev => ({
                    ...prev,
                    priorityId:
                        prev.priorityId ||
                        (prioritiesData.find(p => p.name === 'Medium')?.id || prioritiesData[0].id),
                }));
            }
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to load ticket categories and priorities.'));
        } finally {
            fetchingConfigRef.current = false;
        }
    }, [isReady]);

    useEffect(() => {
        if (user && user.role !== 'CUSTOMER') {
            if (user.role === 'ADMIN') {
                navigate('/admin-dashboard');
            } else if (user.role === 'AGENT') {
                navigate('/agent-dashboard');
            } else {
                navigate('/');
            }
            return;
        }
        if (isReady && !configLoaded) {
            fetchConfigData();
        }
    }, [user, navigate, isReady, configLoaded, fetchConfigData]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isReady || submittingRef.current) {
            return;
        }

        setError('');
        setSuccess('');

        if (!formData.title.trim() || !formData.description.trim() || !formData.categoryId) {
            setError('Please fill in all required fields');
            return;
        }

        setLoading(true);
        submittingRef.current = true;

        try {
            const response = await ticketService.createTicket({
                title: formData.title.trim(),
                description: formData.description.trim(),
                categoryId: parseInt(formData.categoryId, 10),
                priorityId: parseInt(formData.priorityId, 10),
            });

            setSuccess(`Ticket created successfully! Ticket ID: ${response.id}`);
            setTimeout(() => {
                navigate('/customer-dashboard');
            }, 2000);
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to create ticket. Please try again.'));
        } finally {
            setLoading(false);
            submittingRef.current = false;
        }
    };

    const submitDisabled =
        !isReady || loading || !formData.title || !formData.description || !formData.categoryId;

    return (
        <DashboardLayout>
            <RoleBasedAccess
                allowedRoles={['CUSTOMER']}
                fallback={
                    <div className="text-center py-12">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
                        <p className="text-gray-600">Only customers can create support tickets.</p>
                    </div>
                }
            >
                <div className="max-w-5xl mx-auto">
                    <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-primary-100">
                        <div className="relative px-5 py-6 sm:px-8 sm:py-8 bg-gradient-to-br from-primary-500 via-primary-600 to-secondary-500">
                            <div className="absolute inset-0 bg-gradient-to-r from-primary-500/20 to-secondary-500/20"></div>
                            <div className="relative z-10">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-2 sm:mb-4">
                                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm flex-shrink-0">
                                        <svg className="w-7 h-7 sm:w-8 sm:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                    </div>
                                    <div className="min-w-0">
                                        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1 text-left">Create Support Ticket</h1>
                                        <p className="text-white/90 text-sm sm:text-lg text-left m-0">Submit a new support request and get help from our team</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 sm:p-8">
                            {error && (
                                <div className="alert alert-error flex items-center space-x-3 mb-6">
                                    <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                    </svg>
                                    <span>{error}</span>
                                </div>
                            )}

                            {success && (
                                <div className="alert alert-success flex items-center space-x-3 mb-6">
                                    <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                    <div>
                                        <div>{success}</div>
                                        <div className="text-sm mt-1">Your ticket has been created with status 'New'. You will be notified when an agent is assigned and when there are updates.</div>
                                    </div>
                                </div>
                            )}

                            {/* Workflow Information */}
                            <div className="bg-gradient-to-r from-primary-50 via-white to-secondary-50 border-2 border-primary-100 rounded-2xl p-6 mb-8">
                                <div className="flex items-start space-x-4">
                                    <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center flex-shrink-0">
                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-bold text-primary-900 mb-3">How It Works</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                            <div className="flex items-center space-x-2">
                                                <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                                                <span className="text-primary-800"><strong>New:</strong> Ticket received and queued</span>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <div className="w-2 h-2 bg-secondary-500 rounded-full"></div>
                                                <span className="text-primary-800"><strong>In Progress:</strong> Agent working on your issue</span>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                                <span className="text-primary-800"><strong>Resolved:</strong> Issue fixed (can reopen if needed)</span>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                                                <span className="text-primary-800"><strong>Closed:</strong> Ticket completed</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-8">
                                <div className="bg-gray-50 rounded-2xl p-4 sm:p-6">
                                    <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">Ticket Details</h3>
                                    <div className="space-y-6">
                                        <div>
                                            <label htmlFor="title" className="block text-sm font-bold text-gray-700 mb-3">
                                                Issue Title *
                                            </label>
                                            <input
                                                type="text"
                                                name="title"
                                                id="title"
                                                required
                                                className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:border-primary-500 focus:ring-4 focus:ring-primary-100 transition-all duration-200 text-lg"
                                                placeholder="Brief description of your issue"
                                                value={formData.title}
                                                onChange={handleChange}
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div>
                                                <label htmlFor="categoryId" className="block text-sm font-bold text-gray-700 mb-3">
                                                    Category *
                                                </label>
                                                <select
                                                    name="categoryId"
                                                    id="categoryId"
                                                    required
                                                    className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:border-primary-500 focus:ring-4 focus:ring-primary-100 transition-all duration-200 text-lg bg-white"
                                                    value={formData.categoryId}
                                                    onChange={handleChange}
                                                >
                                                    <option value="">
                                                        {!isReady ? 'Loading once server is ready...' : 'Select a category'}
                                                    </option>
                                                    {categories.map(category => (
                                                        <option key={category.id} value={category.id}>
                                                            {category.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label htmlFor="priorityId" className="block text-sm font-bold text-gray-700 mb-3">
                                                    Priority *
                                                </label>
                                                <select
                                                    name="priorityId"
                                                    id="priorityId"
                                                    required
                                                    className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:border-primary-500 focus:ring-4 focus:ring-primary-100 transition-all duration-200 text-lg bg-white"
                                                    value={formData.priorityId}
                                                    onChange={handleChange}
                                                >
                                                    <option value="">
                                                        {!isReady ? 'Loading once server is ready...' : 'Select priority'}
                                                    </option>
                                                    {priorities.map(priority => (
                                                        <option key={priority.id} value={priority.id}>
                                                            {priority.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-gray-50 rounded-2xl p-4 sm:p-6">
                                    <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">Issue Description</h3>
                                    <div>
                                        <label htmlFor="description" className="block text-sm font-bold text-gray-700 mb-3">
                                            Detailed Description *
                                        </label>
                                        <textarea
                                            name="description"
                                            id="description"
                                            required
                                            rows={8}
                                            className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:border-primary-500 focus:ring-4 focus:ring-primary-100 transition-all duration-200 text-lg resize-none"
                                            placeholder="Please provide detailed information about your issue. Include steps to reproduce, error messages, and any relevant context..."
                                            value={formData.description}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 pt-6 sm:pt-8 border-t-2 border-gray-100">
                                    <div className="text-sm text-gray-600 text-center sm:text-left">
                                        <span className="font-medium">Need help?</span> Check our <Link to="/knowledge-base" className="text-primary-600 font-medium">Knowledge Base</Link> first
                                    </div>
                                    <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4">
                                        <button
                                            type="button"
                                            onClick={() => navigate('/customer-dashboard')}
                                            className="w-full sm:w-auto px-6 py-3 border-2 border-gray-300 text-gray-700 font-semibold rounded-xl transition-all duration-200 whitespace-nowrap"
                                            disabled={loading}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={submitDisabled}
                                            className="w-full sm:w-auto px-6 sm:px-8 py-3 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-bold rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center space-x-2 whitespace-nowrap"
                                        >
                                            {!isReady ? (
                                                <>
                                                    {isChecking && <div className="spinner h-5 w-5"></div>}
                                                    <span>Starting server...</span>
                                                </>
                                            ) : loading ? (
                                                <>
                                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                    <span>Creating...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                    </svg>
                                                    <span>Create Ticket</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </RoleBasedAccess>
        </DashboardLayout>
    );
};

export default CreateTicket;
