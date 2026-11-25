/**
 * useClients Hook
 * Manages client data with SQLite persistence
 */

import React, { createContext, useContext, type ReactNode, useState, useEffect, useCallback, useRef } from 'react';
import { getClients, createClient, updateClient, archiveClient, deleteClient, type Client } from '@/db/database';

const useClientsState = () => {
  const [allClients, setClients] = useState<Client[]>([]);
  const clients = allClients.filter(c => !c.archived).sort((a,b)=>(b.pinned??0)-(a.pinned??0));
  const archivedClients = allClients.filter(c => !!c.archived);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialized = useRef(false);

  const loadClients = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getClients(true); // Keep archived cards available for restoration.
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
        setClients(prev => prev.map(c => c.id === id ? updated : c));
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
    archivedClients,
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
