// Voice agent demos shown on /agents.
// HOW TO ADD ONE: create the agent in the ElevenLabs dashboard, then add a line here.
// `agentId` is only used on the server. Visitors see the slug and the text below.

export const MAX_CALL_SECONDS = 180

export const VOICE_AGENTS = {
  travel: {
    agentId: 'agent_0101maejgrctfptajej2ata2d5nf',
    title: 'ट्राभल एजेन्सी',
    titleEn: 'Travel agency',
    desc: 'ट्रेक र टुरको मूल्य बताउँछ, यात्राको विवरण सोध्छ।',
    tryAsking: ['अन्नपूर्ण ट्रेकको कति पर्छ?', 'Pokhara tour मा के के include हुन्छ?', 'आठ जना छौं, discount हुन्छ?'],
  },
  pets: {
    agentId: 'agent_7201macxbq40f57bt0yj04tqwhhy',
    title: 'पेट सर्भिस',
    titleEn: 'Pet services',
    desc: 'एडप्सन, हराएको कुकुर र पेट सिटरको बारेमा जवाफ दिन्छ।',
    tryAsking: ['कुकुर एडप्ट गर्न कति पैसा लाग्छ?', 'मेरो कुकुर हरायो, के गरौं?', 'Pet sitter कसरी खोज्ने?'],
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

// Returns { lead } or { error }.
export function cleanLead(body) {
  const pick = (k, max) => (typeof body?.[k] === 'string' ? body[k].trim().slice(0, max) : '')
  const lead = { name: pick('name', 80), business: pick('business', 120), phone: pick('phone', 30), note: pick('note', 600) }
  if (!lead.name || !lead.business || !lead.phone) return { error: 'नाम, व्यवसाय र फोन नम्बर चाहिन्छ।' }
  if (lead.phone.replace(/\D/g, '').length < 7) return { error: 'फोन नम्बर मिलेन। फेरि हेर्नुहोस्।' }
  return { lead }
}
