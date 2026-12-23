import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Archive, Check, Copy, Database, Fingerprint, KeyRound, Layers3, Plus, Search, Trash2 } from 'lucide-react';
import { Button, Input, Dialog, DialogTrigger, DialogTitle, DialogDescription, DialogContent, DialogClose } from './components/ui.jsx';
import { providerNames, providers, visibleEntries } from './model.mjs';
import { demo, errorText, vault } from './vault.js';
import openai from './assets/provider-logos/openai.svg?inline';
import anthropic from './assets/provider-logos/anthropic.svg?inline';
import openrouter from './assets/provider-logos/openrouter.svg?inline';
import huggingface from './assets/provider-logos/huggingface.svg?inline';
import deepseek from './assets/provider-logos/deepseek.svg?inline';
import './styles.css';

const logos = new Map([
  ['OpenAI', openai], ['Anthropic', anthropic], ['OpenRouter', openrouter],
  ['Hugging Face', huggingface], ['DeepSeek', deepseek],
]);

function Mark({ name }) {
  const initials = providers.find(provider => provider.name === name)?.initials ?? name.split(/\s+/).map(part => part[0]).join('').slice(0, 2);
  const logo = logos.get(name);
  return <span className="provider-mark" aria-hidden="true">{logo ? <img src={logo} alt="" width="16" height="16"/> : initials}</span>;
}

function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fault, setFault] = useState('');
  const [active, setActive] = useState('');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [copied, setCopied] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const search = useRef(null);
  const copyTimer = useRef(null);
  const addButton = useRef(null);
  const names = providerNames(items);
  const shown = visibleEntries(items, active, query);

  async function refresh() {
    try {
      setItems(await vault.list());
      setFault('');
    } catch (e) {
      setFault(errorText(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' &&
          !document.querySelector('[role="dialog"]')) {
        event.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => { window.removeEventListener('keydown', handleShortcut); clearTimeout(copyTimer.current); };
  }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    const form = event.currentTarget;
    const fields = form.elements;
    const provider = fields.provider.value;
    const label = fields.label.value;
    const secret = fields.secret.value;
    fields.secret.value = '';
    try {
      await vault.save(provider, label, secret);
      setAdding(false);
      setActive('');
      setQuery('');
      setAnnouncement('Key saved');
      await refresh();
    } catch (e) {
      setFormError(errorText(e));
      fields.secret.focus();
    } finally {
      setBusy(false);
    }
  }

  async function copy(item) {
    try {
      await vault.copy(item.id);
      clearTimeout(copyTimer.current);
      setFault('');
      setCopied(item.id);
      setAnnouncement('Copied ' + item.label);
      copyTimer.current = setTimeout(() => setCopied(''), 2200);
    } catch (e) {
      setFault(errorText(e));
    }
  }

  async function remove() {
    setBusy(true);
    setFormError('');
    try {
      await vault.remove(removing.id);
      setAnnouncement('Key removed');
      setRemoving(null);
      setActive('');
      await refresh();
    } catch (e) {
      setFormError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return <div className="shell">
    <header className="bar"><div className="identity"><span className="app-icon"><Fingerprint size={20} /></span><span>Key Vault</span><span className="version">0.1</span></div>
      <div className="local-tag"><span />{demo ? 'Demo mode' : 'Local mode'}</div>
    </header>
    <div className="workspace">
      <aside aria-label="Provider filters">
        <button className="nav-entry all" aria-pressed={!active} onClick={() => setActive('')}><Layers3 size={17} /><span>All keys</span><span className="nav-count">{items.length}</span></button>
        <p className="section-label">Providers</p>
        <div className="provider-list">{names.map(name => <button key={name} className="nav-entry" aria-pressed={active === name} onClick={() => setActive(name)}><Mark name={name} /><span>{name}</span></button>)}</div>
        <div className="sidebar-foot"><Database size={15} /><span>{demo ? 'Sample data only' : 'On this device'}</span></div>
      </aside>
      <main>
        <div className="vault-head">
          <div className="hero-copy">
            <h1>{active || 'API keys'}</h1>
            <p>{demo ? 'Use demo-local-test to try saving a key. Real keys are not accepted in this preview.' : 'Save keys by provider and copy them when you need them.'}</p>
          </div>
          <div className="fingerprint-graphic" aria-hidden="true">
            <span className="orbit" /><span className="orbit inner" />
            <Fingerprint size={60} strokeWidth={1} />
          </div>
        </div>
        <div className="toolbar">
          <div className="search"><Search size={17} /><Input ref={search} aria-label="Search keys" type="search" placeholder="Search by name or provider" value={query} onChange={e => setQuery(e.target.value)} /><kbd>Ctrl K</kbd></div>
          <Dialog open={adding} onOpenChange={next => { if (!busy) { setFormError(''); setAdding(next); } }}>
            <DialogTrigger asChild><Button ref={addButton}><Plus size={18} />Add key</Button></DialogTrigger>
            <DialogContent busy={busy}>
              <DialogTitle>Add key</DialogTitle>
              <DialogDescription>{demo ? 'Preview only. Use demo-local-test.' : 'The secret is saved in your device’s credential store.'}</DialogDescription>
              <form onSubmit={save} autoComplete="off">
                <label>Provider<Input name="provider" defaultValue={active} list="provider-options" placeholder="Choose or type a provider" required maxLength={60}/></label>
                <datalist id="provider-options">{names.map(name => <option key={name} value={name}/>)}</datalist>
                <label>Key name<Input name="label" placeholder="e.g. Side project" required maxLength={60} /></label>
                <label>API key<Input name="secret" type="password" autoComplete="new-password" spellCheck={false} placeholder={demo ? 'demo-local-test' : 'Paste your API key'} required maxLength={1024}/></label>
                {formError && <p className="alert" role="alert">{formError}</p>}
                <div className="dialog-actions"><DialogClose asChild><Button variant="outline" disabled={busy}>Cancel</Button></DialogClose><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save key'}</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        {fault && <p className="alert" role="alert">{fault}</p>}
        <section className="inventory" aria-label="Saved keys">
          <header className="inventory-head"><span>Saved keys</span><span>{shown.length} {shown.length === 1 ? 'entry' : 'entries'}</span></header>
          {loading ? <p className="empty">Loading…</p> : !shown.length ? <div className="empty"><Archive size={27}/><strong>{query ? 'No matching keys' : 'No keys here yet'}</strong><span>{query ? 'Try a different name or provider.' : 'Use Add key to save your first entry.'}</span></div> :
            <ul>{shown.map(item => <li key={item.id}>
              <Mark name={item.provider} /><div className="entry-name"><strong>{item.label}</strong><span>{item.provider}</span></div>
              <span className="mask" aria-label="Key hidden">••••••••</span>
              <Button variant="outline" className={copied === item.id ? 'copied' : ''} aria-label={'Copy ' + item.label + ' key'} onClick={() => copy(item)}>
                {copied === item.id ? <Check size={15}/> : <Copy size={15}/>}
                {copied === item.id ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="ghost" size="icon" aria-label={'Remove ' + item.label + ' key'} onClick={() => { setFormError(''); setRemoving(item); }}><Trash2 size={16}/></Button>
            </li>)}</ul>}
        </section>
        <footer><KeyRound size={14}/>{demo ? 'Preview data resets on reload.' : 'Keys stay masked until copied. Check your OS clipboard history settings.'}</footer>
        <span className="sr-only" role="status">{announcement}</span>
        <Dialog open={Boolean(removing)} onOpenChange={open => { if (!open && !busy) setRemoving(null); }}>
          <DialogContent busy={busy} onCloseAutoFocus={e => { e.preventDefault(); addButton.current?.focus(); }}>
            <DialogTitle>Remove key?</DialogTitle>
            <DialogDescription>Remove {removing?.label} from this vault. This won’t revoke it with its provider.</DialogDescription>
            {formError && <p className="alert" role="alert">{formError}</p>}
            <div className="dialog-actions"><DialogClose asChild><Button variant="outline" disabled={busy}>Cancel</Button></DialogClose><Button variant="danger" disabled={busy} onClick={remove}>{busy ? 'Removing…' : 'Remove key'}</Button></div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
