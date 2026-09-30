import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { agentInterfacePlugin } from 'agent-interface-protocol/vite'
import { createMemoryStorage } from 'agent-interface-protocol/server'
import { createApplication, isApplicationPath } from './server/application.ts'

const publicUrl = process.env.AIM_PUBLIC_ORIGIN ? new URL(process.env.AIM_PUBLIC_ORIGIN) : undefined
if (publicUrl && (publicUrl.protocol !== 'https:' || publicUrl.username || publicUrl.password || publicUrl.pathname !== '/' || publicUrl.search || publicUrl.hash)) {
  throw new Error('AIM_PUBLIC_ORIGIN must be an HTTPS origin without credentials, a path, query, or fragment')
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), agentInterfacePlugin({ handle: createApplication(createMemoryStorage()), match: isApplicationPath, publicOrigin: publicUrl?.origin })],
  server: { allowedHosts: publicUrl ? [publicUrl.hostname] : [] },
  preview: { allowedHosts: publicUrl ? [publicUrl.hostname] : [] },
})
