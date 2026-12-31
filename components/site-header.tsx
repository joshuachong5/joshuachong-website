"use client";

import { ArrowIcon } from "@/components/arrow-icon";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { CourseworkDialog } from "@/components/circuit/coursework-dialog";
import { profile, socialLinks } from "@/data/site";
import circuitStyles from "@/components/circuit/circuit.module.css";

export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const courseworkDialog = useRef<HTMLDialogElement>(null);

  if (pathname === "/circuit") {
    return (
      <>
        <header id="top" className={circuitStyles.header}>
          <Link href="/" className={circuitStyles.wordmark} aria-label={`${profile.name} home`}>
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

  const navItems = isHome
    ? [
        { href: "/#top", label: "Home" },
        { href: "#introduction", label: "About" },
        { href: "#experience", label: "Experience" },
        { href: "#projects", label: "Projects" },
      ]
    : [
        { href: "/#top", label: "Home" },
        { href: "/#introduction", label: "About" },
        { href: "/#experience", label: "Experience" },
        { href: "/#projects", label: "Projects" },
      ];

  return (
    <header id="top" className="sticky top-0 z-50 border-b border-slate-200/80 bg-[#f9f7f3]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/#top"
          className="shrink-0 text-[0.8rem] font-semibold tracking-[-0.02em] text-slate-950 transition-colors hover:text-teal-800"
          aria-label={`${profile.name} home`}
        >
          {profile.name}
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-[0.65rem] font-medium uppercase tracking-[0.06em] text-slate-600 sm:justify-center sm:gap-2 sm:text-[0.72rem] sm:tracking-[0.14em] md:gap-4"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-1.5 py-1.5 transition-all duration-200 hover:bg-slate-900 hover:text-white sm:px-2.5"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <a
          href={socialLinks.resume}
          className="hidden shrink-0 items-center rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-900 hover:bg-slate-950 hover:text-white sm:inline-flex"
        >
          Resume
        </a>
      </div>
    </header>
  );
}
