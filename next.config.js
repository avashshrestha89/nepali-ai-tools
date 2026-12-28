/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Voices without a saved preview file in /public/previews get their sample
  // from the preview API instead (only runs when no static file exists).
  async rewrites() {
    return {
      fallback: [
        { source: '/previews/:voiceId.mp3', destination: '/api/preview-voice?voiceId=:voiceId' },
      ],
    }
  },
}

module.exports = nextConfig
