/**
 * MainLayout.jsx
 * ─────────────────────────────────────────────────────────────
 * Page shell used by both LandingPage and FocusSession.
 * Renders the warm CSS blob background and wraps children.
 * Navbar is passed as a prop so each page can customise it.
 * ─────────────────────────────────────────────────────────────
 */

/**
 * @param {object}    props
 * @param {React.ReactNode} [props.navbar]    sticky nav element
 * @param {React.ReactNode} props.children
 * @param {string}    [props.className]
 * @param {object}    [props.style]
 */
export default function MainLayout({ navbar, children, className = '', style = {} }) {
  return (
    <div
      className={`main-layout ${className}`}
      style={{
        minHeight:  '100vh',
        background: '#fdf8f0',
        color:      '#1c1406',
        position:   'relative',
        overflowX:  'hidden',
        ...style,
      }}
    >
      {/* ── Warm CSS background blobs ───────────────────────
          CSS-only (no JS canvas) — zero flicker, GPU composited */}
      <div aria-hidden style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
        {/* Yellow blob — top-left */}
        <div style={{
          position:     'absolute',
          width:        520,
          height:       520,
          top:          '-10%',
          left:         '-8%',
          borderRadius: '50%',
          background:   'radial-gradient(circle, rgba(251,191,36,0.13) 0%, transparent 70%)',
          willChange:   'transform',
          animation:    'blobDriftA 20s ease-in-out infinite',
        }} />
        {/* Pink blob — top-right */}
        <div style={{
          position:     'absolute',
          width:        420,
          height:       420,
          top:          '15%',
          right:        '-8%',
          borderRadius: '50%',
          background:   'radial-gradient(circle, rgba(249,168,212,0.15) 0%, transparent 70%)',
          willChange:   'transform',
          animation:    'blobDriftB 24s ease-in-out infinite',
        }} />
        {/* Lavender blob — bottom-centre */}
        <div style={{
          position:     'absolute',
          width:        360,
          height:       360,
          bottom:       '0',
          left:         '28%',
          borderRadius: '50%',
          background:   'radial-gradient(circle, rgba(196,181,253,0.13) 0%, transparent 70%)',
          willChange:   'transform',
          animation:    'blobDriftA 28s ease-in-out 3s infinite',
        }} />
        {/* Mint blob — bottom-right */}
        <div style={{
          position:     'absolute',
          width:        280,
          height:       280,
          bottom:       '15%',
          right:        '5%',
          borderRadius: '50%',
          background:   'radial-gradient(circle, rgba(110,231,183,0.11) 0%, transparent 70%)',
          willChange:   'transform',
          animation:    'blobDriftB 22s ease-in-out 1.5s infinite',
        }} />

        {/* Drifting rings */}
        {[
          { w: 300, top: '12%', left: '-6%', color: 'rgba(251,191,36,0.18)', anim: 'blobDriftA 28s ease-in-out infinite' },
          { w: 160, top: '38%', right: '-4%', color: 'rgba(236,72,153,0.14)', anim: 'blobDriftB 22s ease-in-out infinite' },
          { w: 100, bottom: '24%', left: '7%', color: 'rgba(167,139,250,0.18)', anim: 'blobDriftA 32s ease-in-out infinite' },
        ].map((r, i) => (
          <div key={i} style={{
            position:     'absolute',
            width:        r.w,
            height:       r.w,
            borderRadius: '50%',
            border:       `1px solid ${r.color}`,
            top:          r.top,
            left:         r.left,
            right:        r.right,
            bottom:       r.bottom,
            animation:    r.anim,
          }} />
        ))}

        {/* Sparkle dots */}
        {[
          { s: 5,  top: '20%', left: '16%', c: '#fbbf24', d: '3.4s' },
          { s: 4,  top: '46%', left: '84%', c: '#f9a8d4', d: '2.8s', delay: '.7s' },
          { s: 5,  top: '68%', left: '26%', c: '#c4b5fd', d: '4s',   delay: '.3s' },
          { s: 3,  top: '15%', left: '67%', c: '#fbbf24', d: '3s',   delay: '1.1s' },
          { s: 4,  bottom: '30%', right: '28%', c: '#f9a8d4', d: '3.6s', delay: '.5s' },
          { s: 6,  bottom: '16%', left: '58%', c: '#fde68a', d: '4.2s', delay: '.9s' },
        ].map((dot, i) => (
          <div key={`dot-${i}`} style={{
            position:     'absolute',
            width:        dot.s,
            height:       dot.s,
            borderRadius: '50%',
            background:   dot.c,
            top:          dot.top,
            left:         dot.left,
            right:        dot.right,
            bottom:       dot.bottom,
            animation:    `twinkle ${dot.d} ease-in-out ${dot.delay ?? '0s'} infinite`,
          }} />
        ))}
      </div>

      {/* ── Navbar slot ────────────────────────────────────── */}
      {navbar}

      {/* ── Page content ───────────────────────────────────── */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        {children}
      </div>

      {/* ── Keyframes ──────────────────────────────────────── */}
      <style>{`
        @keyframes blobDriftA {
          0%,100% { transform: translate(0,0) scale(1); }
          40%     { transform: translate(22px,-18px) scale(1.04); }
          70%     { transform: translate(-14px,12px) scale(0.97); }
        }
        @keyframes blobDriftB {
          0%,100% { transform: translate(0,0) scale(1); }
          50%     { transform: translate(-20px,16px) scale(1.05); }
        }
        @keyframes twinkle {
          0%,100% { opacity:.15; transform:scale(1); }
          50%     { opacity:.6;  transform:scale(1.5); }
        }
      `}</style>
    </div>
  );
}
