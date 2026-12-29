import React from 'react';

export default function Logo({ compact = false }) {
  return (
    <a className={`brand ${compact ? 'brand-compact' : ''}`} href="#inicio" aria-label="Dr. Leonardo Valadao">
      <img className="brand-logo" src="/assets/processed/logo-dr-leonardo-approved.png" alt="" aria-hidden="true" />
    </a>
  );
}
