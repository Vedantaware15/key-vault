import { invoke } from '@tauri-apps/api/core';
import { isDemoKey, normalizeProvider } from './model.mjs';

export const demo = import.meta.env.MODE === 'demo';
const sample = [
  { id: 'sample1', provider: 'OpenAI', label: 'Side project', testValue: 'demo-local-test' },
  { id: 'sample2', provider: 'Anthropic', label: 'Prompt sandbox', testValue: 'demo-local-sandbox' },
  { id: 'sample3', provider: 'OpenRouter', label: 'Model experiments', testValue: 'demo-local-staging' },
];

export const vault = {
  async list() {
    if (!demo) return invoke('list_keys');
    return sample.map(({ id, provider, label }) => ({ id, provider, label }));
  },
  async save(provider, label, secret) {
    provider = normalizeProvider(provider);
    label = label.trim();
    if (!demo) return invoke('save_key', { provider, label, secret });
    if (!isDemoKey(secret)) throw new Error('Preview only. Use demo-local-test, not a real API key.');
    if (!provider || !label) throw new Error('Enter a provider and a name.');
    sample.unshift({ id: crypto.randomUUID(), provider, label, testValue: secret });
  },
  async copy(id) {
    if (!demo) return invoke('copy_key', { id });
    const entry = sample.find(e => e.id === id);
    if (!entry) throw new Error('Entry not found.');
    await navigator.clipboard.writeText(entry.testValue);
  },
  async remove(id) {
    if (!demo) return invoke('delete_key', { id });
    const index = sample.findIndex(e => e.id === id);
    if (index >= 0) sample.splice(index, 1);
  },
};

export function errorText(error) {
  return typeof error === 'string' ? error : error instanceof Error ? error.message : 'Something went wrong. Try again.';
}
