import api from './api';
import { normalizeApiError } from './errorMessages';

export const kbService = {
    getAllArticles: async () => {
        try {
            const response = await api.get('/api/kbArticles/fetchKbArticlesdetails');
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to load knowledge base articles.');
        }
    },

    getArticleById: async (id) => {
        try {
            const response = await api.get(`/api/kbArticles/${id}`);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to load article.');
        }
    },

    createArticle: async (articleData) => {
        try {
            const response = await api.post('/api/kbArticles/insertKbArticlesdata', articleData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to create article.');
        }
    },

    updateArticle: async (id, articleData) => {
        try {
            const response = await api.put(`/api/kbArticles/updateKbArticlesdata/${id}`, articleData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to update article.');
        }
    },

    deleteArticle: async (id) => {
        try {
            const response = await api.delete(`/api/kbArticles/deleteKbArticlesdata/${id}`);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to delete article.');
        }
    },
};
