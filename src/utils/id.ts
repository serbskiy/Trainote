/**
 * Unified ID Generation
 * Uses expo-crypto for React Native compatibility
 */

import * as Crypto from 'expo-crypto';

export const generateId = (): string => {
  return Crypto.randomUUID();
};

export const generateIds = (count: number): string[] => {
  return Array.from({ length: count }, () => generateId());
};