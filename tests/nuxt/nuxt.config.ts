export default defineNuxtConfig({
  ssr: true,
  devtools: { enabled: false },
  runtimeConfig: { auditOrigin: '' },
  nitro: { preset: 'node-server' },
})
