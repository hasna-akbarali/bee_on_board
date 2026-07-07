'use client';

import Link from 'next/link';
import { Button } from '@carbon/react';
import { ArrowRight, Upload, Chat, CheckmarkFilled, User } from '@carbon/icons-react';
import styles from './page.module.css';

export default function HomePage() {
  return (
    <div className={styles.root}>
      {/* Hero */}
      <section className={styles.hero}>
        <span className={styles.bigEmoji}>🐝</span>
        <h1 className={styles.heroTitle}>Welcome to BeeOnboard</h1>
        <p className={styles.heroSubtitle}>
          AI-powered onboarding for IBM new hires. HR uploads the materials — the AI does the rest.
        </p>
      </section>

      {/* Role Portals */}
      <section className={styles.portals}>
        {/* New Hire Portal */}
        <div className={styles.portalCard}>
          <div className={styles.portalIconWrap} data-role="newhire">
            <User size={32} />
          </div>
          <h2 className={styles.portalTitle}>I'm a New Hire</h2>
          <p className={styles.portalDesc}>
            Your onboarding tasks have already been prepared by HR. See everything you need to do,
            track your progress, and ask the AI assistant any questions — all in one place.
          </p>
          <ul className={styles.portalFeatures}>
            <li>
              <CheckmarkFilled size={16} className={styles.checkIcon} />
              View your Day 1, Week 1 &amp; Month 1 tasks
            </li>
            <li>
              <CheckmarkFilled size={16} className={styles.checkIcon} />
              Check off tasks as you complete them
            </li>
            <li>
              <CheckmarkFilled size={16} className={styles.checkIcon} />
              Ask the AI chatbot onboarding questions
            </li>
          </ul>
          <div className={styles.portalActions}>
            <Link href="/dashboard">
              <Button kind="primary" renderIcon={ArrowRight}>
                Go to My Dashboard
              </Button>
            </Link>
            <Link href="/chat">
              <Button kind="ghost" renderIcon={Chat}>
                Open AI Assistant
              </Button>
            </Link>
          </div>
        </div>

        <div className={styles.portalDivider}>
          <span>or</span>
        </div>

        {/* HR Portal */}
        <div className={styles.portalCard}>
          <div className={styles.portalIconWrap} data-role="hr">
            <Upload size={32} />
          </div>
          <h2 className={styles.portalTitle}>I'm from HR</h2>
          <p className={styles.portalDesc}>
            Upload onboarding PDFs or paste IBM W3 URLs. BeeOnboard AI will automatically read the
            content, extract tasks, and build the onboarding plan for all new hires.
          </p>
          <ul className={styles.portalFeatures}>
            <li>
              <CheckmarkFilled size={16} className={styles.checkIcon} />
              Upload PDFs or paste onboarding URLs
            </li>
            <li>
              <CheckmarkFilled size={16} className={styles.checkIcon} />
              AI extracts &amp; categorizes tasks automatically
            </li>
            <li>
              <CheckmarkFilled size={16} className={styles.checkIcon} />
              New hires see the results instantly
            </li>
          </ul>
          <div className={styles.portalActions}>
            <Link href="/upload">
              <Button kind="primary" renderIcon={Upload}>
                Upload Onboarding Content
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <p>Built for IBM new hires — aligned with IBM Consulting Advantage principles</p>
      </footer>
    </div>
  );
}
