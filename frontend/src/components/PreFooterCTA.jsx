import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/**
 * Light-themed Call-to-Action band rendered cleanly right above the dark footer
 * so every public page matches the Home page's airy pre-footer styling.
 */
const PreFooterCTA = ({
  badge = 'JOIN THE CONSERVATION MOVEMENT',
  title = 'Be Part of the Solution for River Godavari',
  subtitle = 'Whether dedicating two hours on a weekend morning or spreading eco-awareness in your community, every action counts.',
  tagline = '',
  primaryLabel = 'Register Free as Volunteer',
  primaryTo = '/register/volunteer',
  secondaryLabel = 'Contact Our Coordinators',
  secondaryTo = '/contact',
}) => {
  return (
    <section
      style={{
        background: 'linear-gradient(135deg, #f0fdf4 0%, #e8f5e9 100%)',
        color: '#064e3b',
        padding: '4.25rem 1.5rem',
        textAlign: 'center',
        borderTop: '1px solid #d1fae5',
        borderBottom: '1px solid #bbf7d0',
      }}
    >
      <div style={{ maxWidth: '780px', margin: '0 auto' }}>
        {badge && (
          <span
            style={{
              display: 'inline-block',
              background: '#ffffff',
              border: '1px solid #bbf7d0',
              padding: '4px 14px',
              borderRadius: '999px',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#006B3C',
              marginBottom: '1rem',
            }}
          >
            {badge}
          </span>
        )}

        <h2
          style={{
            fontSize: 'clamp(1.85rem, 3.2vw, 2.5rem)',
            fontWeight: 800,
            color: '#064e3b',
            margin: '0 0 1rem',
            lineHeight: 1.25,
          }}
        >
          {title}
        </h2>

        <p
          style={{
            fontSize: '1.02rem',
            color: '#334155',
            lineHeight: 1.7,
            margin: tagline ? '0 auto 0.95rem' : '0 auto 2rem',
            maxWidth: '660px',
          }}
        >
          {subtitle}
        </p>

        {tagline && (
          <p
            style={{
              fontSize: '1.08rem',
              fontWeight: 700,
              color: '#047857',
              margin: '0 auto 2rem',
            }}
          >
            {tagline}
          </p>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          {primaryTo && primaryLabel && (
            <Link
              to={primaryTo}
              style={{
                background: '#008C4A',
                color: '#ffffff',
                padding: '0.85rem 2rem',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.98rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(0, 107, 60, 0.18)',
              }}
            >
              <span>{primaryLabel}</span>
              <ArrowRight size={16} />
            </Link>
          )}

          {secondaryTo && secondaryLabel && (
            <Link
              to={secondaryTo}
              style={{
                background: '#ffffff',
                color: '#064e3b',
                border: '1.5px solid #86efac',
                padding: '0.85rem 1.75rem',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.98rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              <span>{secondaryLabel}</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};

export default PreFooterCTA;
