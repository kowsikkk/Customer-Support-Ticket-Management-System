import api from './api';
import { normalizeApiError } from './errorMessages';

export const configService = {
    getCategories: async () => {
        try {
            const response = await api.get('/api/config/categories');
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to fetch categories.');
        }
    },

    getPriorities: async () => {
        try {
            const response = await api.get('/api/config/priorities');
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to fetch priorities.');
        }
    },

    createCategory: async (categoryData) => {
        try {
            const response = await api.post('/api/config/categories', categoryData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to create category.');
        }
    },

    createPriority: async (priorityData) => {
        try {
            const response = await api.post('/api/config/priorities', priorityData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to create priority.');
        }
    },
};
