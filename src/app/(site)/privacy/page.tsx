import type { Metadata } from "next";
import LegalPage, { Contact } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy policy — Amora" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="6 December 2026">
      <p>This page explains what Amora collects, why, and what you can do about it. We keep it short and plain.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> your email address and a scrambled (hashed) copy of your password. We never see your real password.</li>
        <li><strong>Profile:</strong> name, birth date, gender, who you want to meet, city, bio and the photos you upload.</li>
        <li><strong>Verification selfie:</strong> used only by our team to check you are the person in your photos. It is never shown to other members.</li>
        <li><strong>Activity:</strong> who you like or pass, your matches and your messages, so the app can work.</li>
        <li><strong>Payments:</strong> what you bought and the reference from eSewa or Khalti. Your wallet PIN and card details stay with eSewa or Khalti; we never receive them.</li>
        <li><strong>Reports and blocks</strong> you make, to keep members safe.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To show your profile to other members and show you theirs.</li>
        <li>To run matches, chat, Premium, coins and the free daily limits.</li>
        <li>To check payments with eSewa or Khalti before giving you what you paid for.</li>
        <li>To review reports, verify selfies and remove people who break the rules.</li>
        <li>To send account emails, such as password reset links.</li>
      </ul>
      <p>We do not sell your data and we do not show you third-party ads.</p>

      <h2>Who can see what</h2>
      <p>Other members see your profile photos, first name, age, city, bio and blue tick. Your email, birth date, selfie and payments are never shown. Only you and your match can read your chat. Our team can look at accounts, messages and photos when a report is made or the law requires it.</p>

      <h2 id="cookies">Cookies</h2>
      <p>We use one cookie that keeps you logged in. It is needed for the site to work. We do not use advertising or tracking cookies.</p>

      <h2>How long we keep it</h2>
      <p>We keep your data while your account is open. You can delete your account yourself from your Profile page: this removes your profile, photos, selfie, matches, messages and purchase history from Amora. eSewa and Khalti keep their own record of your payments.</p>

      <h2>Your choices</h2>
      <ul>
        <li>Edit your profile and photos at any time.</li>
        <li>Block anyone; they will no longer see you or message you.</li>
        <li>Delete your account from your Profile page, or ask for a copy of your data by writing to <Contact />.</li>
      </ul>

      <h2>Age</h2>
      <p>Amora is only for people aged 18 or over. We remove accounts that belong to anyone younger.</p>

      <h2>Changes</h2>
      <p>If we change this policy we will update the date at the top. Big changes will also be shown in the app.</p>

      <h2>Contact</h2>
      <p>Questions about privacy: <Contact />.</p>
    </LegalPage>
  );
}
