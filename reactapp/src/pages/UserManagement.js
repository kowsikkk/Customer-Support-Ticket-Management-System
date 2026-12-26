import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useBackendReadiness } from '../context/BackendReadinessContext';
import { userService } from '../util/userService';
import { getErrorMessage } from '../util/errorMessages';
import DashboardLayout from '../components/DashboardLayout';
import BackendWaitState from '../components/BackendWaitState';

const UserManagement = () => {
    const { user } = useAuth();
    const { isReady } = useBackendReadiness();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [error, setError] = useState('');
    const [mutating, setMutating] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'CUSTOMER',
    });
    const fetchingRef = useRef(false);
    const mutatingRef = useRef(false);

    const fetchUsers = useCallback(async () => {
        if (!isReady || fetchingRef.current) return;
        fetchingRef.current = true;
        setLoading(true);
        setError('');
        try {
            const data = await userService.getAllUsers();
            setUsers(data);
            setHasLoaded(true);
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to fetch users'));
        } finally {
            setLoading(false);
            fetchingRef.current = false;
        }
    }, [isReady]);

    useEffect(() => {
        if (isReady) {
            fetchUsers();
        }
    }, [isReady, fetchUsers]);

    const handleCreateUser = async (e) => {
        e.preventDefault();
        if (!isReady || mutatingRef.current) return;
        mutatingRef.current = true;
        setMutating(true);
        setError('');
        try {
            await userService.createAgent({ ...formData, role: formData.role });
            await fetchUsers();
            setShowCreateModal(false);
            resetForm();
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to create user'));
        } finally {
            setMutating(false);
            mutatingRef.current = false;
        }
    };

    const handleUpdateUser = async (e) => {
        e.preventDefault();
        if (!isReady || mutatingRef.current || !editingUser) return;
        mutatingRef.current = true;
        setMutating(true);
        setError('');
        try {
            await userService.updateUser(editingUser.id, formData);
            await fetchUsers();
            setEditingUser(null);
            resetForm();
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to update user'));
        } finally {
            setMutating(false);
            mutatingRef.current = false;
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!isReady || mutatingRef.current) return;
        if (window.confirm('Are you sure you want to delete this user?')) {
            mutatingRef.current = true;
            setMutating(true);
            setError('');
            try {
                await userService.deleteUser(userId);
                await fetchUsers();
            } catch (err) {
                setError(getErrorMessage(err, 'Failed to delete user'));
            } finally {
                setMutating(false);
                mutatingRef.current = false;
            }
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            email: '',
            password: '',
            role: 'CUSTOMER',
        });
    };

    const openEditModal = (userToEdit) => {
        setEditingUser(userToEdit);
        setFormData({
            name: userToEdit.name || '',
            email: userToEdit.email,
            password: '',
            role: userToEdit.role,
        });
    };

    const closeModals = () => {
        setShowCreateModal(false);
        setEditingUser(null);
        resetForm();
    };

    const getUserStats = () => {
        const total = users.length;
        const customers = users.filter(u => u.role === 'CUSTOMER').length;
        const agents = users.filter(u => u.role === 'AGENT').length;
        const admins = users.filter(u => u.role === 'ADMIN').length;
        return { total, customers, agents, admins };
    };

    const renderHeader = () => (
        <div className="bg-white shadow rounded-lg p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
                    <p className="text-gray-600 mt-1">Manage system users and their roles</p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    disabled={!isReady || mutating}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    {!isReady ? 'Starting server...' : 'Add User'}
                </button>
            </div>
        </div>
    );

    if (!isReady && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="space-y-6">
                    {renderHeader()}
                    <BackendWaitState resourceLabel="users" />
                </div>
            </DashboardLayout>
        );
    }

    if (loading && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <span className="ml-2 text-gray-600">Loading users...</span>
                </div>
            </DashboardLayout>
        );
    }

    const stats = getUserStats();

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
                            <button type="button" onClick={fetchUsers} className="btn-secondary btn-sm flex-shrink-0">
                                Retry
                            </button>
                        )}
                    </div>
                )}

                {!hasLoaded && !error && <BackendWaitState resourceLabel="users" />}

                {hasLoaded && (
                    <>
                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white p-6 rounded-lg shadow card-hover">
                                <div className="flex items-center">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                        </svg>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Total Users</p>
                                        <p className="text-2xl font-semibold text-gray-900">{stats.total}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-lg shadow card-hover">
                                <div className="flex items-center">
                                    <div className="p-2 bg-green-100 rounded-lg">
                                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Customers</p>
                                        <p className="text-2xl font-semibold text-green-600">{stats.customers}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-lg shadow card-hover">
                                <div className="flex items-center">
                                    <div className="p-2 bg-yellow-100 rounded-lg">
                                        <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                        </svg>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Agents</p>
                                        <p className="text-2xl font-semibold text-yellow-600">{stats.agents}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-lg shadow card-hover">
                                <div className="flex items-center">
                                    <div className="p-2 bg-purple-100 rounded-lg">
                                        <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                    </div>
                                    <div className="ml-4">
                                        <p className="text-sm font-medium text-gray-600">Admins</p>
                                        <p className="text-2xl font-semibold text-purple-600">{stats.admins}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Users Table */}
                        <div className="bg-white shadow rounded-lg overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-200">
                                <h3 className="text-lg font-medium text-gray-900">All Users ({users.length})</h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {users.map((userItem) => (
                                            <tr key={userItem.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {userItem.name || 'N/A'}
                                                        </div>
                                                        <div className="text-sm text-gray-500">{userItem.email}</div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                                        userItem.role === 'ADMIN' ? 'bg-purple-100 text-purple-800' :
                                                        userItem.role === 'AGENT' ? 'bg-green-100 text-green-800' :
                                                        'bg-blue-100 text-blue-800'
                                                    }`}>
                                                        {userItem.role}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {userItem.createdAt ? new Date(userItem.createdAt).toLocaleDateString() : 'N/A'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                                    <button
                                                        onClick={() => openEditModal(userItem)}
                                                        disabled={!isReady || mutating}
                                                        className="text-indigo-600 hover:text-indigo-900 disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        Edit
                                                    </button>
                                                    {userItem.id !== user.id && (
                                                        <button
                                                            onClick={() => handleDeleteUser(userItem.id)}
                                                            disabled={!isReady || mutating}
                                                            className="text-red-600 hover:text-red-900 disabled:opacity-50 disabled:cursor-not-allowed"
                                                        >
                                                            Delete
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}

                {/* Create User Modal */}
                {showCreateModal && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 px-3 sm:px-4">
                        <div className="relative top-10 sm:top-20 mx-auto p-4 sm:p-6 border max-w-md w-full shadow-lg rounded-md bg-white mb-10">
                            <div className="mt-3">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">Create New User</h3>
                                <form onSubmit={handleCreateUser} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="input-field"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                        <input
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="input-field"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                        <input
                                            type="password"
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            className="input-field"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                                        <select
                                            value={formData.role}
                                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                            className="input-field"
                                        >
                                            <option value="CUSTOMER">Customer</option>
                                            <option value="AGENT">Agent</option>
                                            <option value="ADMIN">Admin</option>
                                        </select>
                                    </div>
                                    <div className="flex justify-end space-x-3 pt-4">
                                        <button
                                            type="button"
                                            onClick={closeModals}
                                            disabled={mutating}
                                            className="btn-secondary"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={!isReady || mutating}
                                            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {!isReady ? 'Starting server...' : mutating ? 'Creating...' : 'Create User'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                )}

                {/* Edit User Modal */}
                {editingUser && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 px-3 sm:px-4">
                        <div className="relative top-10 sm:top-20 mx-auto p-4 sm:p-6 border max-w-md w-full shadow-lg rounded-md bg-white mb-10">
                            <div className="mt-3">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">Edit User</h3>
                                <form onSubmit={handleUpdateUser} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="input-field"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                        <input
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="input-field"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password (leave blank to keep current)</label>
                                        <input
                                            type="password"
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                                        <select
                                            value={formData.role}
                                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                            className="input-field"
                                        >
                                            <option value="CUSTOMER">Customer</option>
                                            <option value="AGENT">Agent</option>
                                            <option value="ADMIN">Admin</option>
                                        </select>
                                    </div>
                                    <div className="flex justify-end space-x-3 pt-4">
                                        <button
                                            type="button"
                                            onClick={closeModals}
                                            disabled={mutating}
                                            className="btn-secondary"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={!isReady || mutating}
                                            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {!isReady ? 'Starting server...' : mutating ? 'Updating...' : 'Update User'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default UserManagement;
