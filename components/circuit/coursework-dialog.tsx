import type { RefObject } from "react";
import styles from "./math-exhibit.module.css";

const courses = [
  {
    code: "15-151",
    title: "Mathematical Foundations for Computer Science",
    href: "https://www.csd.cs.cmu.edu/course/15151/f25",
    description: "Develops proof-writing skills through logic, sets, induction, and combinatorics.",
  },
  {
    code: "21-241",
    title: "Matrices and Linear Transformations",
    href: "https://www.math.cmu.edu/~handron/21_241/info.html",
    description: "Introduces linear algebra through systems of equations, vector spaces, changes of basis, and eigenvalues and eigenvectors.",
  },
  {
    code: "15-122",
    title: "Principles of Imperative Computation",
    href: "https://www.cs.cmu.edu/~15122/",
    description: "Uses contracts and invariants to implement and reason about data structures and algorithms in C0 and C.",
  },
  {
    code: "15-150",
    title: "Principles of Functional Programming",
    href: "https://www.cs.cmu.edu/~15150/",
    description: "Covers typed functional programming in Standard ML, reasoning about program behavior, and analyzing parallel performance.",
  },
  {
    code: "15-251",
    title: "Great Ideas in Theoretical Computer Science",
    href: "https://www.csd.cs.cmu.edu/course/15251/f25",
    description: "Uses mathematical proofs and models of computation to study which problems algorithms can solve and how efficiently.",
  },
  {
    code: "15-213",
    title: "Introduction to Computer Systems",
    href: "https://www.cs.cmu.edu/~213/",
    description: "Explores how programs run on real machines, from machine code and memory to networking and concurrency.",
  },
  {
    code: "07-280",
    title: "Artificial Intelligence and Machine Learning I",
    href: "https://www.cs.cmu.edu/~07280/",
    description: "Introduces search, regression, and neural networks through Python implementations and discussion of responsible AI development.",
  },
  {
    code: "15-259",
    title: "Probability and Computing",
    href: "https://www.cs.cmu.edu/~fsaad/teaching/15259-f25/",
    description: "Applies probability, random variables, and statistical estimation to computing problems such as randomized algorithms and machine learning.",
  },
];

export function CourseworkDialog({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog
      ref={dialogRef}
      id="cmu-coursework"
      className={styles.exhibit}
      aria-labelledby="cmu-coursework-title"
      onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }}
    >
      <header className={`${styles.header} sticky top-0 z-10`}>
        <h2 id="cmu-coursework-title">CMU Coursework</h2>
        <form method="dialog">
          <button className={styles.control}>Close</button>
        </form>
      </header>
      <ul role="list" className={`${styles.body} divide-y divide-[var(--line)]`}>
        {courses.map(({ code, title, href, description }) => (
          <li key={code} className="py-3 first:pt-0 last:pb-0">
            <h3 className="text-base leading-snug font-semibold">
              <a href={href}>
                <span className="mr-2 font-mono text-xs whitespace-nowrap">{code}</span>{" "}
                {title}
              </a>
            </h3>
            <p className="mt-1 text-sm">{description}</p>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
