import Link from "next/link";
import LegalShell from "@/components/legal-shell";
import { getBaseUrl } from "@/lib/env";

const PRIVACY_EMAIL = "hello@justforfun.es";
const UPDATED_AT = "December 19, 2026";

export function isJffLegalSite() {
  return getBaseUrl().replace(/\/$/, "") === "https://openreply.justforfun.es";
}

export function JffPrivacyPolicy() {
  return (
    <LegalShell
      title="OpenReply JFF Privacy Policy"
      description="How Just For Fun 360, S.L. handles data on openreply.justforfun.es."
      updatedAt={UPDATED_AT}
    >
      <section>
        <h2 className="text-xl font-bold text-white">Who operates OpenReply JFF</h2>
        <p className="mt-3">
          Just For Fun 360, S.L. (Spanish tax ID B67452482) operates OpenReply JFF
          from Parc Audiovisual de Catalunya, Spain. Contact us at{" "}
          <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>.
        </p>
        <p className="mt-3">
          Just For Fun handles account administration, service security and
          support. Businesses using OpenReply decide how to run their campaigns
          and manage their Instagram interactions. Just For Fun processes those
          interactions on their behalf to deliver the service.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-white">What we use and why</h2>
        <ul className="mt-3 list-disc space-y-3 pl-5">
          <li>We use email addresses, workspace roles and session data to sign in users and manage their access.</li>
          <li>When a business authorizes Meta access, we use the account identifiers available through its business portfolio to identify the selected Instagram account. We display its profile, media and insights so the team can choose posts for campaigns and review their performance.</li>
          <li>We use comments, Instagram identifiers and usernames to match campaign rules and send configured replies. We retrieve authorized conversations from Meta so workspace members can read and reply in the inbox.</li>
          <li>We keep delivery and diagnostic records to track results, prevent duplicate replies and troubleshoot errors. Tracked campaign links can record click times, pseudonymous identifiers and technical click details.</li>
        </ul>
        <p className="mt-3">
          We process account information to provide and administer the service
          and rely on our legitimate interests in keeping it secure and reliable
          where applicable. Meta provides Instagram data within the permissions
          granted by the authorized account holder. We store access tokens
          encrypted and use them for authorized requests to Meta.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-white">Service providers and backups</h2>
        <p className="mt-3">
          AlphaVPS (DA International Group Ltd.) hosts the application and its
          database in Sofia, Bulgaria. Email delivery services send sign-in links.
          We use Meta to connect Instagram accounts and exchange messages and
          other authorized data through its APIs.
        </p>
        <p className="mt-3">
          Our backup system encrypts daily database backups before sending them
          to Dropbox Advanced. The backup schedule keeps up to 14 copies there.
          Dropbox processes files under its <a href="https://www.dropbox.com/business_agreement">Services Agreement and Data Processing Agreement</a>,
          which provide for international processing and applicable transfer
          safeguards.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-white">Retention, deletion and your rights</h2>
        <p className="mt-3">
          We keep account and campaign data to operate the service and keep
          delivery and diagnostic records for support and security. A workspace
          administrator can disconnect Instagram in Settings to remove the
          stored connection and stop related campaigns. For any other deletion,
          follow the <Link href="/data-deletion">data deletion instructions</Link>.
        </p>
        <p className="mt-3">
          To request access, correction, erasure, restriction, portability or
          objection where applicable, contact{" "}
          <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>. If your request
          concerns a business’s Instagram conversations, you can also contact
          that business. You can complain to the{" "}
          <a href="https://www.aepd.es/">Spanish Data Protection Agency</a>.
        </p>
      </section>
    </LegalShell>
  );
}

export function JffDataDeletion() {
  return (
    <LegalShell
      title="OpenReply JFF Data Deletion"
      description="How to disconnect Instagram or ask Just For Fun 360, S.L. to delete OpenReply JFF data."
      updatedAt={UPDATED_AT}
    >
      <section>
        <h2 className="text-xl font-bold text-white">Disconnect an Instagram account</h2>
        <p className="mt-3">
          Sign in to OpenReply JFF. In Settings, find the Instagram account and
          select Disconnect. This removes its stored connection and stops its
          campaigns. You can revoke the app’s authorization from Instagram or
          Meta’s settings as well.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-white">Request data deletion</h2>
        <p className="mt-3">
          Email <a href={`mailto:${PRIVACY_EMAIL}?subject=OpenReply%20JFF%20data%20deletion`}>{PRIVACY_EMAIL}</a>{" "}
          with the subject <strong>OpenReply JFF data deletion</strong>. Include
          the relevant Instagram username, the workspace name if known, and
          what you want deleted. Workspace administrators should write from
          their OpenReply sign-in address.
        </p>
        <p className="mt-3">
          We may request information to verify your authority or identity. We
          will explain the actions taken and any retention required by law.
          Backup copies expire according to the backup rotation described in
          the <Link href="/privacy">privacy policy</Link>.
        </p>
      </section>
    </LegalShell>
  );
}
