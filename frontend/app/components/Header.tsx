'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from '../page.module.css';
import { useAuth } from '../context/AuthContext';
import { useSession, signOut } from 'next-auth/react';
import { FileDown, Menu, X, LogIn, LogOut } from 'lucide-react';

export default function Header() {
  const { openAuthModal } = useAuth();
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className={styles.header}>
      <div className={styles.headerContainer}>
        {/* Brand Logo */}
        <Link href="/" className={styles.logo} aria-label="Pressora Home">
          <div className={styles.logoIconWrapper}>
            <FileDown size={18} strokeWidth={2.2} className={styles.logoIcon} />
          </div>
          <span className={styles.logoText}>Pressora</span>
        </Link>

        {/* Center Navigation Links */}
        <nav className={styles.navLinks} aria-label="Main Navigation">
          <a
            href="#compress"
            onClick={(e) => scrollToSection(e, 'compress')}
            className={styles.navLink}
          >
            Compress
          </a>
          <a
            href="#features"
            onClick={(e) => scrollToSection(e, 'features')}
            className={styles.navLink}
          >
            Features
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => scrollToSection(e, 'how-it-works')}
            className={styles.navLink}
          >
            How it Works
          </a>
        </nav>

        {/* Right CTA / Auth Buttons */}
        <div className={styles.authNav}>
          {session?.user ? (
            <div className={styles.userProfile}>
              <div className={styles.avatar} aria-hidden="true">
                {session.user.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className={styles.userDetails}>
                <span className={styles.userName}>{session.user.name || session.user.email}</span>
              </div>
              <button
                className={styles.logoutBtn}
                onClick={() => signOut()}
                title="Sign out of Pressora"
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className={styles.authActionGroup}>
              <button
                className={styles.signInBtn}
                onClick={openAuthModal}
                type="button"
              >
                <LogIn size={15} />
                <span>Sign In</span>
              </button>
              <a
                href="#compress"
                onClick={(e) => scrollToSection(e, 'compress')}
                className="btn-primary"
                style={{ padding: '8px 16px', fontSize: '0.9rem' }}
              >
                Get Started
              </a>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            className={styles.mobileMenuToggle}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className={styles.mobileMenuDropdown}>
          <a
            href="#compress"
            onClick={(e) => scrollToSection(e, 'compress')}
            className={styles.mobileNavLink}
          >
            Compress
          </a>
          <a
            href="#features"
            onClick={(e) => scrollToSection(e, 'features')}
            className={styles.mobileNavLink}
          >
            Features
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => scrollToSection(e, 'how-it-works')}
            className={styles.mobileNavLink}
          >
            How it Works
          </a>

          <div className={styles.mobileAuthRow}>
            {session?.user ? (
              <button
                className="btn-secondary"
                onClick={() => {
                  signOut();
                  setMobileMenuOpen(false);
                }}
                style={{ width: '100%' }}
              >
                Sign Out ({session.user.name || 'User'})
              </button>
            ) : (
              <div style={{ display: 'flex', gap: '0.75rem', width: '100%' }}>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    openAuthModal();
                    setMobileMenuOpen(false);
                  }}
                  style={{ flex: 1 }}
                >
                  Sign In
                </button>
                <a
                  href="#compress"
                  onClick={(e) => scrollToSection(e, 'compress')}
                  className="btn-primary"
                  style={{ flex: 1 }}
                >
                  Get Started
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
