export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#031738', 900: '#002c6a', 800: '#003b8c', 700: '#0a4da3' },
        brand: { DEFAULT: '#0070d1', 600: '#004ea8', 500: '#008ae6', 300: '#7dd3fc', 100: '#dbeafe', 50: '#eff6ff' },
        ocean: { DEFAULT: '#008ae6', 600: '#006bb3', 50: '#f0f8ff' },
        leaf: { DEFAULT: '#65b32e', 600: '#4f9420', 500: '#74c33b', 100: '#ecfccb', 50: '#f7fee7' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
