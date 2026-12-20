/** @type {import('tailwindcss').Config} */
// Design tokens ported from the Stitch export ("Autonomous Operations Canvas",
// chat/stitch_ai_employee_training_studio). Colours resolve to CSS variables in app/globals.css.
const color = name => `rgb(var(--color-${name}) / <alpha-value>)`

const colorNames = [
  'primary', 'on-primary', 'primary-container', 'on-primary-container', 'primary-fixed', 'primary-fixed-dim', 'on-primary-fixed', 'on-primary-fixed-variant',
  'secondary', 'on-secondary', 'secondary-container', 'on-secondary-container', 'secondary-fixed',
  'tertiary', 'on-tertiary', 'tertiary-container', 'on-tertiary-container',
  'error', 'on-error', 'error-container', 'on-error-container',
  'surface', 'on-surface', 'surface-variant', 'on-surface-variant',
  'surface-container-lowest', 'surface-container-low', 'surface-container', 'surface-container-high',
  'surface-container-highest', 'surface-dim', 'surface-bright', 'surface-tint',
  'background', 'on-background', 'outline', 'outline-variant',
  'inverse-surface', 'inverse-on-surface', 'inverse-primary',
]

const sans = ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
const display = ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', ...sans]

module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(colorNames.map(n => [n, color(n)])),
      fontFamily: {
        sans,
        display,
        'headline-xl': display, 'headline-lg': display, 'headline-md': display, 'headline-sm': display,
        'body-lg': sans, 'body-md': sans, 'body-sm': sans,
        'label-lg': sans, 'label-md': sans, 'label-sm': sans, 'code-sm': sans,
      },
      fontSize: {
        'headline-xl': ['36px', { lineHeight: '44px', letterSpacing: '-0.03em', fontWeight: '700' }],
        'headline-lg': ['28px', { lineHeight: '36px', letterSpacing: '-0.025em', fontWeight: '600' }],
        'headline-md': ['22px', { lineHeight: '28px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'headline-sm': ['18px', { lineHeight: '24px', letterSpacing: '-0.015em', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '-0.01em' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '-0.005em' }],
        'body-sm': ['13px', { lineHeight: '18px' }],
        'label-lg': ['14px', { lineHeight: '20px', fontWeight: '500' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.01em', fontWeight: '600' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.04em', fontWeight: '600' }],
        'code-sm': ['12px', { lineHeight: '16px', fontWeight: '500' }],
      },
      spacing: {
        'space-xs': '0.25rem',
        'space-sm': '0.5rem',
        'space-md': '1rem',
        'space-lg': '1.5rem',
        'space-xl': '2.5rem',
        gutter: '1.5rem',
        margin: '2rem',
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02)',
        rail: '0 1px 8px rgba(0, 0, 0, 0.04)',
        focus: '0 4px 20px -2px rgba(99, 102, 241, 0.12)',
        drawer: '0 20px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.03)',
        glow: '0 4px 12px rgba(79, 70, 229, 0.25)',
      },
      keyframes: {
        'soft-pulse': { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.45' } },
      },
      animation: { 'soft-pulse': 'soft-pulse 2s ease-in-out infinite' },
    },
  },
  plugins: [],
}
