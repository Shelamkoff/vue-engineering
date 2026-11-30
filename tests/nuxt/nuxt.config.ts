export default defineNuxtConfig({
  ssr: true,
  devtools: { enabled: false },
  runtimeConfig: {
    auditOrigin: '',
    auditPrivate: '',
    public: { auditPublic: 'fixture-public-config' },
  },
  nitro: { preset: 'node-server' },
})
