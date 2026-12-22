// Voice agent demos shown on /agents.
// HOW TO ADD ONE: create the agent in the ElevenLabs dashboard, then add a line here.
// `agentId` is only used on the server. Visitors see the slug and the text below.

// Every live call costs money, so the public page has none. Set to true to bring the live demo back.
export const LIVE_DEMO = false

export const MAX_CALL_SECONDS = 180

// The two plans shown to visitors. Regular runs on Google, Premium on ElevenLabs.
export const PLANS = ['regular', 'premium']

export const VOICE_AGENTS = {
  travel: {
    agentId: 'agent_0101maejgrctfptajej2ata2d5nf',
    plans: ['regular', 'premium'],
    ne: {
      title: 'ट्राभल एजेन्सी',
      desc: 'ट्रेक र टुरको मूल्य बताउँछ, यात्राको विवरण सोध्छ।',
      tryAsking: ['अन्नपूर्ण ट्रेकको कति पर्छ?', 'पोखरा टुरमा के के पर्छ?', 'आठ जना छौं, डिस्काउन्ट हुन्छ?'],
    },
    en: {
      title: 'Travel agency',
      desc: 'Gives trek and tour prices and takes trip details.',
      tryAsking: ['How much is the Annapurna trek?', 'What does the Pokhara tour include?', 'We are eight people. Is there a discount?'],
    },
  },
  pets: {
    agentId: 'agent_7201macxbq40f57bt0yj04tqwhhy',
    plans: ['premium'],
    ne: {
      title: 'पेट सर्भिस',
      desc: 'एडप्सन, हराएको कुकुर र पेट सिटरको बारेमा जवाफ दिन्छ।',
      tryAsking: ['कुकुर एडप्ट गर्न कति पैसा लाग्छ?', 'मेरो कुकुर हरायो, के गरौं?', 'पेट सिटर कसरी खोज्ने?'],
    },
    en: {
      title: 'Pet services',
      desc: 'Answers questions on adoption, lost dogs and pet sitters.',
      tryAsking: ['How much does it cost to adopt a dog?', 'My dog is lost. What should I do?', 'How do I find a pet sitter?'],
    },
  },
}

export function getVoiceAgent(slug) {
  return typeof slug === 'string' && Object.prototype.hasOwnProperty.call(VOICE_AGENTS, slug)
    ? VOICE_AGENTS[slug] : null
}

// Everything the browser is allowed to see (no agent ids).
export function publicVoiceAgents() {
  return Object.entries(VOICE_AGENTS).map(([slug, { agentId, ...rest }]) => ({ slug, ...rest }))
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// Returns { lead } or { error, code }. The page shows its own text for each code.
export function cleanLead(body) {
  const pick = (k, max) => (typeof body?.[k] === 'string' ? body[k].trim().slice(0, max) : '')
  const lead = { name: pick('name', 80), business: pick('business', 120), phone: pick('phone', 30), note: pick('note', 600) }
  if (!lead.name || !lead.business || !lead.phone) return { code: 'missing', error: 'नाम, व्यवसाय र फोन नम्बर चाहिन्छ।' }
  if (lead.phone.replace(/\D/g, '').length < 7) return { code: 'phone', error: 'फोन नम्बर मिलेन। फेरि हेर्नुहोस्।' }
  return { lead }
}
