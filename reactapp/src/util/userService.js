import api from './api';

export const userService = {
    getAllUsers: async () => {
        try {
            const response = await api.get('/api/users/fetchUsersdetails');
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    getUserById: async (id) => {
        try {
            const response = await api.get(`/api/users/${id}`);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    updateUser: async (id, userData) => {
        try {
            const response = await api.put(`/api/users/updateUsersdata/${id}`, userData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    deleteUser: async (id) => {
        try {
            const response = await api.delete(`/api/users/deleteUsersdata/${id}`);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    createAgent: async (userData) => {
        try {
            const response = await api.post('/api/users/insertUsersdata', userData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    }
};