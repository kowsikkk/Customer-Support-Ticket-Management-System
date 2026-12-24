import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('axios', () => {
  const mockInstance = {
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  };
  return {
    create: jest.fn(() => mockInstance),
    default: { create: jest.fn(() => mockInstance) },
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

test('renders login page by default', () => {
  render(<App />);
  expect(screen.getByText(/welcome back/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
});
