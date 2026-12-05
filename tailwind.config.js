import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './farm-setup.html',
    './find-crop.html',
    './farming-plan.html',
    './my-plans.html',
    './js/**/*.js'
  ],
  safelist: [
    'border-primary',
    'border-outline-variant',
    'bg-primary-container',
    'bg-surface',
    'text-on-primary-container',
    'text-on-surface',
    'bg-harvest-container',
    'border-harvest-yellow',
    'text-on-harvest-container',
    'bg-error-container',
    'border-warning-red',
    'text-on-error-container',
    'opacity-50',
    'cursor-not-allowed'
  ],
  theme: {
    extend: {
      colors: {
        primary: '#28633B',
        'on-primary': '#FFFFFF',
        'primary-dark': '#18482B',
        'on-primary-dark': '#FFFFFF',
        'primary-container': '#E7F0DF',
        'on-primary-container': '#14512B',
        'light-green': '#E7F0DF',
        'warm-cream': '#FAF8EE',
        'harvest-yellow': '#E8B84B',
        'on-harvest-yellow': '#261A00',
        'harvest-container': '#FFEFD4',
        'on-harvest-container': '#402D00',
        'warning-red': '#C94F45',
        error: '#A8372F',
        'on-error': '#FFFFFF',
        'error-container': '#FFEDEA',
        'on-error-container': '#670407',
        surface: '#FAF8EE',
        'on-surface': '#202820',
        'surface-card': '#FFFFFF',
        'on-surface-card': '#202820',
        'surface-muted': '#E7F0DF',
        'on-surface-muted': '#202820',
        'on-surface-variant': '#414940',
        outline: '#8A9388',
        'outline-variant': '#C0C9BD'
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '12px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        full: '9999px'
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        section: '48px',
        'page-margin': '24px'
      },
      fontFamily: {
        display: ['"Noto Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        headline: ['"Noto Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        title: ['"Noto Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        body: ['"Noto Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        label: ['"Noto Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif']
      },
      fontSize: {
        'display-lg': ['44px', { lineHeight: '54px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-lg-mobile': ['30px', { lineHeight: '38px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-lg': ['34px', { lineHeight: '42px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-lg-mobile': ['26px', { lineHeight: '34px', letterSpacing: '0px', fontWeight: '700' }],
        'headline-md': ['24px', { lineHeight: '32px', letterSpacing: '0px', fontWeight: '700' }],
        'title-lg': ['20px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '700' }],
        'title-md': ['18px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '600' }],
        'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['16px', { lineHeight: '22px', letterSpacing: '0.1px', fontWeight: '700' }],
        'label-md': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '600' }],
        'devanagari-headline': ['28px', { lineHeight: '38px', letterSpacing: '0px', fontWeight: '700' }],
        'devanagari-body': ['18px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '500' }]
      },
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': '200ms'
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'ease-out'
      }
    }
  },
  plugins: [forms]
};
