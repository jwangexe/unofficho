import { useState, type FormEvent } from 'react';
import { Sheet } from '@/ui/Sheet';
import { api, type User } from './api';
import { CountrySelect, Field, primary } from './SignInForm';
import type { HeardFrom } from './heard';
import { HeardFromField } from './HeardFrom';
import { useAccount } from './store';
import { tr } from '@/i18n';

/**
 * The country question for a signed-in student who has not been asked yet: after a first Google sign-in, or for an
 * account made before the question existed. It also asks, optionally, how they found UnoffIChO. It has no way to skip; offline, it closes on Save and asks again next time.
 */
export function CountryPrompt() {
  const user = useAccount((s) => s.user);
  const update = useAccount((s) => s.update);
  const [country, setCountry] = useState('');
  const [heard, setHeard] = useState<HeardFrom[]>([]);
  const [closed, setClosed] = useState(false);
  // An older cached account has no countryAsked at all: wait for the server's answer rather than ask again.
  const open = !!user && user.countryAsked === false && !closed;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setClosed(true);
    const r = await api<{ user: User }>('PATCH', '/api/auth/me', { country, ...(heard.length > 0 && { heard }) });
    if (r.data) update(r.data.user);
  };

  return (
    <Sheet
      open={open}
      title={tr('Where are you studying?')}
      footer={
        <button type="submit" form="country-prompt" className={primary}>
          {tr('Save')}
        </button>
      }
    >
      <form id="country-prompt" onSubmit={submit} className="space-y-3 pb-1">
        <p className="leading-relaxed">{tr("Tell us where you study, then you're all set.")}</p>
        <Field label={tr('Country')}>{(id) => <CountrySelect id={id} value={country} onChange={setCountry} />}</Field>
        <p className="text-xs text-muted">{tr('Only counted in totals, to see where UnoffIChO is used. You can change it in Settings.')}</p>
        <HeardFromField value={heard} onChange={setHeard} />
      </form>
    </Sheet>
  );
}
