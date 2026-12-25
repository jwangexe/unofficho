# Inviting reviewers

Drafts to put in your own words. Start with two or three chemists and one topic, and ask others only once that has worked.

## Someone you know who did olympiad chemistry

> Hi [name], I've built a free chemistry revision site, unofficho.org. The questions are written, but almost none have been
> checked by anyone but me. Would you check five GCSE stoichiometry questions? It should take about 15 minutes, and there's a
> short guide. I'd be glad to credit you on the site if you'd like that.

## Your own chemistry teacher

> Dear [name], I've made a free revision site for chemistry, unofficho.org, which starts at GCSE. Before I suggest it to other
> students I'd like a teacher to check the chemistry. Could you look at five questions and tell me about anything wrong, or
> anything you'd teach differently? I've attached a short guide and the questions.

## A teacher you don't know

> Dear [name], I'm a student, and I run unofficho.org, a free and unofficial chemistry revision site. I'm looking for chemistry
> teachers to check a few GCSE questions each, about 15 minutes' work. If you're willing, I'll send the questions and a short
> guide. If not, no reply is needed.

## When notes come back

1. Fix anything they found, and ask them to look again if the chemistry changed.
2. Mark the questions reviewed on `/review` (only you do this).
3. If they asked for credit, add them to `REVIEWERS` in `src/data/credits.ts`, worded as they asked:
   `{ name: '…', reviewed: 'GCSE stoichiometry' }`. The Credits page lists them from there.
4. Keep their contact details out of this repository, which is public.
