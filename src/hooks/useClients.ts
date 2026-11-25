/**
 * useClients Hook
 * Manages client data with SQLite persistence
 */

import React, { createContext, useContext, type ReactNode, useState, useEffect, useCallback, useRef } from 'react';
import { getClients, createClient, updateClient, archiveClient, deleteClient, type Client } from '@/db/database';

const useClientsState = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialized = useRef(false);

  const loadClients = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getClients(false); // Don't include archived by default
      setClients(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load clients');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      loadClients();
    }
  }, [loadClients]);

  const addClient = useCallback(async (clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newClient = await createClient(clientData);
      setClients(prev => [newClient, ...prev]);
      return newClient;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to create client');
    }
  }, []);

  const editClient = useCallback(async (id: string, updates: Partial<Omit<Client, 'id' | 'createdAt'>>) => {
    try {
      const updated = await updateClient(id, updates);
      if (updated) {
        setClients(prev => prev.map(c => c.id === id ? updated : c));
      }
      return updated;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to update client');
    }
  }, []);

  const archive = useCallback(async (id: string, archived = true) => {
    try {
      const updated = await archiveClient(id, archived);
      if (updated) {
        if (archived) {
          setClients(prev => prev.filter(c => c.id !== id));
        } else {
          setClients(prev => [updated, ...prev.filter(c => c.id !== id)]);
        }
      }
      return updated;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to archive client');
    }
  }, []);

  const removeClient = useCallback(async (id: string) => {
    try {
      const success = await deleteClient(id);
      if (success) {
        setClients(prev => prev.filter(c => c.id !== id));
      }
      return success;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to delete client');
    }
  }, []);

  return {
    clients,
    loading,
    error,
    addClient,
    editClient,
    archiveClient: archive,
    deleteClient: removeClient,
    refresh: loadClients,
  };
};

const ClientsContext = createContext<ReturnType<typeof useClientsState> | null>(null);
export function ClientsProvider({ children }: { children: ReactNode }) {
  const value = useClientsState();
  return React.createElement(ClientsContext.Provider, { value }, children);
}
export function useClients() {
  const value = useContext(ClientsContext);
  if (!value) throw new Error('ClientsProvider is missing');
  return value;
}
