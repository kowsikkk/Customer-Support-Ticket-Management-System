import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../util/authService';
import { configureApiHandlers } from '../util/api';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const logout = useCallback(() => {
        authService.logout();
        setUser(null);
    }, []);

    useEffect(() => {
        const currentUser = authService.getCurrentUser();
        if (currentUser) {
            setUser(currentUser);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        configureApiHandlers({
            onUnauthorized: logout,
        });
        return () => {
            configureApiHandlers({
                onUnauthorized: null,
            });
        };
    }, [logout]);

    const login = async (email, password) => {
        const response = await authService.login(email, password);
        setUser({ id: response.id, email: response.email, role: response.role });
        return response;
    };

    const register = async (name, email, password, role) => {
        const response = await authService.register(name, email, password, role);
        setUser({ id: response.id, email: response.email, role: response.role });
        return response;
    };

    const value = {
        user,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        loading,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
