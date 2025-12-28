// src/utils/offlineDb.js
import Dexie from 'dexie';

export const db = new Dexie('ShifaHubOffline');

db.version(1).stores({
  offlineSales: 'offlineId, isSynced, createdAt',
});

export const saveOfflineSale = async (sale) => {
  return await db.offlineSales.add(sale);
};

export const getUnsyncedSales = async () => {
  return await db.offlineSales.where('isSynced').equals(0).toArray();
};

export const markSaleAsSynced = async (offlineId) => {
  return await db.offlineSales.update(offlineId, { isSynced: 1 });
};
