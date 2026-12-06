import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return <div className="page"><div className="card"><h2>خطایی رخ داد</h2><p className="muted" dir="ltr">{String(this.state.error.message)}</p>
      <button className="btn" onClick={() => location.reload()}>بارگذاری دوباره</button></div></div>;
  }
}

createRoot(document.getElementById('root')).render(<React.StrictMode><ErrorBoundary><App /></ErrorBoundary></React.StrictMode>);
