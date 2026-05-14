const baseUrl = '/api';

export async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || 'Lỗi kết nối API');
  }
  return res.json();
}

export function getDashboard() {
  return fetchJson(`${baseUrl}/dashboard`);
}

export function getTransactions() {
  return fetchJson(`${baseUrl}/transactions`);
}

export function postTransaction(payload) {
  return fetchJson(`${baseUrl}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateTransaction(id, payload) {
  return fetchJson(`${baseUrl}/transactions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
export function deleteTransaction(id) {
  return fetchJson(`${baseUrl}/transactions/${id}`, {
    method: 'DELETE',
  });
}

export function uploadExcel(file) {
  const form = new FormData();
  form.append('file', file);
  return fetchJson(`${baseUrl}/import/excel`, {
    method: 'POST',
    body: form,
  });
}

export function getPrices() {
  return fetchJson(`${baseUrl}/price`);
}

export function updatePrice(brand, buy, sell) {
  return fetchJson(`${baseUrl}/price`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ brand, buy, sell }),
  });
}

export function importTransactions(transactions) {
  return fetchJson(`${baseUrl}/import/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transactions }),
  });
}
