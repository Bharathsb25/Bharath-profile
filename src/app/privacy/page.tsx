import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PrivacyAnalyticsToggle from "@/components/analytics/PrivacyAnalyticsToggle";
import { profile } from "@/data/profile";
import { storageItems } from "@/data/storageItems";

export const metadata: Metadata = {
  title: "Privacy Policy — Bharath Sathiskumar",
  description:
    "How personal data submitted through this portfolio site is collected, used, and stored.",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-lg font-bold text-foreground">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-muted">
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Privacy
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-muted">Last updated: December 2026</p>

          <p className="mt-8 text-sm leading-7 text-muted">
            This is my personal portfolio site. I try to collect as little
            information as possible — only what I need to reply to you. This
            page explains exactly what is collected and why.
          </p>

          <Section title="1. Information you choose to give me">
            <p>
              If you fill in the contact form, request my phone number, or
              leave your details with the chat assistant, I receive the details you enter: your{" "}
              <strong className="text-foreground">name</strong> and{" "}
              <strong className="text-foreground">email</strong> (required),
              and optionally your{" "}
              <strong className="text-foreground">phone number</strong>,{" "}
              <strong className="text-foreground">company/role</strong>, and{" "}
              <strong className="text-foreground">message</strong>.
            </p>
            <p>
              I use this <em>only</em> to respond to you about the role, project,
              or enquiry. I do not send marketing emails, and I never sell or
              share your details with third parties.
            </p>
          </Section>

          <Section title="2. Anonymous usage analytics">
            <p>
              I run first-party analytics on this site (alongside Vercel Web
              Analytics) to see how many people visit, which pages and
              sections they use, roughly which country or city they&apos;re in,
              and how they found the site (for example, LinkedIn or Google).
              This helps me understand what&apos;s useful and what to improve.
            </p>
            <p>
              <strong className="text-foreground">
                It only runs if you accept it.
              </strong>{" "}
              Until you choose Accept on the banner (or turn it on below),
              nothing is recorded and no analytics ID is stored in your
              browser. If you decline, you won&apos;t be asked again.
            </p>
            <p>
              It&apos;s built to collect as little as possible:
            </p>
            <ul className="ml-4 list-disc space-y-2">
              <li>
                Questions you type into the chat assistant are saved
                anonymously so I can improve its answers and my services.
                Email addresses, phone numbers and links are removed before
                saving, and details you give when asking me to contact you
                are never stored here.
              </li>
              <li>
                You&apos;re identified only by a random, anonymous ID stored in
                your browser — never your name, email, or account.
              </li>
              <li>
                Your IP address is encrypted (AES-256) before it&apos;s stored, used only to help detect abuse, and is automatically deleted with everything else after ~400 days — never shown to anyone but me.
              </li>
              <li>
                Location (country/city) and device type are recorded, but not
                anything that identifies you personally — no fingerprinting,
                no cross-site tracking, no ad networks.
              </li>
              <li>
                I never capture what you type into forms — only that a form
                was started, submitted, or failed.
              </li>
              <li>Data is kept for about 400 days, then automatically deleted.</li>
            </ul>
            <p>
              Only I can see this data, through a password-protected
              dashboard.
            </p>
            <p>
              I also use Google Tag Manager, which can load Google Analytics
              (GA4) and follows Google&apos;s standard cookie-based analytics
              practices. It receives the same anonymous events described
              above (pages viewed, sections, button/link clicks, downloads,
              form outcomes) — never raw form contents, passwords, or your
              IP address. Google&apos;s consent settings start as
              &quot;denied&quot; and only change if you accept analytics, and
              advertising storage stays denied either way.
            </p>
            <PrivacyAnalyticsToggle />
          </Section>

          <Section title="3. Cookies and browser storage">
            <p>
              This is everything the site stores in your browser. Most of it
              is local or session storage rather than cookies, but it&apos;s
              listed here the same way. Vercel Web Analytics doesn&apos;t
              store anything in your browser. You can change your cookie
              choices at any time from the cookie banner, and clearing your
              browser&apos;s site data removes all of these.
            </p>
            <div className="-mx-6 overflow-x-auto px-6 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[40rem] border-collapse text-left text-xs leading-5">
                <caption className="sr-only">
                  Cookies and browser storage used by this site
                </caption>
                <thead>
                  <tr className="border-b border-line text-foreground">
                    <th scope="col" className="py-2 pr-3 font-semibold">Name</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Type</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Stored as</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">Kept for</th>
                    <th scope="col" className="py-2 font-semibold">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {storageItems.map((item) => (
                    <tr key={item.name} className="border-b border-line align-top">
                      <th scope="row" className="py-2 pr-3 font-normal">
                        <code className="text-foreground">{item.name}</code>
                        <span className="block text-muted">{item.setBy}</span>
                      </th>
                      <td className="py-2 pr-3">{item.category}</td>
                      <td className="py-2 pr-3">{item.where}</td>
                      <td className="py-2 pr-3">{item.kept}</td>
                      <td className="py-2">{item.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="4. Who else handles your data">
            <ul className="ml-4 list-disc space-y-2">
              <li>
                <strong className="text-foreground">Web3Forms</strong> — passes
                your form submission on to my email inbox.
              </li>
              <li>
                <strong className="text-foreground">Consentin</strong> (Grey
                Swift Pvt. Ltd.) — runs the cookie banner and records your
                cookie choices.
              </li>
              <li>
                <strong className="text-foreground">Google</strong> — receives
                anonymous analytics events through Google Tag Manager, as
                described above.
              </li>
              <li>
                <strong className="text-foreground">Vercel</strong> — hosts
                this site, provides its own anonymous Web Analytics, and
                hosts the database (via its Neon Postgres integration) that
                stores the first-party analytics described above.
              </li>
            </ul>
            <p>
              These are used purely to operate this site. No one else
              receives your information.
            </p>
          </Section>

          <Section title="5. How long I keep it">
            <p>
              Form submissions arrive as emails in my personal inbox and are
              kept only as long as they are relevant to our conversation. You
              can ask me to delete them at any time.
            </p>
          </Section>

          <Section title="6. Your rights">
            <p>
              You can ask me to show you what I hold about you, correct it, or
              delete it entirely — just email me and I will action it. If you
              are in the EU/UK (GDPR) or India (DPDP Act), these rights apply to
              you by law, but I am happy to honour them for anyone who asks.
            </p>
          </Section>

          <Section title="7. Contact">
            <p>
              Questions about anything on this page? Email me at{" "}
              <a
                href={`mailto:${profile.email}`}
                className="font-medium text-accent hover:underline"
              >
                {profile.email}
              </a>
              .
            </p>
          </Section>

          <div className="mt-12">
            <a
              href="/"
              className="text-sm font-semibold text-accent hover:underline"
            >
              ← Back to homepage
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
