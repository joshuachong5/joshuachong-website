"use client";

import { ArrowIcon } from "@/components/arrow-icon";
import Link from "next/link";
import { useRef } from "react";
import { CourseworkDialog } from "@/components/circuit/coursework-dialog";
import { profile, socialLinks } from "@/data/site";
import circuitStyles from "@/components/circuit/circuit.module.css";

export function SiteHeader({ onHome }: { onHome: () => void }) {
  const courseworkDialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <header id="top" className={circuitStyles.header}>
        <Link href="/" className={circuitStyles.wordmark} aria-label={`${profile.name} home`}
          onNavigate={(event) => {
            event.preventDefault();
            onHome();
          }}>
          {profile.name}
        </Link>
        <nav className={circuitStyles.headerLinks} aria-label="Main navigation">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-controls="cmu-coursework"
            onClick={() => courseworkDialog.current?.showModal()}
          >
            Coursework
          </button>
          <a href={socialLinks.resume}>Résumé</a>
          <a href={socialLinks.email}>Contact <ArrowIcon /></a>
        </nav>
      </header>
      <CourseworkDialog dialogRef={courseworkDialog} />
    </>
  );
}
