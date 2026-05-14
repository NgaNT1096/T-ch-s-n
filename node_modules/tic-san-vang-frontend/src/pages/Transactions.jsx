import { useEffect, useMemo, useState } from 'react';
import { getTransactions, postTransaction, updateTransaction, deleteTransaction } from '../api';

const defaultForm = {
  type: 'Mua vào',
  quantity: 1,
  unit_price: '',
  brand: 'SJC',
  gold_type: 'Vàng miếng SJC',
  note: '',
  date: new Date().toISOString().slice(0, 10),
};

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadTransactions();
  }, []);

  const totalAmount = useMemo(
    () => transactions.reduce((sum, t) => sum + t.quantity * t.unit_price, 0),
    [transactions]
  );

  function loadTransactions() {
    getTransactions().then((data) => setTransactions(data.transactions)).catch(console.error);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      if (editingId) {
        await updateTransaction(editingId, form);
        setMessage('Đã cập nhật giao dịch thành công.');
        setEditingId(null);
      } else {
        await postTransaction(form);
        setMessage('Đã lưu giao dịch thành công.');
      }
      setForm(defaultForm);
      loadTransactions();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleEdit(transaction) {
    setEditingId(transaction.id);
    setForm({
      type: transaction.type,
      quantity: transaction.quantity,
      unit_price: transaction.unit_price,
      brand: transaction.brand,
      gold_type: transaction.gold_type,
      note: transaction.note,
      date: transaction.date,
    });
    setMessage('Đang sửa giao dịch. Cập nhật thông tin rồi nhấn lưu.');
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(defaultForm);
    setMessage('Đã hủy sửa giao dịch.');
  }

  async function handleDelete(id) {
    const confirmed = window.confirm('Bạn có chắc muốn xóa giao dịch này?');
    if (!confirmed) {
      return;
    }
    setLoading(true);
    try {
      await deleteTransaction(id);
      setMessage('Đã xóa giao dịch.');
      loadTransactions();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="screen">
      <section className="card">
        <div className="section-header">
          <h2>{editingId ? 'Sửa giao dịch' : 'Thêm giao dịch'}</h2>
        </div>
        <form className="transaction-form" onSubmit={handleSubmit}>
          <div className="button-group">
            <button
              type="button"
              className={form.type === 'Mua vào' ? 'active' : ''}
              onClick={() => setForm({ ...form, type: 'Mua vào' })}
            >
              Mua vào
            </button>
            <button
              type="button"
              className={form.type === 'Bán ra' ? 'active cancel' : ''}
              onClick={() => setForm({ ...form, type: 'Bán ra' })}
            >
              Bán ra
            </button>
          </div>

          <label>
            Số lượng (chỉ)
            <input
              type="number"
              step="0.01"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
            />
          </label>
          <label>
            Đơn giá (VND)
            <input
              type="number"
              step="1000"
              value={form.unit_price}
              onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })}
            />
          </label>
          <label>
            Ngày giao dịch
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
          <label>
            Cửa hàng / Thương hiệu
            <select value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })}>
              <option value="SJC">SJC</option>
              <option value="PNJ">PNJ</option>
              <option value="DOJI">DOJI</option>
              <option value="Bảo Tín Minh Châu">Bảo Tín Minh Châu</option>
            </select>
          </label>
          <label>
            Loại vàng
            <select value={form.gold_type} onChange={(e) => setForm({ ...form, gold_type: e.target.value })}>
              <option value="Vàng miếng SJC">Vàng miếng SJC</option>
              <option value="Nhẫn tròn 24K">Nhẫn tròn 24K</option>
              <option value="Vàng trang sức khác">Vàng trang sức khác</option>
            </select>
          </label>
          <label>
            Ghi chú (không bắt buộc)
            <textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <div className="summary-card">
            <div>Thành tiền:</div>
            <div>{(form.quantity * form.unit_price).toLocaleString()} đ</div>
          </div>
          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? 'Đang lưu...' : editingId ? 'Cập nhật giao dịch' : 'Lưu giao dịch'}
          </button>
          {editingId && (
            <button type="button" className="secondary-button" onClick={handleCancelEdit} disabled={loading}>
              Hủy
            </button>
          )}
          {message && <p className="message">{message}</p>}
        </form>
      </section>

      <section className="card">
        <div className="section-header">
          <h2>Lịch sử giao dịch</h2>
          <span className="link">Tổng {transactions.length} giao dịch</span>
        </div>
        <div className="transaction-list">
          {transactions.map((transaction) => (
            <div key={transaction.id} className={`transaction-item ${transaction.type === 'Bán ra' ? 'sell' : 'buy'}`}>
              <div className="transaction-header">
                <div>
                  <strong>{transaction.type}</strong>
                </div>
                <div className="transaction-actions">
                  <button type="button" className="edit-button" onClick={() => handleEdit(transaction)}>
                    Sửa
                  </button>
                  <button type="button" className="delete-button" onClick={() => handleDelete(transaction.id)}>
                    ×
                  </button>
                </div>
              </div>
              <div className="transaction-row">
                <span>{transaction.date}</span>
              </div>
              <div>{transaction.gold_type} - {transaction.brand}</div>
              <div className="transaction-row">
                <span>{transaction.quantity} chỉ × {transaction.unit_price.toLocaleString()} đ</span>
                <strong>{(transaction.quantity * transaction.unit_price).toLocaleString()} đ</strong>
              </div>
              {transaction.note && <div className="note">{transaction.note}</div>}
            </div>
          ))}
        </div>
        <div className="section-footer">Tổng giá trị hiện tại: {totalAmount.toLocaleString()} đ</div>
      </section>
    </div>
  );
}

export default Transactions;
