import Link from "next/link";
import type { ReactNode } from "react";
import { Logo, Icon } from "@/components/ui";

export function AuthLayout({
  title,
  subtitle,
  children,
  aside,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[var(--navy)] p-10 lg:flex">
        <div className="hero-grid absolute inset-0 opacity-40" />
        <div className="relative">
          <Link href="/">
            <Logo light />
          </Link>
        </div>
        <div className="relative max-w-md">
          <p className="section-label text-white/50">Engineering lab reports</p>
          <h2 className="font-display mt-3 text-[34px] font-semibold leading-[1.15] text-white">
            Formatting marks are lost marks. Stop losing them.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/65">
            LabFormat AI numbers your headings, captions, equations and references, checks DOIs against
            Crossref, and exports submission-ready IEEE, ACM or APA documents as Word and PDF.
          </p>
          <ul className="mt-7 space-y-3">
            {[
              "Automatic heading, table, figure and equation numbering",
              "Crossref DOI validation before anything is marked verified",
              "Syntax-highlighted code, LaTeX equations and uploaded figures",
              "Editable .docx and print-quality .pdf exports in one click",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-white/80">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/12 text-[#7dd3c7]">
                  <Icon name="check" size={13} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative flex items-center gap-3 text-[11px] text-white/45">
          <span className="badge border-white/15 bg-white/10 text-white/70">Project #018</span>
          <span>Punjab Tianjin University of Technology · Software Engineering Technology</span>
        </div>
      </div>

      <div className="flex min-h-screen flex-col justify-center bg-white px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/">
              <Logo />
            </Link>
            <Link href="/" className="text-xs font-medium text-slate-500 hover:text-[var(--navy)]">
              Home
            </Link>
          </div>
          <h1 className="font-display text-[28px] font-semibold text-[var(--navy)]">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-7">{children}</div>
          {aside && <div className="mt-6">{aside}</div>}
        </div>
      </div>
    </div>
  );
}
