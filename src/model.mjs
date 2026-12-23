export const providers = [
  { name: 'OpenAI', initials: 'OA', color: 'mint' },
  { name: 'Anthropic', initials: 'AN', color: 'coral' },
  { name: 'OpenRouter', initials: 'OR', color: 'cyan' },
  { name: 'Hugging Face', initials: 'HF', color: 'sand' },
  { name: 'DeepSeek', initials: 'DS', color: 'slate' },
];

export function visibleEntries(entries, provider, query) {
  const needle = query.trim().toLowerCase();
  return entries.filter(({ provider: p, label }) =>
    (!provider || p === provider) &&
    (!needle || p.toLowerCase().includes(needle) || label.toLowerCase().includes(needle)));
}

export function providerNames(entries) {
  return [...new Set([...providers.map(p => p.name), ...entries.map(e => e.provider)])];
}

export function isDemoKey(secret) {
  return ['demo-local-test', 'demo-local-sandbox', 'demo-local-staging'].includes(secret);
}

export function normalizeProvider(value) {
  const name = value.trim();
  return providers.find(p => p.name.toLowerCase() === name.toLowerCase())?.name ?? name;
}
