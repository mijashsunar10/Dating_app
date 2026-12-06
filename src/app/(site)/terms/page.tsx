import type { Metadata } from "next";
import { FREE, products } from "@/lib/catalog";
import LegalPage, { Contact } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms of use — Amora" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="6 December 2026">
      <p>By creating an Amora account you agree to these terms. Please read them; they are short.</p>

      <h2>Who can join</h2>
      <ul>
        <li>You must be 18 or older.</li>
        <li>One account per person. Your profile must be about you, with your own recent photos.</li>
        <li>Keep your password private. You are responsible for what happens on your account.</li>
      </ul>

      <h2 id="community">Community guidelines</h2>
      <p>Be kind and honest. You must not:</p>
      <ul>
        <li>Harass, threaten, insult or pressure anyone, or send sexual content to someone who has not asked for it.</li>
        <li>Pretend to be someone else, use fake photos, or lie about your age.</li>
        <li>Ask for money, sell anything, advertise, or send spam or links to scams.</li>
        <li>Share another member&apos;s photos, messages or personal details outside Amora without their permission.</li>
        <li>Post anything illegal in Nepal, or hateful content about caste, religion, ethnicity, gender or sexuality.</li>
      </ul>
      <p>If someone breaks these rules, report them. We may warn, suspend or permanently ban accounts that break them, without a refund.</p>

      <h2>Free and paid features</h2>
      <ul>
        <li>Free accounts can see and like {FREE.swipesPerDay} people a day. Chat needs Premium, or one chat can be unlocked with coins.</li>
        <li>Premium costs Rs {products.premium_1m.price} for 1 month or Rs {products.premium_3m.price} for 3 months. It does not renew automatically: you pay again when you want more time.</li>
        <li>Coins are used for Super Likes, Boosts and unlocking a chat. Coins have no cash value and cannot be transferred or exchanged for money.</li>
        <li>Payments are made through eSewa or Khalti. Your purchase is added once eSewa or Khalti confirms the payment to us.</li>
        <li>Because Premium and coins start working straight away, payments are not refunded, except where the law requires or when we charged you by mistake. If a payment went through but you did not get what you paid for, contact us with the eSewa or Khalti reference and we will fix it.</li>
      </ul>

      <h2>Your content</h2>
      <p>You own the photos and words you post. You allow Amora to show them to other members inside the app so the service can work. We can remove content that breaks these terms.</p>

      <h2>Meeting people</h2>
      <p>We check selfies, review reports and ban people who break the rules, but we cannot check everyone&apos;s background or promise how anyone will behave. Meet in public, tell a friend, and never send money to someone you met online. Read our safety tips before a first date.</p>

      <h2>Closing your account</h2>
      <p>You can delete your account at any time from your Profile page. We may close accounts that break these terms.</p>

      <h2>Limits</h2>
      <p>Amora is provided as it is. We work to keep it running and safe, but we cannot promise it will always be available or that you will find a match. As far as the law allows, we are not responsible for what members do on or off the app.</p>

      <h2>Changes and law</h2>
      <p>We may update these terms and will change the date at the top when we do. These terms follow the laws of Nepal.</p>

      <h2>Contact</h2>
      <p>Questions: <Contact />.</p>
    </LegalPage>
  );
}
