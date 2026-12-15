export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#031d21', 900: '#062c30', 800: '#09434a', 700: '#0c5c64' },
        brand: { DEFAULT: '#0d9488', 600: '#0f766e', 500: '#0284c7', 300: '#5eead4', 100: '#ccfbf1', 50: '#f0fdfa' },
        ocean: { DEFAULT: '#0284c7', 600: '#0369a1', 50: '#f0f9ff' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
