import api from './api';

export const kbService = {
    getAllArticles: async () => {
        try {
            const response = await api.get('/api/kbArticles/fetchKbArticlesdetails');
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    getArticleById: async (id) => {
        try {
            const response = await api.get(`/api/kb/articles/${id}`);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    createArticle: async (articleData) => {
        try {
            const response = await api.post('/api/kbArticles/insertKbArticlesdata', articleData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    updateArticle: async (id, articleData) => {
        try {
            const response = await api.put(`/api/kbArticles/updateKbArticlesdata/${id}`, articleData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    deleteArticle: async (id) => {
        try {
            const response = await api.delete(`/api/kbArticles/deleteKbArticlesdata/${id}`);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    }
};