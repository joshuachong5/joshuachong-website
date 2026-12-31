export const researchPublications = [
  {
    id: "research-vr-ar" as const,
    shortTitle: "VR and AR workplaces",
    posterTheme: "VR & AR IN THE WORKPLACE",
    question: ["Who can participate,", "and how do we keep", "them safe?"],
    answer:
      "Design immersive workplaces for people with different access needs, set rules to protect workers from surveillance, and explain what data employers collect and why.",
    topics: "Accessibility and safety",
    dataCollected: ["Head motion", "Eye gaze", "Room scans"],
    posterAccent: "#77d5c4",
    posterVenue: "IHSI 2025",
    title:
      "Ethical Implications of Virtual and Augmented Reality in Workspaces: Challenges and Opportunities to Promote Inclusion and Safety",
    venue: "IHSI 2025 Conference Proceedings",
    role: "Researcher and Co-Author",
    institution: { name: "Metavethics Institute", href: "https://www.metavethics.com/" },
    period: "May 2024 – February 2025",
    summary:
      "I co-wrote the IHSI 2025 conference paper, reviewed 300+ academic papers to identify safety and inclusion risks in immersive workplaces, and coordinated team check-ins to keep the submission on schedule.",
    takeaways: [
      "Accessibility barriers and biased design can exclude workers, especially people with disabilities.",
      "Persistent tracking can turn into employee surveillance, and prolonged headset use can affect physical and mental well-being.",
      "The paper recommends accessible design from the start, clear workplace rules, and transparency about what data is collected, used, and stored.",
    ],
    href: "https://doi.org/10.54941/ahfe1005839",
    linkLabel: "Read the IHSI conference paper",
  },
  {
    id: "research-autonomous-vehicles" as const,
    shortTitle: "Self-driving car data ethics",
    posterTheme: "DATA ETHICS IN SELF-DRIVING CARS",
    question: ["What does the car know", "about you, and who can", "access it?"],
    answer:
      "Self-driving cars can record where you travel and what their cameras see, so operators should tell riders what they collect, who can access it, and what choices riders have.",
    topics: "Privacy, security, and transparency",
    dataCollected: ["Road imagery", "GPS position", "Speed"],
    posterAccent: "#f2bd77",
    posterVenue: "NHSJS · 2024",
    title: "A Literature Review of Data Ethics in Autonomous Vehicles",
    venue: "National High School Journal of Science · 2024",
    role: "Independent Researcher and Author",
    period: "August 2023 – November 2023",
    summary:
      "Collected and reviewed research on data privacy, cybersecurity, and transparency in autonomous vehicles. Examined how human psychology shapes perceptions of autonomous systems.",
    takeaways: [
      "Anonymization has limits, and greater vehicle connectivity creates more opportunities for collected data to be misused.",
      "The review calls for stronger cybersecurity and clearer explanations of what vehicle data is collected and how it is used.",
      "It proposes a short online course covering data collection, use, and passengers’ choices, and calls for research to test whether that education helps.",
    ],
    href: "https://nhsjs.com/2024/a-literature-review-of-data-ethics-in-autonomous-vehicles/",
    linkLabel: "Read the journal article",
  },
];

export type ResearchPublication = (typeof researchPublications)[number];
