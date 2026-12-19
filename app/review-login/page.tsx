import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { REVIEW_ORIGIN, reviewConfig } from "@/lib/review-access";
import { createReviewSession } from "@/lib/review-session";
import { siteClass } from "@/components/site/shell";
import "../site.css";

export const metadata: Metadata = {
  title: "Review sign-in · OpenReply JFF",
  robots: { index: false, follow: false },
};

async function login(form: FormData) {
  "use server";
  if ((await headers()).get("origin") !== REVIEW_ORIGIN || !reviewConfig()) notFound();
  const session = await createReviewSession(form.get("username"), form.get("password"));
  if (!session) redirect("/review-login?error=1");
  (await cookies()).set("__Secure-authjs.session-token", session.sessionToken, {
    secure: true, httpOnly: true, sameSite: "lax", path: "/", expires: session.expires,
  });
  redirect("/dashboard");
}

export default async function ReviewLogin({
  searchParams,
}: { searchParams: Promise<{ error?: string }> }) {
  await connection();
  if (!reviewConfig()) notFound();
  const failed = (await searchParams).error === "1";
  return (
    <main className={siteClass + " auth"}>
      <div className="auth-card" style={{ width: "100%", maxWidth: 416 }}>
        <div>
          <div className="auth-head">
            <h1 className="heading-5">OpenReply JFF</h1>
            <p className="body-6">Sign in to the Meta review workspace with the credentials in the review instructions.</p>
          </div>
          {failed && <p role="alert" className="notice body-6">Check your credentials or try again in a minute.</p>}
          <form action={login}>
            <div className="field">
              <label htmlFor="username">Username</label>
              <input className="input" id="username" name="username" autoComplete="username" required />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <button type="submit" className="btn btn-primary button-md">Sign in</button>
          </form>
        </div>
      </div>
    </main>
  );
}
