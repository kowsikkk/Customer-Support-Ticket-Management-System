import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { backendReadinessManager } from '../util/backendReadiness';
import { configureApiHandlers } from '../util/api';

const BackendReadinessContext = createContext(null);

export const useBackendReadiness = () => {
    const context = useContext(BackendReadinessContext);
    if (!context) {
        throw new Error('useBackendReadiness must be used within a BackendReadinessProvider');
    }
    return context;
};

export const BackendReadinessProvider = ({
    children,
    manager = backendReadinessManager,
    autoStart = true,
}) => {
    const [readiness, setReadiness] = useState(() => manager.getState());

    useEffect(() => {
        const unsubscribe = manager.subscribe(setReadiness);

        configureApiHandlers({
            onBackendUnavailable: (reason) => manager.reportBackendUnavailable(reason),
            onCheckStaleReadiness: () => manager.recheckIfStale(),
        });

        if (autoStart) {
            manager.startWarmUp();
        }

        const handleVisibilityChange = () => {
            if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
                manager.recheckIfStale();
            }
        };

        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleVisibilityChange);
        }

        return () => {
            unsubscribe();
            configureApiHandlers({
                onBackendUnavailable: null,
                onCheckStaleReadiness: null,
            });
            if (typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', handleVisibilityChange);
            }
            manager.cancel();
        };
    }, [manager, autoStart]);

    const retryConnection = useCallback(() => manager.retry(), [manager]);
    const ensureReady = useCallback(() => manager.ensureReady(), [manager]);
    const recheckIfStale = useCallback(() => manager.recheckIfStale(), [manager]);
    const reportUnavailable = useCallback(
        (reason) => manager.reportBackendUnavailable(reason),
        [manager]
    );

    const value = {
        ...readiness,
        retryConnection,
        ensureReady,
        recheckIfStale,
        reportUnavailable,
    };

    return (
        <BackendReadinessContext.Provider value={value}>
            {children}
        </BackendReadinessContext.Provider>
    );
};
