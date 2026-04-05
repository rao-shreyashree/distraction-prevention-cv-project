/**
 * LandingPage.jsx
 * ─────────────────────────────────────────────────────────────
 * Warm-themed hero landing page.
 * v2 — improved typography throughout:
 *   • Nav links: DM Sans 14px 600-weight (was Space Mono 10px)
 *   • Trust pills: proper badge cards with icons (was faint mono text)
 *   • Stats band: 52px 900-weight numbers, 14px 600 labels
 *   • All body/UI text: DM Sans instead of Space Mono for readability
 * ─────────────────────────────────────────────────────────────
 */

import { useState, useEffect, useRef } from 'react';
import MainLayout from '../components/layout/MainLayout.jsx';

// ── Data ───────────────────────────────────────────────────────────────────
const FEATURES = [
  { icon: '👁',  title: 'Eye & Gaze Tracking',  desc: 'MediaPipe Face Mesh monitors blink rate, gaze direction, and eye closure in real-time.',                color: '#f59e0b', bg: 'rgba(254,243,199,0.7)', border: 'rgba(245,158,11,0.22)', tag: 'Computer Vision',  tc: '#92600a' },
  { icon: '📱', title: 'Phone Detection',        desc: 'TensorFlow COCO-SSD detects when a mobile phone enters the frame and alerts you instantly.',            color: '#ec4899', bg: 'rgba(252,231,243,0.7)', border: 'rgba(236,72,153,0.2)',  tag: 'Object Detection', tc: '#9d174d' },
  { icon: '🔊', title: 'Noise Detection',        desc: 'Web Audio API monitors ambient sound levels and flags disruptive noise that breaks concentration.',     color: '#a78bfa', bg: 'rgba(237,233,254,0.7)', border: 'rgba(167,139,250,0.22)',tag: 'Audio Analysis',   tc: '#5b21b6' },
  { icon: '📊', title: 'Real-time Analytics',   desc: 'Live focus score, distraction heatmaps, and session summaries give actionable productivity insights.',   color: '#10b981', bg: 'rgba(209,250,229,0.7)', border: 'rgba(16,185,129,0.2)',  tag: 'Analytics',        tc: '#065f46' },
  { icon: '🔒', title: '100% Private',           desc: 'Every detection runs locally in your browser. No video, audio, or data ever leaves your device.',       color: '#f43f5e', bg: 'rgba(255,241,242,0.7)', border: 'rgba(244,63,94,0.18)', tag: 'Privacy-First',    tc: '#9f1239' },
  { icon: '🎮', title: 'Gamified Focus',         desc: 'Earn achievements, build streaks, and unlock milestones that make staying focused genuinely rewarding.', color: '#fb923c', bg: 'rgba(255,247,237,0.7)', border: 'rgba(251,146,60,0.2)', tag: 'Gamification',     tc: '#9a3412' },
];

const HOW = [
  { step: '01', title: 'Grant Permissions', desc: 'Allow camera & mic access. Everything stays on your device.',              color: '#f59e0b' },
  { step: '02', title: 'Session Starts',    desc: 'AI models load silently. The focus dashboard initialises in seconds.',     color: '#ec4899' },
  { step: '03', title: 'Stay Focused',      desc: 'Live signals monitor your attention. Alerts fire instantly.',              color: '#a78bfa' },
  { step: '04', title: 'Review & Improve',  desc: 'End-of-session analytics reveal patterns to help you improve over time.', color: '#10b981' },
];

const STATS = [
  { val: 3,   suf: ' models', label: 'AI Models Active', color: '#d97706' },
  { val: 100, suf: '%',       label: 'Browser-Native',   color: '#ec4899' },
  { val: 60,  suf: ' FPS',    label: 'Detection Rate',   color: '#a78bfa' },
  { val: 0,   suf: ' bytes',  label: 'Data Transmitted', color: '#10b981' },
];

const TRUST_PILLS = [
  { icon: '🔒', text: 'No data leaves device' },
  { icon: '⚡', text: 'Works offline' },
  { icon: '🧠', text: '3 AI models' },
  { icon: '🎯', text: '<1s latency' },
];

// ── Animated counter ──────────────────────────────────────────
function useCounter(target, ref) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      let start = null;
      const step = ts => {
        if (!start) start = ts;
        const p = Math.min((ts - start) / 1400, 1);
        setVal(Math.round(p * target));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      obs.disconnect();
    }, { threshold: 0.4 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  return val;
}

function StatCounter({ val, suf, label, color }) {
  const ref  = useRef(null);
  const curr = useCounter(val, ref);
  return (
    <div ref={ref} style={{ textAlign: 'center' }}>
      <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 900, fontSize: 52, color, lineHeight: 1, letterSpacing: '-1px' }}>
        {curr}{suf}
      </div>
      <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 600, color: 'rgba(28,20,6,0.6)', marginTop: 8, letterSpacing: '.2px' }}>
        {label}
      </div>
    </div>
  );
}

// ── Feature card ──────────────────────────────────────────────
function FeatureCard({ icon, title, desc, color, bg, border, tag, tc, idx }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background:     hov ? bg : 'rgba(255,255,255,0.70)',
        border:         `1.5px solid ${hov ? border : 'rgba(255,255,255,0.95)'}`,
        borderRadius:   20,
        padding:        '28px 24px',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        boxShadow:      hov ? '0 18px 48px rgba(0,0,0,0.08)' : '0 2px 16px rgba(0,0,0,0.04)',
        transform:      hov ? 'translateY(-7px)' : 'none',
        transition:     'all 0.38s cubic-bezier(0.16,1,0.3,1)',
        cursor:         'default',
        animation:      `fadeInUp 0.55s cubic-bezier(0.16,1,0.3,1) ${idx * 0.07}s both`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: bg, border: `1.5px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>
          {icon}
        </div>
        <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: '.5px', color: tc, background: bg, border: `1.5px solid ${border}`, borderRadius: 100, padding: '4px 11px' }}>
          {tag}
        </span>
      </div>
      <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 18, color: '#1c1406', marginBottom: 9, letterSpacing: '-.3px' }}>{title}</div>
      <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 400, color: 'rgba(28,20,6,0.5)', lineHeight: 1.75 }}>{desc}</div>
    </div>
  );
}

// ── CTA button ────────────────────────────────────────────────
function CtaButton({ onClick, children, size = 'md' }) {
  const padding  = { sm: '11px 24px', md: '17px 42px', lg: '19px 56px' }[size];
  const fontSize = { sm: 14,          md: 15,           lg: 16           }[size];
  return (
    <button
      onClick={onClick}
      style={{
        background: 'linear-gradient(135deg,#f59e0b,#ec4899,#a78bfa,#f59e0b)',
        backgroundSize: '280% 280%',
        animation:      'gradFlow 4s ease infinite',
        border:         'none',
        cursor:         'pointer',
        fontFamily:     "'DM Sans',sans-serif",
        fontWeight:     700,
        letterSpacing:  '.5px',
        color:          '#fff',
        transition:     'transform .2s, box-shadow .2s',
        padding,
        borderRadius:   14,
        fontSize,
        boxShadow:      '0 4px 24px rgba(245,158,11,0.22)',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.04) translateY(-2px)'; e.currentTarget.style.boxShadow = '0 10px 40px rgba(236,72,153,0.28)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 24px rgba(245,158,11,0.22)'; }}
    >
      {children}
    </button>
  );
}

// ── Main component ────────────────────────────────────────────
export default function LandingPage({ onStart }) {
  const [scrolled,  setScrolled]  = useState(false);
  const [activeHow, setActiveHow] = useState(0);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setActiveHow(a => (a + 1) % 4), 2800);
    return () => clearInterval(t);
  }, []);

  const navbar = (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 900,
      padding: '14px 44px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background:     scrolled ? 'rgba(253,248,240,0.9)' : 'transparent',
      backdropFilter: scrolled ? 'blur(22px)' : 'none',
      WebkitBackdropFilter: scrolled ? 'blur(22px)' : 'none',
      borderBottom:   scrolled ? '1.5px solid rgba(245,158,11,0.1)' : '1.5px solid transparent',
      boxShadow:      scrolled ? '0 2px 20px rgba(245,158,11,0.07)' : 'none',
      transition: 'all 0.4s ease',
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg,#f59e0b,#ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, boxShadow: '0 4px 14px rgba(245,158,11,0.3)' }}>⬡</div>
        <span style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 21, color: '#1c1406', letterSpacing: '-.5px' }}>FocusGuard</span>
      </div>

      {/* Nav links — DM Sans 14px 600 with hover highlight */}
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        {[{ label: 'Features', href: '#features' }, { label: 'How it Works', href: '#how' }, { label: 'Privacy', href: '#privacy' }].map(({ label, href }) => (
          <a key={label} href={href}
            style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 600, color: 'rgba(28,20,6,0.65)', textDecoration: 'none', padding: '7px 14px', borderRadius: 8, transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#d97706'; e.currentTarget.style.background = 'rgba(245,158,11,0.08)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = 'rgba(28,20,6,0.65)'; e.currentTarget.style.background = 'none'; }}
          >{label}</a>
        ))}
      </div>

      <CtaButton onClick={onStart} size="sm">Launch →</CtaButton>
    </nav>
  );

  return (
    <MainLayout navbar={navbar}>
      <style>{`
        @keyframes fadeInUp  { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
        @keyframes gradFlow  { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }
        @keyframes pulseRing { 0%{transform:scale(1);opacity:.7} 100%{transform:scale(2.1);opacity:0} }
        @keyframes bob       { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
      `}</style>

      {/* ── HERO ─────────────────────────────────────────── */}
      <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 80 }}>
        <div style={{ textAlign: 'center', padding: '0 24px', maxWidth: 820, margin: '0 auto' }}>

          {/* Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(251,191,36,0.14)', border: '1.5px solid rgba(245,158,11,0.28)', borderRadius: 100, padding: '8px 22px', marginBottom: 38, animation: 'fadeInUp .5s both' }}>
            <div style={{ position: 'relative', width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', flexShrink: 0 }}>
              <div style={{ position: 'absolute', inset: -4, borderRadius: '50%', border: '1.5px solid rgba(245,158,11,0.45)', animation: 'pulseRing 2.2s ease-out infinite' }} />
            </div>
            <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 700, letterSpacing: '.5px', color: '#92600a' }}>AI-Powered · Browser-Native · 100% Private</span>
          </div>

          {/* Headline */}
          <h1 style={{ fontFamily: "'Fraunces',serif", fontWeight: 900, fontSize: 'clamp(54px,9vw,92px)', lineHeight: 1.0, letterSpacing: -2, marginBottom: 8, color: '#1c1406', animation: 'fadeInUp .55s .08s both' }}>Stay</h1>
          <h1 style={{ fontFamily: "'Fraunces',serif", fontWeight: 900, fontSize: 'clamp(54px,9vw,92px)', lineHeight: 1.0, letterSpacing: -2, marginBottom: 30, animation: 'fadeInUp .55s .11s both' }}>
            <em style={{ background: 'linear-gradient(135deg,#f59e0b 0%,#ec4899 55%,#a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontStyle: 'italic' }}>Focused.</em>
          </h1>

          <p style={{ fontSize: 'clamp(17px,2.2vw,21px)', color: 'rgba(28,20,6,0.58)', fontWeight: 400, lineHeight: 1.72, marginBottom: 12, animation: 'fadeInUp .55s .15s both' }}>
            Let AI Handle the Distractions — Entirely in Your Browser.
          </p>
          <p style={{ fontSize: 15.5, color: 'rgba(28,20,6,0.45)', maxWidth: 480, margin: '0 auto 46px', lineHeight: 1.85, fontWeight: 400, animation: 'fadeInUp .55s .19s both' }}>
            Real-time eye tracking, phone detection &amp; noise analysis.<br />Zero data leaves your device, ever.
          </p>

          {/* CTAs */}
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', animation: 'fadeInUp .55s .24s both' }}>
            <CtaButton onClick={onStart} size="md">Start Focus Session</CtaButton>
            <a href="#features">
              <button
                style={{ background: 'rgba(255,255,255,0.65)', border: '2px solid rgba(245,158,11,0.35)', cursor: 'pointer', color: '#92600a', fontFamily: "'DM Sans',sans-serif", fontWeight: 600, fontSize: 14, transition: 'all .2s', borderRadius: 12, padding: '15px 32px', backdropFilter: 'blur(8px)' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.9)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.6)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.65)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.35)'; }}
              >
                Learn More ↓
              </button>
            </a>
          </div>

          {/* ── Trust pills — glass badge style ── */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 52, flexWrap: 'wrap', animation: 'fadeInUp .55s .32s both' }}>
            {TRUST_PILLS.map(({ icon, text }) => (
              <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'rgba(255,255,255,0.72)', border: '1.5px solid rgba(245,158,11,0.2)', borderRadius: 100, padding: '9px 18px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
                <span style={{ fontSize: 15 }}>{icon}</span>
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, color: 'rgba(28,20,6,0.7)' }}>{text}</span>
              </div>
            ))}
          </div>

          {/* Scroll hint */}
          <div style={{ marginTop: 64, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, animation: 'bob 2.8s ease-in-out infinite' }}>
            <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 600, letterSpacing: 3, color: 'rgba(28,20,6,0.28)', textTransform: 'uppercase' }}>Scroll</span>
            <div style={{ width: 1, height: 30, background: 'linear-gradient(to bottom,rgba(245,158,11,0.5),transparent)' }} />
          </div>
        </div>
      </section>

      {/* ── STATS BAND — big, bold, unmissable ── */}
      <section style={{ position: 'relative', zIndex: 1, background: 'rgba(255,255,255,0.62)', borderTop: '2px solid rgba(245,158,11,0.12)', borderBottom: '2px solid rgba(245,158,11,0.12)', padding: '44px 40px', backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 32 }}>
          {STATS.map(s => <StatCounter key={s.label} {...s} />)}
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────── */}
      <section id="features" style={{ position: 'relative', zIndex: 1, padding: '100px 40px' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 700, letterSpacing: 3, color: '#d97706', textTransform: 'uppercase', marginBottom: 14 }}>Capabilities</div>
            <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 900, fontSize: 'clamp(32px,4.5vw,48px)', color: '#1c1406', marginBottom: 14, letterSpacing: '-.5px' }}>
              What FocusGuard <em style={{ color: '#ec4899', fontStyle: 'italic' }}>Detects</em>
            </h2>
            <p style={{ color: 'rgba(28,20,6,0.5)', fontSize: 16, fontWeight: 400, maxWidth: 480, margin: '0 auto', lineHeight: 1.8 }}>
              Three independent AI pipelines feed a central reflex engine that scores your focus in real-time.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(290px,1fr))', gap: 16 }}>
            {FEATURES.map((f, i) => <FeatureCard key={f.title} {...f} idx={i} />)}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────── */}
      <section id="how" style={{ position: 'relative', zIndex: 1, padding: '80px 40px', background: 'rgba(255,255,255,0.35)' }}>
        <div style={{ maxWidth: 880, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 700, letterSpacing: 3, color: '#a78bfa', textTransform: 'uppercase', marginBottom: 14 }}>Workflow</div>
            <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 900, fontSize: 'clamp(30px,4vw,44px)', color: '#1c1406', letterSpacing: '-.5px' }}>How It Works</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 14 }}>
            {HOW.map(({ step, title, desc, color }, i) => (
              <div key={step} onClick={() => setActiveHow(i)} style={{
                background:     activeHow === i ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.6)',
                border:         `1.5px solid ${activeHow === i ? 'rgba(245,158,11,0.4)' : 'rgba(255,255,255,0.9)'}`,
                borderRadius:   18, padding: '28px 22px', cursor: 'pointer',
                transition:     'all .35s ease',
                transform:      activeHow === i ? 'translateY(-5px)' : 'none',
                boxShadow:      activeHow === i ? '0 12px 36px rgba(245,158,11,0.12)' : '0 2px 10px rgba(0,0,0,0.03)',
                backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
              }}>
                <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 900, fontSize: 48, color: activeHow === i ? color : 'rgba(28,20,6,0.1)', marginBottom: 14, lineHeight: 1, transition: 'color .35s' }}>{step}</div>
                <div style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 17, color: activeHow === i ? '#1c1406' : 'rgba(28,20,6,0.4)', marginBottom: 8, letterSpacing: '-.2px', transition: 'color .35s' }}>{title}</div>
                <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13.5, fontWeight: 400, color: 'rgba(28,20,6,0.45)', lineHeight: 1.75 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRIVACY ──────────────────────────────────────── */}
      <section id="privacy" style={{ position: 'relative', zIndex: 1, padding: '80px 40px' }}>
        <div style={{ maxWidth: 700, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ background: 'rgba(255,255,255,0.80)', border: '2px solid rgba(16,185,129,0.2)', borderRadius: 24, padding: '52px 48px', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', boxShadow: '0 4px 40px rgba(16,185,129,0.06)' }}>
            <div style={{ fontSize: 42, marginBottom: 18 }}>🔒</div>
            <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 900, fontSize: 'clamp(24px,3.5vw,36px)', color: '#065f46', marginBottom: 16, letterSpacing: '-.4px' }}>
              Your Data Stays On Your Device
            </h2>
            <p style={{ color: 'rgba(28,20,6,0.5)', fontSize: 16, fontWeight: 400, lineHeight: 1.88, marginBottom: 32 }}>
              FocusGuard runs entirely in your browser using WebRTC, Web Audio API, MediaPipe, and TensorFlow.js. No video frames, audio samples, or behavioural data is ever transmitted anywhere.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              {['No server upload', 'No account required', 'Works offline', 'Open process'].map(t => (
                <div key={t} style={{ background: 'rgba(16,185,129,0.1)', border: '1.5px solid rgba(16,185,129,0.25)', borderRadius: 100, padding: '8px 18px', fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, color: '#065f46' }}>
                  ✓ {t}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ───────────────────────────────────── */}
      <section style={{ position: 'relative', zIndex: 1, padding: '100px 40px', textAlign: 'center', background: 'radial-gradient(ellipse 60% 50% at 50% 50%,rgba(245,158,11,0.05) 0%,transparent 100%)' }}>
        <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: 'rgba(28,20,6,0.35)', marginBottom: 20 }}>Ready to begin?</div>
        <h2 style={{ fontFamily: "'Fraunces',serif", fontWeight: 900, fontSize: 'clamp(34px,5.5vw,62px)', color: '#1c1406', marginBottom: 28, lineHeight: 1.05, letterSpacing: '-1.5px' }}>
          Take Control of<br />
          <em style={{ background: 'linear-gradient(135deg,#f59e0b,#ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontStyle: 'italic' }}>Your Focus</em>
        </h2>
        <p style={{ color: 'rgba(28,20,6,0.45)', fontSize: 16, fontWeight: 400, marginBottom: 44 }}>No sign-up. No installation. Just open and start.</p>
        <CtaButton onClick={onStart} size="lg">Start Focus Session</CtaButton>
      </section>

      {/* ── FOOTER ───────────────────────────────────────── */}
      <footer style={{ position: 'relative', zIndex: 1, borderTop: '1.5px solid rgba(245,158,11,0.12)', padding: '26px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, background: 'rgba(255,255,255,0.5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: 'linear-gradient(135deg,#f59e0b,#ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>⬡</div>
          <span style={{ fontFamily: "'Fraunces',serif", fontWeight: 700, fontSize: 17, color: 'rgba(28,20,6,0.65)' }}>FocusGuard</span>
        </div>
        <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 500, color: 'rgba(28,20,6,0.38)' }}>All processing is 100% local · MediaPipe + TensorFlow.js</div>
        <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 500, color: 'rgba(28,20,6,0.38)' }}>v1.0.0</div>
      </footer>
    </MainLayout>
  );
}