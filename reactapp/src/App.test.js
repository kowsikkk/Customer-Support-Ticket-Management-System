import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

var mockAxiosGet = jest.fn();

jest.mock('axios', () => {
    const mockInstance = {
        defaults: { headers: {} },
        interceptors: {
            request: { use: jest.fn() },
            response: { use: jest.fn() },
        },
        get: (...args) => mockAxiosGet(...args),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
    };
    return {
        __esModule: true,
        create: () => mockInstance,
        default: { create: () => mockInstance },
    };
});

jest.mock(
    'react-router-dom',
    () => {
        const MockReact = require('react');
        return {
            BrowserRouter: ({ children }) => <div>{children}</div>,
            Routes: ({ children }) => {
                const firstRoute = MockReact.Children.toArray(children)[0];
                return firstRoute ? firstRoute.props.element : null;
            },
            Route: ({ element }) => element || null,
            Link: ({ to, children, ...rest }) => (
                <a href={to} {...rest}>
                    {children}
                </a>
            ),
            Navigate: ({ to }) => <div>Redirect:{to}</div>,
            useNavigate: () => jest.fn(),
            useLocation: () => ({ pathname: '/' }),
            useParams: () => ({ id: '1' }),
        };
    },
    { virtual: true }
);

beforeEach(() => {
    mockAxiosGet = jest.fn((path) => {
        if (path === '/health') {
            return Promise.resolve({
                status: 200,
                headers: { 'content-type': 'application/json' },
                data: { status: 'UP' },
            });
        }
        if (path === '/health/ready') {
            return Promise.resolve({
                status: 200,
                headers: { 'content-type': 'application/json' },
                data: {
                    status: 'UP',
                    service: 'CustomerSupportTicketManagementSystem',
                    database: 'UP',
                },
            });
        }
        return Promise.resolve({ status: 200, data: {} });
    });
});

test('renders login page and enables sign in after backend readiness succeeds', async () => {
    render(<App />);
    expect(screen.getByText(/welcome back/i)).toBeInTheDocument();
    await waitFor(() => {
        expect(screen.getByRole('button', { name: /sign in/i })).not.toBeDisabled();
    });
});
