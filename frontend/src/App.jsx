import { NavLink, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import ImportData from './pages/ImportData';

function App() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="logo">🪙</div>
          <div>
            <h1>Hũ Vàng Tích Sản</h1>
            <p>Quản lý vàng cá nhân</p>
          </div>
        </div>
      </header>
      <main className="page-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/import" element={<ImportData />} />
        </Routes>
      </main>
      <nav className="bottom-nav">
        <NavLink to="/" end>
          Trang chủ
        </NavLink>
        <NavLink to="/transactions">Giao dịch</NavLink>
        <NavLink to="/import">Import</NavLink>
      </nav>
    </div>
  );
}

export default App;
