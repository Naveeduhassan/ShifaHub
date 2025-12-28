// src/hooks/useOfflineSync.js
import { useEffect } from 'react';
import { getUnsyncedSales, markSaleAsSynced } from '../utils/offlineDb';
import api from '../utils/axios';

export const useOfflineSync = () => {
  useEffect(() => {
    const syncData = async () => {
      if (navigator.onLine) {
        try {
          const unsyncedSales = await getUnsyncedSales();
          for (const sale of unsyncedSales) {
            try {
              // Remove offline specific fields before sending to API
              const { offlineId, isSynced, ...saleData } = sale;
              await api.post('/sale', saleData);
              await markSaleAsSynced(offlineId);
              console.log(`Synced sale ${offlineId}`);
            } catch (err) {
              console.error(`Failed to sync sale ${sale.offlineId}:`, err.message);
            }
          }
        } catch (err) {
          console.error('Error fetching unsynced sales:', err);
        }
      }
    };

    // Sync on mount if online
    syncData();

    // Listen for online event
    window.addEventListener('online', syncData);
    return () => window.removeEventListener('online', syncData);
  }, []);
};