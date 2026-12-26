import { ShieldCheck } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import authHeroImg from '../assets/auth-hero.jpg';

export default function AuthLayout() {
  return (
    <div className="auth-shell">
      <div className="auth-hero-frame">
        <aside className="auth-hero">
          <img
            src={authHeroImg}
            alt="Customer management team collaborating in a bright modern office"
            className="auth-hero-img"
          />
          <div className="auth-hero-overlay" aria-hidden="true" />

          <div className="auth-brand">
            <span className="auth-brand-icon">
              <ShieldCheck size={20} />
            </span>
            <span className="auth-brand-name">Secure Customer Management System</span>
          </div>

          <div className="auth-bottom-copy">
            <h1>Better relationships, effortlessly managed.</h1>
            <p>A clean, reliable workspace for your team.</p>
          </div>
        </aside>
      </div>

      <main className="auth-form-panel">
        <Outlet />
      </main>
    </div>
  );
}
