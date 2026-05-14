import { useEffect, useState } from 'react';
import { getDashboard, getPrices, updatePrice } from '../api';

const priceRows = [
  { label: 'Vàng miếng SJC', brand: 'SJC' },
  { label: 'Nhẫn tròn 24K', brand: 'DOJI' },
  { label: 'Vàng trang sức khác', brand: 'Bảo Tín Minh Châu' },
];

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [prices, setPrices] = useState({});
  const [editingPrice, setEditingPrice] = useState(null);
  const [priceForm, setPriceForm] = useState({ buy: '', sell: '' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  function loadData() {
    getDashboard().then(setDashboard).catch(console.error);
    getPrices().then((data) => setPrices(data.prices)).catch(console.error);
  }

  function handleEditPrice(brand) {
    const current = prices[brand];
    if (current) {
      setPriceForm({ buy: current.buy, sell: current.sell });
      setEditingPrice(brand);
    }
  }

  async function handleUpdatePrice() {
    if (!editingPrice) return;
    try {
      await updatePrice(editingPrice, priceForm.buy, priceForm.sell);
      setMessage('Đã cập nhật giá vàng.');
      setEditingPrice(null);
      loadData();
    } catch (err) {
      setMessage(err.message);
    }
  }

  function handleCancelEdit() {
    setEditingPrice(null);
    setPriceForm({ buy: '', sell: '' });
  }

  return (
    <div className="screen">
      <section className="card overview-card">
        <div className="section-header">
          <h2>Tổng quan</h2>
          <span className="link">Thống kê chi tiết</span>
        </div>
        <div className="overview-grid">
          <div>
            <div className="label">Tổng số vàng</div>
            <div className="value">{dashboard ? `${dashboard.totalQuantity.toFixed(2)} chỉ` : '...'}</div>
          </div>
          <div>
            <div className="label">Tổng vốn</div>
            <div className="value">{dashboard ? `${dashboard.totalCost.toLocaleString()} VND` : '...'}</div>
          </div>
          <div>
            <div className="label">Giá trị ước tính</div>
            <div className="value">{dashboard ? `${dashboard.valuation.toLocaleString()} VND` : '...'}</div>
          </div>
          <div>
            <div className="label">Lãi/Lỗ dự kiến</div>
            <div className={`value ${dashboard && dashboard.profit >= 0 ? 'positive' : 'negative'}`}>
              {dashboard ? `${dashboard.profit >= 0 ? '+' : '-'}${Math.abs(dashboard.profit).toLocaleString()} VND (${dashboard.profitPercent >= 0 ? '+' : '-'}${Math.abs(dashboard.profitPercent)}%)` : '...'}
            </div>
          </div>
        </div>
      </section>

      <section className="card price-card">
        <div className="section-header">
          <h2>Giá vàng hiện tại</h2>
          <span className="link">Cập nhật giá</span>
        </div>

        <div className="price-table">
          <div className="price-row header">
            <div>Loại vàng</div>
            <div>Mua vào</div>
            <div>Bán ra</div>
            <div></div>
          </div>
          {priceRows.map((row) => (
            <div key={row.brand} className="price-row">
              <div>{row.label}</div>
              <div className="text-green">{prices[row.brand] ? prices[row.brand].buy.toLocaleString() : '...'}</div>
              <div className="text-red">{prices[row.brand] ? prices[row.brand].sell.toLocaleString() : '...'}</div>
              <div>
                <button type="button" className="edit-button" onClick={() => handleEditPrice(row.brand)}>
                  Sửa
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="subtext">Giá có thể thay đổi theo thị trường</div>

        {editingPrice && (
          <div className="price-edit-form">
            <h3>Cập nhật giá {editingPrice}</h3>
            <label>
              Giá mua vào
              <input
                type="number"
                value={priceForm.buy}
                onChange={(e) => setPriceForm({ ...priceForm, buy: e.target.value })}
              />
            </label>
            <label>
              Giá bán ra
              <input
                type="number"
                value={priceForm.sell}
                onChange={(e) => setPriceForm({ ...priceForm, sell: e.target.value })}
              />
            </label>
            <button type="button" className="submit-button" onClick={handleUpdatePrice}>
              Cập nhật
            </button>
            <button type="button" className="secondary-button" onClick={handleCancelEdit}>
              Hủy
            </button>
          </div>
        )}
      </section>

      {message && <p className="message">{message}</p>}
    </div>
  );
}

export default Dashboard;
