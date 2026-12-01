'use client'

import { useState } from 'react'
import Link from 'next/link'
import styles from './admin.module.css'

export default function AdminNav() {
  const [open, setOpen] = useState(false)

  async function handleLogout() {
    await fetch('/api/auth', { method: 'DELETE' })
    // Pun reload na javnu početnu, da se ukloni admin stanje i keš
    window.location.assign('/')
  }

  const close = () => setOpen(false)

  return (
    <nav className={styles.nav}>
      <div className={styles.navLogo}>
        <Link href="/admin">
          <img src="/logo-transparent.png" alt="Ben Akiba" className={styles.navLogoImg} />
        </Link>
        <span className={styles.navBadge}>Admin</span>
      </div>

      {/* Na telefonu se linkovi skupljaju u ☰ meni */}
      <button
        className={styles.navToggle}
        onClick={() => setOpen(o => !o)}
        aria-label="Meni"
        aria-expanded={open}
      >
        {open ? '✕' : '☰'}
      </button>

      <div className={`${styles.navLinks} ${open ? styles.navLinksOpen : ''}`}>
        <Link href="/" className={styles.navLink} target="_blank" onClick={close}>
          👁 Javni sajt
        </Link>
        <Link href="/admin/standup" className={styles.navLink} onClick={close}>
          🎤 Stand Up
        </Link>
        <Link href="/admin/zurke" className={styles.navLink} onClick={close}>
          🎉 Žurke
        </Link>
        <Link href="/nova-godina" className={styles.navLink} onClick={close}>
          🎆 Nova godina
        </Link>
        <Link href="/admin/events/new" className={styles.navLink} onClick={close}>
          ➕ Novi događaj
        </Link>
        <button className={styles.logoutBtn} onClick={handleLogout}>
          Odjavi se
        </button>
      </div>
    </nav>
  )
}
