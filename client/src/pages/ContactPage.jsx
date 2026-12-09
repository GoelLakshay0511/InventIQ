import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import SiteFooter from '../components/shared/SiteFooter';
import useAuthStore from '../store/authStore';

const CONTACT_STYLES = `
  .iq-sp-nav-inner { max-width:1200px; margin:0 auto; padding:.875rem 1.5rem; display:flex; align-items:center; justify-content:space-between; }
  .iq-sp-logo { display:flex; align-items:center; gap:.625rem; text-decoration:none; font-family:'Outfit',sans-serif; font-weight:800; font-size:1.35rem; color:#004F64; white-space:nowrap; }
  .iq-sp-logo-badge { width:34px; height:34px; min-width:34px; background:#00637C; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:1rem; color:#fff; }
  .iq-sp-nav-right { display:flex; align-items:center; gap:1rem; }
  .iq-sp-nav-home { color:#6B5F5A; text-decoration:none; font-size:.9rem; font-weight:500; white-space:nowrap; }
  .iq-sp-cta { background:#EC6745; color:#fff; text-decoration:none; font-size:.9rem; font-weight:600; padding:.45rem 1.15rem; border-radius:8px; box-shadow:0 2px 8px rgba(236,103,69,.3); display:inline-flex; align-items:center; gap:.4rem; white-space:nowrap; }
  .iq-sp-login-btn { color:#4A413D; text-decoration:none; font-size:.9rem; font-weight:600; padding:.45rem 1rem; border-radius:8px; border:1.5px solid #E4DAD5; white-space:nowrap; }
  .iq-sp-get-started { background:#EC6745; color:#fff; text-decoration:none; font-size:.9rem; font-weight:600; padding:.45rem 1.15rem; border-radius:8px; box-shadow:0 2px 8px rgba(236,103,69,.3); white-space:nowrap; }
  .iq-sp-hero { background:linear-gradient(135deg,#002935 0%,#004F64 100%); color:#fff; padding:4rem 1.5rem; text-align:center; }
  .iq-sp-main { max-width:1080px; margin:0 auto; padding:4rem 1.5rem; flex:1; width:100%; box-sizing:border-box; }
  .iq-sp-content-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(320px,1fr)); gap:3rem; align-items:start; }
  .iq-contact-phone-email-row { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
  @media (max-width:640px) {
    .iq-sp-nav-inner { padding:.6rem 1rem; }
    .iq-sp-logo { font-size:1.1rem; gap:.4rem; }
    .iq-sp-logo-badge { width:28px; height:28px; min-width:28px; font-size:.85rem; border-radius:6px; }
    .iq-sp-nav-home { display:none; }
    .iq-sp-nav-right { gap:.5rem; }
    .iq-sp-cta { font-size:.78rem; padding:.38rem .75rem; border-radius:7px; }
    .iq-sp-login-btn { font-size:.78rem; padding:.38rem .65rem; }
    .iq-sp-get-started { font-size:.78rem; padding:.38rem .75rem; }
    .iq-sp-hero { padding:2.5rem 1rem; }
    .iq-sp-main { padding:2rem 1rem; }
    .iq-sp-content-grid { grid-template-columns:1fr; gap:1.5rem; }
    .iq-contact-phone-email-row { grid-template-columns:1fr; }
  }
`;

const C = {
  teal50: '#EDF6F9', teal100: '#D4EAF1', teal200: '#A4D2E0', teal400: '#3D95B2',
  teal500: '#147C9B', teal600: '#00637C', teal700: '#004F64', teal900: '#002935',
  gray50: '#F8F5F3', gray100: '#F1ECE9', gray200: '#E4DAD5', gray300: '#D7CBC5',
  gray400: '#A79C97', gray500: '#8A7D78', gray600: '#6B5F5A', gray700: '#4A413D',
  gray800: '#2F2A27', gray900: '#1E1A18',
};

export default function ContactPage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const isLoggedIn = !!accessToken;
  const [form, setForm] = useState({ name: '', email: '', phone: '', storeName: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      toast.success('Thank you! Your message has been received.');
      setForm({ name: '', email: '', phone: '', storeName: '', message: '' });
    }, 600);
  };

  return (
    <div style={{ fontFamily: "'Inter',system-ui,sans-serif", background: '#F3ECE9', color: C.gray900, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <style>{CONTACT_STYLES}</style>

      <header style={{ background: '#F3ECE9', borderBottom: `1px solid ${C.gray200}`, position: 'sticky', top: 0, zIndex: 100 }}>
        <div className="iq-sp-nav-inner">
          <Link to="/" className="iq-sp-logo">
            <div className="iq-sp-logo-badge">📦</div>
            InventIQ
          </Link>
          <div className="iq-sp-nav-right">
            <Link to="/" className="iq-sp-nav-home">Home</Link>
            {isLoggedIn ? (
              <Link to="/dashboard" className="iq-sp-cta">
                Go to Dashboard →
              </Link>
            ) : (
              <>
                <Link to="/login" className="iq-sp-login-btn">Login</Link>
                <Link to="/register" className="iq-sp-get-started">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="iq-sp-hero">
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '.5rem', background: 'rgba(255,255,255,.15)', border: '1px solid rgba(255,255,255,.25)', padding: '.35rem 1rem', borderRadius: 999, fontSize: '.8125rem', fontWeight: 600, marginBottom: '1.25rem' }}>
            💬 We&apos;d Love to Hear From You
          </div>
          <h1 style={{ fontFamily: "'Outfit',sans-serif", fontSize: 'clamp(1.75rem, 5vw, 3rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: '1rem' }}>
            Contact Us
          </h1>
          <p style={{ fontSize: 'clamp(.9rem, 2.5vw, 1.125rem)', color: 'rgba(255,255,255,.85)', maxWidth: 640, margin: '0 auto', lineHeight: 1.65 }}>
            Have questions about store setup, WhatsApp ordering, or our forecasting engine? Reach out anytime.
          </p>
        </div>
      </section>

      <main className="iq-sp-main">
        <div className="iq-sp-content-grid">

          <div style={{ background: '#fff', border: `1px solid ${C.gray200}`, borderRadius: 16, padding: '2.25rem', boxShadow: '0 4px 20px rgba(0,99,124,.04)' }}>
            <h2 style={{ fontFamily: "'Outfit',sans-serif", fontSize: '1.5rem', fontWeight: 700, color: C.gray900, marginBottom: '.5rem' }}>Send a Message</h2>
            <p style={{ color: C.gray500, fontSize: '.875rem', marginBottom: '1.75rem' }}>Fill out this form and our support team will respond promptly.</p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '.875rem', fontWeight: 600, color: C.gray700, marginBottom: '.375rem' }}>Your Name *</label>
                <input required type="text" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Ramesh Kumar"
                  style={{ width: '100%', padding: '.75rem 1rem', borderRadius: 8, border: `1.5px solid ${C.gray200}`, fontSize: '.9375rem', outline: 'none', background: C.gray50, boxSizing: 'border-box' }} />
              </div>

              <div className="iq-contact-phone-email-row">
                <div>
                  <label style={{ display: 'block', fontSize: '.875rem', fontWeight: 600, color: C.gray700, marginBottom: '.375rem' }}>Phone Number *</label>
                  <input required type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="10-digit mobile"
                    style={{ width: '100%', padding: '.75rem 1rem', borderRadius: 8, border: `1.5px solid ${C.gray200}`, fontSize: '.9375rem', outline: 'none', background: C.gray50, boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '.875rem', fontWeight: 600, color: C.gray700, marginBottom: '.375rem' }}>Email Address</label>
                  <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="ramesh@kirana.in"
                    style={{ width: '100%', padding: '.75rem 1rem', borderRadius: 8, border: `1.5px solid ${C.gray200}`, fontSize: '.9375rem', outline: 'none', background: C.gray50, boxSizing: 'border-box' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '.875rem', fontWeight: 600, color: C.gray700, marginBottom: '.375rem' }}>Kirana Store Name</label>
                <input type="text" name="storeName" value={form.storeName} onChange={handleChange} placeholder="e.g. Om Sai Super Market"
                  style={{ width: '100%', padding: '.75rem 1rem', borderRadius: 8, border: `1.5px solid ${C.gray200}`, fontSize: '.9375rem', outline: 'none', background: C.gray50, boxSizing: 'border-box' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '.875rem', fontWeight: 600, color: C.gray700, marginBottom: '.375rem' }}>Your Message *</label>
                <textarea required rows={4} name="message" value={form.message} onChange={handleChange} placeholder="How can we help your store?"
                  style={{ width: '100%', padding: '.75rem 1rem', borderRadius: 8, border: `1.5px solid ${C.gray200}`, fontSize: '.9375rem', outline: 'none', background: C.gray50, resize: 'vertical', boxSizing: 'border-box' }} />
              </div>

              <button type="submit" disabled={submitting}
                style={{ background: '#EC6745', color: '#fff', border: 'none', padding: '.875rem', borderRadius: 8, fontWeight: 700, fontSize: '1rem', cursor: 'pointer', transition: 'background .2s', boxShadow: '0 4px 12px rgba(236,103,69,.3)', marginTop: '.5rem' }}>
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ background: '#fff', border: `1px solid ${C.gray200}`, borderRadius: 16, padding: '2rem' }}>
              <h3 style={{ fontFamily: "'Outfit',sans-serif", fontSize: '1.25rem', fontWeight: 700, color: C.gray900, marginBottom: '1.25rem' }}>Contact Details</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', gap: '.875rem', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '1.2rem' }}>📧</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '.9375rem', color: C.gray900 }}>Email</div>
                    <div style={{ fontSize: '.875rem', color: C.gray600 }}>support@inventiq.in</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '.875rem', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '1.2rem' }}>📍</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '.9375rem', color: C.gray900 }}>Academic Project</div>
                    <div style={{ fontSize: '.875rem', color: C.gray600 }}>Full-Stack Engineering Project, Sem 5</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '.875rem', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '1.2rem' }}>⏰</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '.9375rem', color: C.gray900 }}>Daily Nightly Cron</div>
                    <div style={{ fontSize: '.875rem', color: C.gray600 }}>Runs 11:00 PM IST automatically</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ background: C.teal50, border: `1px solid ${C.teal200}`, borderRadius: 16, padding: '2rem' }}>
              <h3 style={{ fontFamily: "'Outfit',sans-serif", fontSize: '1.25rem', fontWeight: 700, color: C.teal900, marginBottom: '.75rem' }}>Frequently Asked Questions</h3>
              <p style={{ color: C.teal700, fontSize: '.875rem', lineHeight: 1.6, marginBottom: '1rem' }}>
                <strong>Does WhatsApp ordering require an official Meta API account?</strong><br />
                No, InventIQ uses standard WhatsApp deep links (`wa.me`) that open your phone&apos;s WhatsApp with a pre-formatted order message directly to your distributor.
              </p>
              <p style={{ color: C.teal700, fontSize: '.875rem', lineHeight: 1.6, margin: 0 }}>
                <strong>Can I import items from Khatabook or Vyapar?</strong><br />
                Yes, simply upload your weekly CSV export via the Quick-Tap page to sync your product catalog and sales records.
              </p>
            </div>
          </div>

        </div>
      </main>

      <SiteFooter />

    </div>
  );
}
