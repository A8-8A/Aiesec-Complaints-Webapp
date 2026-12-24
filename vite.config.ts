import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const required = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'APP_ID'].map((k) => `VITE_FIREBASE_${k}`)

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = loadEnv(mode, process.cwd())
    const missing = required.filter((key) => !env[key])
    if (missing.length) {
      throw new Error(`Missing ${missing.join(', ')}. Fill them in in .env.production.`)
    }
  }
  return { plugins: [react()] }
})
