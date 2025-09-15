import api from './api';

export const ticketService = {
    getAllTickets: async () => {
        try {
            const response = await api.get('/api/tickets/fetchTicketsdetails');
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    getTicketById: async (id) => {
        try {
            const response = await api.get(`/api/tickets/${id}`);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    createTicket: async (ticketData) => {
        try {
            const response = await api.post('/api/tickets', ticketData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    updateTicket: async (id, ticketData) => {
        try {
            const response = await api.put(`/api/tickets/${id}`, ticketData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    deleteTicket: async (id) => {
        try {
            const response = await api.delete(`/api/tickets/${id}`);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    getMyTickets: async () => {
        try {
            const response = await api.get('/api/tickets/my');
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    assignTicket: async (id, assignData) => {
        try {
            const response = await api.put(`/api/tickets/${id}/assign`, assignData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    updateTicketStatus: async (id, statusData) => {
        try {
            const response = await api.put(`/api/tickets/${id}/status`, statusData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    addResponse: async (id, responseData) => {
        try {
            const response = await api.post(`/api/tickets/${id}/responses`, responseData);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    },

    unassignTicket: async (id) => {
        try {
            const response = await api.put(`/api/tickets/updateTicketAssign/${id}/unassign`);
            return response.data;
        } catch (error) {
            throw error.response?.data || error.message;
        }
    }
};
