import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitRegistration } from '../api/client';
import './Login.css';

// EP-0069 (BL-0061/62/63). Copy and behaviour: UX Recommendation — New-User Workflow v1.0.0
// §3 (post-submit screen) and §4 (form). The server enforces the same address rules
// (ketch-api app/routers/registrations.py) and answers "Household address is required."
const ADDRESS_MAX = 255;
const ADDRESS_BLANK_CLIENT = 'Enter your household address (street, city and ZIP).';

const helpStyle = { display:'block', fontSize:'0.82rem', color:'var(--text-secondary)', marginTop:'0.25rem', fontWeight:400, textTransform:'none' };

export default function Register() {
  const [form,    setForm]    = useState({ firstname:'', lastname:'', email:'', household_address:'', phone:'', under_18:false, honeypot:'' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [waiverUrl, setWaiverUrl] = useState(null);
  const [error,   setError]   = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const addressRef = useRef(null);
  const successRef = useRef(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // UX §3.4: tell keyboard and screen-reader users the form was accepted.
  useEffect(() => { if (success) successRef.current?.focus(); }, [success]);

  const addressError = (message) => {
    setFieldErrors({ household_address: message });
    addressRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setFieldErrors({});
    // A filled honeypot goes straight to the server, which answers it before any check (NFR-2a).
    if (!form.honeypot && !form.household_address.trim()) {
      addressError(ADDRESS_BLANK_CLIENT);
      return;
    }
    setLoading(true);
    try {
      const res = await submitRegistration({ ...form, household_address: form.household_address.trim() });
      const url = res?.data?.waiver_signup_url;
      // Render a link only for an https value (the server validates it; this is defence in depth).
      setWaiverUrl(typeof url === 'string' && url.startsWith('https://') ? url : null);
      setSuccess(true);
    } catch (err) {
      const detail = err.response?.data?.detail;
      const message = typeof detail === 'string' ? detail
        : 'Something went wrong. Please try again or contact membership@kctrailclub.org for help.';
      setError(message);
      if (typeof detail === 'string' && detail.startsWith('Household address')) addressError(message);
    } finally { setLoading(false); }
  };

  const addrDescribedBy = ['household_address-help', fieldErrors.household_address && 'household_address-error'].filter(Boolean).join(' ');

  return (
    <div className="login-page">
      <div className="login-bg" />
      <div className="login-card">
        <div className="login-logo">
          <img src="/kctc-logo.png" alt="Ken-Caryl Trail Club" style={{ height: 60 }} />
        </div>
        <h1>Request an Account</h1>

        {success ? (
          <>
            <p className="login-subtitle" style={{ marginBottom:'1rem' }} ref={successRef} tabIndex={-1} role="status">
              Your request has been submitted! An admin will review it and send you an invite email once approved.
            </p>
            <div data-testid="register-waiver-box" style={{
              background:'var(--bg-muted, #f3f4f6)', borderRadius:'var(--radius-sm, 8px)',
              padding:'1rem', marginBottom:'1.5rem', textAlign:'left', fontSize:'0.9rem',
              border:'1px solid var(--border, #e5e7eb)',
            }}>
              {waiverUrl ? (
                <>
                  <strong>Before you can volunteer, please complete the KCTC Volunteer Waiver on the Ken-Caryl Ranch{' '}
                  <a href={waiverUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration:'underline' }} data-testid="register-waiver-link">
                    Trail Club sign-up and volunteer waiver page<span className="sr-only"> (opens in a new tab)</span>
                  </a>.</strong>{' '}
                  Your registration will be reviewed once your waiver is on file.
                </>
              ) : (
                // UX §3.5 case 2: no URL from the server. No link, never the bare home page (AC-3).
                <>
                  <strong>Before you can volunteer, please complete the KCTC Volunteer Waiver.</strong>{' '}
                  Find the Trail Club sign-up and volunteer waiver page on the Ken-Caryl Ranch website.
                  Your registration will be reviewed once your waiver is on file.
                </>
              )}
            </div>
            <Link to="/login" className="btn btn-primary btn-lg" style={{ width:'100%', justifyContent:'center' }}>
              Back to Sign In
            </Link>
          </>
        ) : (
          <>
            <p className="login-subtitle">Submit your info and an admin will review your request.</p>
            <p style={{ fontSize:'0.85rem', color:'var(--text-secondary)', marginTop:'-0.5rem', marginBottom:'1rem' }}>
              All fields are required unless marked (optional).
            </p>
            <form onSubmit={handleSubmit} style={{ textAlign:'left' }}>
              {error && <div className="alert alert-error" role="alert">{error}</div>}

              {/* Honeypot — hidden from real users, bots fill it in */}
              <div style={{ display:'none' }} aria-hidden="true">
                <input
                  type="text"
                  name="website"
                  value={form.honeypot}
                  onChange={e => set('honeypot', e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 1rem' }}>
                <div className="form-group">
                  <label htmlFor="firstname">First Name</label>
                  <input id="firstname" value={form.firstname} onChange={e => set('firstname', e.target.value)} required autoComplete="given-name" maxLength={100} />
                </div>
                <div className="form-group">
                  <label htmlFor="lastname">Last Name</label>
                  <input id="lastname" value={form.lastname} onChange={e => set('lastname', e.target.value)} required autoComplete="family-name" maxLength={100} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" value={form.email} onChange={e => set('email', e.target.value)} required autoComplete="email" />
              </div>

              <div className="form-group">
                <label htmlFor="household_address">Household Address</label>
                <input
                  id="household_address"
                  ref={addressRef}
                  type="text"
                  value={form.household_address}
                  onChange={e => { set('household_address', e.target.value); if (fieldErrors.household_address) setFieldErrors({}); }}
                  required
                  maxLength={ADDRESS_MAX}
                  autoComplete="street-address"
                  placeholder="123 Main St, Littleton, CO 80127"
                  aria-describedby={addrDescribedBy}
                  aria-invalid={fieldErrors.household_address ? 'true' : undefined}
                  data-testid="register-household-address"
                />
                <span id="household_address-help" style={helpStyle}>Your home address: street, city and ZIP.</span>
                {fieldErrors.household_address && (
                  <span id="household_address-error" className="form-error" style={{ display:'block' }}>{fieldErrors.household_address}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="phone">
                  Phone
                  <span style={{ fontWeight:400, color:'var(--text-muted)', fontSize:'0.85rem', marginLeft:'0.4rem' }}>(optional)</span>
                </label>
                <input id="phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} autoComplete="tel" maxLength={20} />
              </div>

              <div className="form-group">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.under_18}
                    onChange={e => set('under_18', e.target.checked)}
                    aria-describedby="under_18-help"
                    data-testid="register-under-18"
                  />
                  I am under 18
                </label>
                <span id="under_18-help" className="checkbox-help" style={helpStyle}>
                  Under-18 volunteers need an email address of their own. An address that already belongs to another account can't be used again.
                </span>
              </div>

              <button type="submit" className="btn btn-primary btn-lg" style={{ width:'100%', marginTop:'0.5rem' }} disabled={loading}>
                {loading ? 'Submitting…' : 'Request Account'}
              </button>
            </form>
            <Link to="/login" className="login-forgot">Already have an account? Sign in</Link>
          </>
        )}
      </div>
    </div>
  );
}
