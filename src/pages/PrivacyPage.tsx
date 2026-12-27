import { ISSUES_URL } from "../registry/config.ts";
import styles from "./PrivacyPage.module.css";

const VERCEL_ANALYTICS_PRIVACY = "https://vercel.com/docs/analytics/privacy-policy";
const VERCEL_PRIVACY = "https://vercel.com/legal/privacy-notice";
const GITHUB_PRIVACY =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

export function PrivacyPage() {
  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Privacy</h1>
        <p className={styles.updated}>Last updated: December 27, 2026</p>
      </header>

      <section className={styles.section}>
        <h2>Who runs this site</h2>
        <p>
          Aqua Finder is an unofficial tool run by GitHub user <code>yudai-nkt</code>. Questions
          about this policy or your data can be raised on the project's{" "}
          <a href={ISSUES_URL}>GitHub Issues</a>.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Analytics</h2>
        <p>
          This site uses Vercel Web Analytics to count page views. For each page view it records:
        </p>
        <ul>
          <li>the time of the visit;</li>
          <li>
            the page address, without any query string, and its page type (for example, a package
            page);
          </li>
          <li>the referring page, if your browser sends one;</li>
          <li>your approximate location: country, region and possibly city;</li>
          <li>
            your operating system and browser, with their versions, and device type (desktop, mobile
            or tablet).
          </li>
        </ul>
        <p>
          It uses no third-party cookies. Visitors are counted with a hash of the request that is
          discarded after 24 hours, and the data is not tied to individuals or IP addresses. See{" "}
          <a href={VERCEL_ANALYTICS_PRIVACY}>Vercel's Web Analytics privacy documentation</a> for
          details.
        </p>
      </section>

      <section className={styles.section}>
        <h2>What is not collected</h2>
        <p>
          Search terms and the commands you copy are not sent anywhere: analytics sees which pages
          you open, not what you type or copy. There are no accounts, so no account information
          exists.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Stored on your device</h2>
        <p>
          Choices you make on this site, such as which install tool to show and which command
          options to include, are saved in your browser so they persist between visits. Only these
          settings are stored: never search terms, copied commands or anything that identifies you.
          They are never sent anywhere, and clearing this site's data removes them.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Third parties your browser contacts</h2>
        <ul>
          <li>
            <strong>Vercel</strong> hosts this site and provides the analytics above (
            <a href={VERCEL_PRIVACY}>privacy notice</a>).
          </li>
          <li>
            <strong>GitHub</strong>: on each visit your browser downloads the aqua-registry data
            directly from <code>raw.githubusercontent.com</code> (
            <a href={GITHUB_PRIVACY}>privacy statement</a>).
          </li>
        </ul>
        <p>Their own policies apply to those requests.</p>
      </section>

      <section className={styles.section}>
        <h2>Changes</h2>
        <p>
          Changes to this policy are published on this page and in the project's repository history.
        </p>
      </section>
    </article>
  );
}
