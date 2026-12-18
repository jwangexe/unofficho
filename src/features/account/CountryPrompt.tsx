import { useState, type FormEvent } from 'react';
import { Sheet } from '@/ui/Sheet';
import { api, type User } from './api';
import { CountrySelect, Field, primary } from './SignInForm';
import { useAccount } from './store';

/**
 * The country question for a signed-in student who has not been asked yet: after a first Google sign-in, or for an
 * account made before the question existed. Saving or closing both count as answered, on every device.
 */
export function CountryPrompt() {
  const user = useAccount((s) => s.user);
  const update = useAccount((s) => s.update);
  const [country, setCountry] = useState('');
  const [closed, setClosed] = useState(false);
  // An older cached account has no countryAsked at all: wait for the server's answer rather than ask again.
  const open = !!user && user.countryAsked === false && !closed;

  const answer = async (code: string) => {
    setClosed(true);
    const r = await api<{ user: User }>('PATCH', '/api/auth/me', { country: code });
    if (r.data) update(r.data.user);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void answer(country);
  };

  return (
    <Sheet
      open={open}
      onClose={() => void answer('')}
      title="Where are you studying?"
      footer={
        <button type="submit" form="country-prompt" className={primary}>
          {country ? 'Save' : 'Skip'}
        </button>
      }
    >
      <form id="country-prompt" onSubmit={submit} className="space-y-3 pb-1">
        <p className="leading-relaxed">One optional question, then you're all set.</p>
        <Field label="Country (optional)">{(id) => <CountrySelect id={id} value={country} onChange={setCountry} />}</Field>
        <p className="text-xs text-muted">Only counted in totals, to see where UnoffIChO is used. You can change it in Settings.</p>
      </form>
    </Sheet>
  );
}
