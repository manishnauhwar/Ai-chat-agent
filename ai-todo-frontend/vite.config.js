import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const reactCompilerConfig = {
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [
          ['babel-plugin-react-compiler', reactCompilerConfig],
        ],
      },
    }),
    tailwindcss(),
  ],
  server: {
    port: 5173,
  },
})
