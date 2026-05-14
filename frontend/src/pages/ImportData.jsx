import { useState } from 'react';
import { uploadExcel, importTransactions } from '../api';
import * as XLSX from 'xlsx';
import { createWorker } from 'tesseract.js';

function ImportData() {
  const [excelPreview, setExcelPreview] = useState([]);
  const [ocrText, setOcrText] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function handleExcelChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setMessage('Đang đọc file Excel...');
    try {
      const result = await uploadExcel(file);
      setExcelPreview(result.preview);
      setMessage('Nhập Excel thành công. Kiểm tra dữ liệu trước khi import.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleImportExcel() {
    if (!excelPreview.length) return;
    setLoading(true);
    try {
      await importTransactions(excelPreview);
      setMessage('Dữ liệu Excel đã được import.');
      setExcelPreview([]);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setMessage('Đang quét ảnh...');
    const url = URL.createObjectURL(file);
    const worker = createWorker({ logger: (m) => console.log(m) });
    try {
      await worker.load();
      await worker.loadLanguage('vie');
      await worker.initialize('vie');
      const { data } = await worker.recognize(url);
      setOcrText(data.text);
      setScanResult({ date: '', type: '', quantity: '', unit_price: '', brand: '', gold_type: '', note: data.text });
      setMessage('Quét ảnh hoàn tất. Vui lòng kiểm tra và chỉnh sửa.');
    } catch (err) {
      setMessage('Không thể quét ảnh, thử lại sau.');
      console.error(err);
    } finally {
      await worker.terminate();
      setLoading(false);
      URL.revokeObjectURL(url);
    }
  }

  function handleOcrChange(key, value) {
    setScanResult((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSaveScan() {
    if (!scanResult) return;
    setLoading(true);
    try {
      await importTransactions([{ ...scanResult }]);
      setMessage('Giao dịch từ ảnh đã được thêm.');
      setScanResult(null);
      setOcrText('');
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
          <h2>Import Excel</h2>
        </div>
        <p>Chọn file `.xlsx` hoặc `.csv` để nhập nhanh danh sách giao dịch.</p>
        <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelChange} />
        {excelPreview.length > 0 && (
          <>
            <div className="preview-list">
              {excelPreview.slice(0, 6).map((item, index) => (
                <div key={index} className="preview-item">
                  <div>{item.date}</div>
                  <div>{item.type}</div>
                  <div>{item.quantity} chỉ</div>
                  <div>{item.unit_price.toLocaleString()} đ</div>
                </div>
              ))}
            </div>
            <button className="submit-button" onClick={handleImportExcel} disabled={loading}>
              Import dữ liệu
            </button>
          </>
        )}
      </section>

      <section className="card">
        <div className="section-header">
          <h2>Quét ảnh</h2>
        </div>
        <p>Nén hình ảnh hóa đơn hoặc phiếu giao dịch để trích xuất chữ và chuyển thành dữ liệu.</p>
        <input type="file" accept="image/*" onChange={handleImageUpload} />
        {ocrText && (
          <div className="ocr-result">
            <h3>Kết quả OCR</h3>
            <textarea rows="6" value={ocrText} readOnly />
          </div>
        )}
        {scanResult && (
          <div className="scan-edit-card">
            <label>
              Ngày
              <input type="date" value={scanResult.date} onChange={(e) => handleOcrChange('date', e.target.value)} />
            </label>
            <label>
              Loại giao dịch
              <select value={scanResult.type} onChange={(e) => handleOcrChange('type', e.target.value)}>
                <option value="Mua vào">Mua vào</option>
                <option value="Bán ra">Bán ra</option>
              </select>
            </label>
            <label>
              Số lượng (chỉ)
              <input type="number" step="0.01" value={scanResult.quantity} onChange={(e) => handleOcrChange('quantity', e.target.value)} />
            </label>
            <label>
              Đơn giá
              <input type="number" value={scanResult.unit_price} onChange={(e) => handleOcrChange('unit_price', e.target.value)} />
            </label>
            <label>
              Thương hiệu
              <select value={scanResult.brand} onChange={(e) => handleOcrChange('brand', e.target.value)}>
                <option value="SJC">SJC</option>
                <option value="PNJ">PNJ</option>
                <option value="DOJI">DOJI</option>
                <option value="Bảo Tín Minh Châu">Bảo Tín Minh Châu</option>
              </select>
            </label>
            <label>
              Loại vàng
              <input type="text" value={scanResult.gold_type} onChange={(e) => handleOcrChange('gold_type', e.target.value)} />
            </label>
            <button className="submit-button" onClick={handleSaveScan} disabled={loading}>
              Lưu giao dịch từ ảnh
            </button>
          </div>
        )}
      </section>

      {message && <p className="message">{message}</p>}
    </div>
  );
}

export default ImportData;
