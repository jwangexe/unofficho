import { Link } from 'react-router';
import { TITLES } from '@/app/seo';
import { Page } from '@/ui/Page';
import { useDocumentTitle } from '@/ui/useDocumentTitle';

const h2 = 'pt-3 text-lg font-semibold text-text';
const link = 'text-accent underline underline-offset-4';

/** What an account stores and why. Keep it in step with worker/auth.ts and worker/progress.ts. */
export default function Privacy() {
  useDocumentTitle(TITLES.privacy);
  return (
    <Page title="Privacy">
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p>Last updated 30 December 2026.</p>
        <p>
          UnoffIChO needs an account for practice, so your progress follows you between your phone and your computer. This page lists
          everything that account stores.
        </p>

        <h2 className={h2}>What is stored</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Your email address, the name you chose and when you made the account. The name is only shown to you, unless you help run the
            site (below).
          </li>
          <li>The country you chose, and whether we have asked. You can change it in Settings.</li>
          <li>How you found UnoffIChO, if you told us. It is only counted in totals.</li>
          <li>
            Your password, scrambled so that it cannot be read back, not even by us. If you sign in with Google, we store Google's ID for
            your account instead.
          </li>
          <li>
            Your progress: your answers, the kind of mistake in a wrong one, when each question is next due, which lessons and past-paper
            questions you have done, your level, your settings and when each was last changed, and the questions you flagged, with your
            notes.
          </li>
          <li>Which devices are signed in, so you stay signed in for 60 days or until you sign out.</li>
          <li>
            To protect your account: how many wrong passwords were just tried, until when sign-in is locked, and when you were last sent an
            email.
          </li>
          <li>
            How long you use the app each day: the minutes it is open, in front and in use while you are signed in. Only the daily total is
            sent, not which pages you opened.
          </li>
          <li>
            If the author has asked you to review questions: which levels you review, what you say about each question, and the answer you
            typed. The author sees these with your name and email.
          </li>
          <li>
            If the author has given you admin tools, such as reading suggestions or seeing totals: which ones. The author sees these with
            your name and email.
          </li>
          <li>
            When an account is made, an account email is asked for or a suggestion is sent, a scrambled form of your network address, to
            stop too many at once. It counts for an hour, and is not linked to your account.
          </li>
        </ul>
        <p>
          A suggestion is stored apart from your account: its type, your message, the name or contact you add if you want a reply, the page
          you sent it from and the time. The author reads it, and so can people the author has chosen to help. Deleting your account does
          not delete it; send another to ask for that.
        </p>

        <h2 className={h2}>What it is used for</h2>
        <p>
          To sign you in, to keep your progress in step across devices, and to email you a link to confirm your address or reset your
          password. Countries, daily minutes and progress are also added up into totals (how many students, from where, for how long) that
          only the site's author, and people the author has chosen to help, can see; the totals never include names or emails. There are no
          adverts or third-party analytics, and nothing is sold or shared. The one cookie is the one that keeps you signed in.
        </p>

        <h2 className={h2}>Who handles it</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Cloudflare runs the website and the database it is stored in.</li>
          <li>Resend sends the account emails.</li>
          <li>Google, only if you choose "Continue with Google".</li>
        </ul>

        <h2 className={h2}>Your choices</h2>
        <p>
          Signing out removes your progress from that device; it stays in your account.{' '}
          <Link to="/settings" className={link}>
            Settings
          </Link>{' '}
          → Delete account deletes your account and everything saved to it, straight away. Progress can also be exported as a file from the{' '}
          <Link to="/progress" className={link}>
            Progress page
          </Link>
          .
        </p>
        <p>If you are under 13, ask a parent or guardian before you create an account.</p>
        <p>Questions about your data: send a message with the speech-bubble button at the top of any page.</p>
      </div>
    </Page>
  );
}
