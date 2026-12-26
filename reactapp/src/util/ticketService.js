import api from './api';
import { normalizeApiError } from './errorMessages';

export const ticketService = {
    getAllTickets: async () => {
        try {
            const response = await api.get('/api/tickets/fetchTicketsdetails');
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to fetch tickets.');
        }
    },

    getTicketById: async (id) => {
        try {
            const response = await api.get(`/api/tickets/${id}`);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to fetch ticket details.');
        }
    },

    createTicket: async (ticketData) => {
        try {
            const response = await api.post('/api/tickets', ticketData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to create ticket.');
        }
    },

    updateTicket: async (id, ticketData) => {
        try {
            const response = await api.put(`/api/tickets/${id}`, ticketData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to update ticket.');
        }
    },

    deleteTicket: async (id) => {
        try {
            const response = await api.delete(`/api/tickets/${id}`);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to delete ticket.');
        }
    },

    getMyTickets: async () => {
        try {
            const response = await api.get('/api/tickets/my');
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to fetch your tickets.');
        }
    },

    assignTicket: async (id, assignData) => {
        try {
            const response = await api.put(`/api/tickets/${id}/assign`, assignData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to assign ticket.');
        }
    },

    updateTicketStatus: async (id, statusData) => {
        try {
            const response = await api.put(`/api/tickets/${id}/status`, statusData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to update ticket status.');
        }
    },

    addResponse: async (id, responseData) => {
        try {
            const response = await api.post(`/api/tickets/${id}/responses`, responseData);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to add response.');
        }
    },

    unassignTicket: async (id) => {
        try {
            const response = await api.put(`/api/tickets/updateTicketAssign/${id}/unassign`);
            return response.data;
        } catch (error) {
            throw normalizeApiError(error, 'Failed to unassign ticket.');
        }
    },
};
