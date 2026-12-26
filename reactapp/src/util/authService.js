import api from './api';
import { normalizeApiError } from './errorMessages';

export const authService = {
    login: async (email, password) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            if (response.data.token) {
                localStorage.setItem('token', response.data.token);
                localStorage.setItem(
                    'user',
                    JSON.stringify({
                        id: response.data.id,
                        email: response.data.email,
                        role: response.data.role,
                    })
                );
            }
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Login failed. Please try again.');
        }
    },

    register: async (name, email, password, role) => {
        try {
            const response = await api.post('/auth/register', { name, email, password, role });
            if (response.data.token) {
                localStorage.setItem('token', response.data.token);
                localStorage.setItem(
                    'user',
                    JSON.stringify({
                        id: response.data.id,
                        email: response.data.email,
                        role: response.data.role,
                    })
                );
            }
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Registration failed. Please try again.');
        }
    },

    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/') {
            window.location.href = '/';
        }
    },

    getCurrentUser: () => {
        const user = localStorage.getItem('user');
        if (!user) return null;
        try {
            return JSON.parse(user);
        } catch {
            return null;
        }
    },

    getToken: () => {
        return localStorage.getItem('token');
    },

    isAuthenticated: () => {
        return !!localStorage.getItem('token');
    },
};
