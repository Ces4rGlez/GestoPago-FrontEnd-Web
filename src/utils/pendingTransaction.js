const STORAGE_KEY = 'gestopago_interrupted_transaction';
const MAX_AGE_MS = 30 * 60 * 1000;

export const saveInterruptedTransaction = (txData) => {
  try {
    const payload = {
      savedAt: txData.savedAt || Date.now(),
      ...txData
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {}
};

export const getInterruptedTransaction = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const now = Date.now();
    if (!data.savedAt || now - data.savedAt > MAX_AGE_MS) {
      clearInterruptedTransaction();
      return null;
    }
    return data;
  } catch {
    clearInterruptedTransaction();
    return null;
  }
};

export const clearInterruptedTransaction = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
};
