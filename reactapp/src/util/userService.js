import api from './api';
import { normalizeApiError } from './errorMessages';

export const userService = {
    getAllUsers: async () => {
        try {
            const response = await api.get('/api/users/fetchUsersdetails');
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to fetch users.');
        }
    },

    getUserById: async (id) => {
        try {
            const response = await api.get(`/api/users/${id}`);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to fetch user.');
        }
    },

    updateUser: async (id, userData) => {
        try {
            const response = await api.put(`/api/users/updateUsersdata/${id}`, userData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to update user.');
        }
    },

    deleteUser: async (id) => {
        try {
            const response = await api.delete(`/api/users/deleteUsersdata/${id}`);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to delete user.');
        }
    },

    createAgent: async (userData) => {
        try {
            const response = await api.post('/api/users/insertUsersdata', userData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to create user.');
        }
    },
};
