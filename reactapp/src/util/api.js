import axios from 'axios';
import {
    isAuthEndpoint,
    isBackendUnavailableError,
    normalizeApiError,
} from './errorMessages';

export const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
export const API_REQUEST_TIMEOUT_MS = 20000;

let unauthorizedHandler = null;
let backendUnavailableHandler = null;
let staleReadinessChecker = null;

export const configureApiHandlers = ({
    onUnauthorized,
    onBackendUnavailable,
    onCheckStaleReadiness,
} = {}) => {
    if (onUnauthorized !== undefined) unauthorizedHandler = onUnauthorized;
    if (onBackendUnavailable !== undefined) backendUnavailableHandler = onBackendUnavailable;
    if (onCheckStaleReadiness !== undefined) staleReadinessChecker = onCheckStaleReadiness;
};

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: API_REQUEST_TIMEOUT_MS,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }

        // Trigger a non-blocking recheck when readiness has become stale before user-initiated requests.
        if (typeof staleReadinessChecker === 'function') {
            staleReadinessChecker();
        }

        return config;
    },
    (error) => Promise.reject(normalizeApiError(error))
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const normalized = normalizeApiError(error);
        const requestUrl = error?.config?.url || '';
        const status = normalized.status;

        // Backend startup/outage failures must trigger readiness recovery instead of logging out.
        if (isBackendUnavailableError(normalized)) {
            if (typeof backendUnavailableHandler === 'function') {
                backendUnavailableHandler(normalized.userMessage);
            }
            return Promise.reject(normalized);
        }

        // Only log out on genuine 401 from authenticated endpoints, never from login/register credential errors.
        if (status === 401 && !isAuthEndpoint(requestUrl)) {
            const hadToken = Boolean(localStorage.getItem('token'));
            if (hadToken) {
                if (typeof unauthorizedHandler === 'function') {
                    unauthorizedHandler();
                } else {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    if (window.location.pathname !== '/') {
                        window.location.href = '/';
                    }
                }
            }
        }

        // Never auto-retry POST, PUT, or DELETE requests.
        return Promise.reject(normalized);
    }
);

export default api;
