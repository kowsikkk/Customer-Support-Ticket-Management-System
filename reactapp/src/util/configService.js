import api from './api';

export const configService = {
    getCategories: async () => {
        try {
            const response = await api.get('/api/config/categories');
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    getPriorities: async () => {
        try {
            const response = await api.get('/api/config/priorities');
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    createCategory: async (categoryData) => {
        try {
            const response = await api.post('/api/config/categories', categoryData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    createPriority: async (priorityData) => {
        try {
            const response = await api.post('/api/config/priorities', priorityData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    }
};