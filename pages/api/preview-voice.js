const PREVIEW_TEXT = 'नमस्ते! म स्वर एआई हुँ। तपाईँको भिडियो र अडियोलाई अझै राम्रो बनाउन म यसरी नै बोल्न सक्छु। ल भन्नुस्, आज हामी कस्तो कन्टेन्ट बनाउने?'

// Tulsi, Kesari, Shivam, News Voice, Baje Narsingh, Aakash, Anvi
const PREVIEW_ALLOWED = ['AOcFmArJRFU8k5zbDwf6', 'y2H4TwIU5I2L0JXOdBeX', 'M1baVR22tUikfDMapkh7', 'fhEKxEVaYaowRzjwfh6b', '0lp4RIz96WD1RUtvEu3Q', 'nHNkELQbrfezWkoq8Q84', 'VG7gYikNQ71LJ52W9fAD']

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const { voiceId } = req.query
  if (!voiceId) return res.status(400).json({ error: 'voiceId required' })
  // Only the voices that have no saved preview file may be generated here,
  // so nobody can run up ElevenLabs credits with random voice IDs.
  if (!PREVIEW_ALLOWED.includes(voiceId)) return res.status(404).json({ error: 'Not found' })

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: PREVIEW_TEXT,
          model_id: 'eleven_v3',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      }
    )

    if (!response.ok) {
      const err = await response.text()
      return res.status(500).json({ error: err })
    }

    const audioBuffer = await response.arrayBuffer()
    res.setHeader('Content-Type', 'audio/mpeg')
    // Cached at the edge for a year so each voice is only generated once.
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000')
    return res.send(Buffer.from(audioBuffer))
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}
