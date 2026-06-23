import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Accept both VITE_ and REACT_APP_ prefixed env vars so the documented
// REACT_APP_* names work without renaming.
export default defineConfig({
  plugins: [react()],
  envPrefix: ['VITE_', 'REACT_APP_'],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
