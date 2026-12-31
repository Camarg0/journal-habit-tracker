import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// O GitHub Pages serve o site em /<nome do repositório>/. Se você copiar com outro nome, mude aqui.
export default defineConfig({
  base: '/journal-habit-tracker/',
  plugins: [react()],
});
