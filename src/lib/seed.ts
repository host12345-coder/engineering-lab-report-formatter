import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  citations,
  reportBlocks,
  reportSections,
  reports,
  templates,
  users,
  type ReportBlockData,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";

export const DEMO_EMAIL = "demo@labformat.ai";
export const DEMO_PASSWORD = "Demo1234";

const STANDARD_SECTIONS: { kind: string; heading: string }[] = [
  { kind: "objective", heading: "Objective" },
  { kind: "introduction", heading: "Introduction" },
  { kind: "equipment", heading: "Required Equipment and Software" },
  { kind: "theory", heading: "Theory" },
  { kind: "methodology", heading: "Methodology" },
  { kind: "observations", heading: "Experimental Observations" },
  { kind: "results", heading: "Results" },
  { kind: "discussion", heading: "Discussion" },
  { kind: "conclusion", heading: "Conclusion" },
];

export const TEMPLATE_SEED = [
  {
    slug: "ieee-computer-science-lab",
    name: "IEEE Computer Science Lab Report",
    description:
      "Full IEEE laboratory report for programming and algorithms experiments, with Roman-numeral sections and numbered references.",
    discipline: "Computer Science",
    defaultStyle: "IEEE",
    sectionBlueprint: STANDARD_SECTIONS,
  },
  {
    slug: "ieee-electrical-engineering-lab",
    name: "IEEE Electrical Engineering Lab",
    description:
      "IEEE lab report tuned for circuit analysis and instrumentation, with equipment lists and observation tables.",
    discipline: "Electrical Engineering",
    defaultStyle: "IEEE",
    sectionBlueprint: [
      ...STANDARD_SECTIONS.slice(0, 2),
      { kind: "equipment", heading: "Apparatus and Components" },
      { kind: "theory", heading: "Circuit Theory" },
      { kind: "methodology", heading: "Experimental Procedure" },
      { kind: "observations", heading: "Measurement Observations" },
      { kind: "results", heading: "Calculations and Results" },
      ...STANDARD_SECTIONS.slice(7),
    ],
  },
  {
    slug: "acm-software-engineering-experiment",
    name: "ACM Software Engineering Experiment",
    description:
      "ACM proceedings-style report for software engineering experiments with decimal section numbering and DOI-first references.",
    discipline: "Software Engineering",
    defaultStyle: "ACM",
    sectionBlueprint: [
      { kind: "objective", heading: "Objectives" },
      ...STANDARD_SECTIONS.slice(1),
    ],
  },
  {
    slug: "apa-general-engineering-lab",
    name: "APA General Engineering Lab Report",
    description:
      "APA 7 report with double spacing, unnumbered headings, and author–date citations — ideal for general engineering courses.",
    discipline: "General Engineering",
    defaultStyle: "APA",
    sectionBlueprint: STANDARD_SECTIONS,
  },
  {
    slug: "acm-data-structures-lab",
    name: "ACM Data Structures & Algorithms Lab",
    description:
      "ACM-formatted report for data structure implementations and complexity analysis, including code captures.",
    discipline: "Computer Science",
    defaultStyle: "ACM",
    sectionBlueprint: [
      { kind: "objective", heading: "Aim of the Experiment" },
      { kind: "introduction", heading: "Background" },
      { kind: "theory", heading: "Algorithm Design" },
      { kind: "methodology", heading: "Implementation" },
      { kind: "observations", heading: "Test Cases and Traces" },
      { kind: "results", heading: "Complexity Analysis" },
      { kind: "discussion", heading: "Findings and Trade-offs" },
      { kind: "conclusion", heading: "Conclusion" },
    ],
  },
  {
    slug: "ieee-computer-networks-lab",
    name: "IEEE Computer Networks Lab",
    description:
      "IEEE report for networking experiments: topology diagrams, screenshot figures, packet-capture tables and references.",
    discipline: "Computer Networks",
    defaultStyle: "IEEE",
    sectionBlueprint: [
      { kind: "objective", heading: "Objective" },
      { kind: "introduction", heading: "Introduction" },
      { kind: "equipment", heading: "Network Equipment and Tools" },
      { kind: "theory", heading: "Protocol Background" },
      { kind: "methodology", heading: "Network Configuration" },
      { kind: "observations", heading: "Captures and Observations" },
      { kind: "results", heading: "Throughput Results" },
      { kind: "discussion", heading: "Analysis" },
      { kind: "conclusion", heading: "Conclusion" },
    ],
  },
];

export function standardSections() {
  return STANDARD_SECTIONS.map((s) => ({ ...s }));
}

let seedPromise: Promise<void> | null = null;

/** Idempotent seed: templates + an evaluation-ready demo account. */
export async function ensureSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      for (const template of TEMPLATE_SEED) {
        await db.insert(templates).values(template).onConflictDoNothing();
      }
      await seedDemoUser();
    })().catch((error) => {
      seedPromise = null;
      console.error("[seed] failed", error);
    });
  }
  return seedPromise;
}

async function seedDemoUser() {
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);
  if (existing.length) return;

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const [user] = await db
    .insert(users)
    .values({
      name: "Ayesha Khan",
      email: DEMO_EMAIL,
      passwordHash,
      institution: "Punjab Tianjin University of Technology",
      department: "Department of Software Engineering Technology",
      studentId: "F21-BSCS-018",
      program: "BS Computer Science",
      preferredStyle: "IEEE",
    })
    .onConflictDoNothing()
    .returning({ id: users.id });
  if (!user) return;

  const [template] = await db
    .select({ id: templates.id })
    .from(templates)
    .where(eq(templates.slug, "acm-data-structures-lab"))
    .limit(1);

  const [report] = await db
    .insert(reports)
    .values({
      userId: user.id,
      templateId: template?.id ?? null,
      title: "Implementation and Analysis of Dijkstra's Shortest Path Algorithm",
      style: "IEEE",
      status: "completed",
      course: "CS-302: Design and Analysis of Algorithms",
      subject: "Project 1 (Lab)",
      experimentNumber: "03",
      experimentDate: new Date().toISOString().slice(0, 10),
      studentName: "Ayesha Khan",
      studentId: "F21-BSCS-018",
      instructor: "Dr. Zaigham Mushtaq",
      institution: "Punjab Tianjin University of Technology",
      department: "Department of Software Engineering Technology",
      abstract:
        "This experiment implements Dijkstra's single-source shortest path algorithm using a binary min-heap and evaluates its behaviour on three weighted graphs. Execution time and settled-vertex counts are recorded and compared with the theoretical O((V + E) log V) bound.",
      keywords: "shortest path, Dijkstra, min-heap, graph algorithms, complexity analysis",
    })
    .returning({ id: reports.id });

  if (!report) return;

  const content: Record<string, string> = {
    objective:
      "To implement Dijkstra's single-source shortest path algorithm for non-negative weighted graphs and to verify its running time against the theoretical complexity bound.",
    introduction:
      "Routing and navigation systems must compute the cheapest path between two points in a weighted network. Dijkstra's algorithm solves this single-source problem by repeatedly settling the unvisited vertex with the smallest tentative distance [1].\n\nThis report documents the implementation, the observation protocol, and a comparison of measured execution times with the expected asymptotic bound reported in the literature.",
    equipment:
      "- Personal computer with an Intel Core i5-1135G7 processor and 16 GB RAM\n- Python 3.12.2 with the standard library `heapq` module\n- Visual Studio Code 1.89\n- matplotlib 3.8 for plotting the measurement series",
    theory:
      "Let G = (V, E) be a directed graph with non-negative edge weights w(u, v). The algorithm maintains a tentative distance d[v] for every vertex and relaxes each outgoing edge of the settled vertex with minimum d. Because edge weights are non-negative, once a vertex is settled its distance is final [1].\n\nUsing a binary min-heap for the priority queue, every edge causes at most one decrease-key operation, giving a total running time of O((V + E) log V).",
    methodology:
      "1. Generate random connected graphs with 100, 400, 1600 and 6400 vertices and an average degree of four.\n2. Execute the implementation five times per graph size from a fixed source vertex.\n3. Record the median execution time and the number of settled vertices.\n4. Compare the measured growth rate with the predicted O((V + E) log V) curve.",
    observations:
      "All runs on the largest graph terminated from the source vertex. No negative weights were used; the input generator rejects negative edges. The median execution times are summarised in the observation table, and the shortest-path distances were cross-checked against a brute-force Bellman-Ford implementation.",
    results:
      "The measured execution times follow the predicted growth curve within the expected variance for cache effects. The complete implementation is included as a code capture for reproducibility.",
    discussion:
      "Doubling the vertex count roughly tripled the work per run once the heap operations dominate the constant factor of the inner loop. The heap-based implementation consistently outperformed a linear-scan prototype. Memory remained below 80 MB for all experiments.",
    conclusion:
      "Dijkstra's algorithm with a binary min-heap met the O((V + E) log V) expectation on all tested graphs. Students working with negative edge weights should use Bellman-Ford instead, because the correctness proof of Dijkstra relies on non-negative weights.",
  };

  const insertedSections = await db
    .insert(reportSections)
    .values(
      standardSections().map((section, index) => ({
        reportId: report.id,
        kind: section.kind,
        heading: section.heading,
        content: content[section.kind] ?? "",
        position: index,
      })),
    )
    .returning({ id: reportSections.id, kind: reportSections.kind });

  const sectionByKind = new Map(insertedSections.map((s) => [s.kind, s.id]));

  const blocks: { type: string; caption: string; position: number; sectionId?: number; data: ReportBlockData }[] = [
    {
      type: "equation",
      caption: "",
      position: 0,
      sectionId: sectionByKind.get("theory"),
      data: { latex: "d[v] = \\min\\left(d[v],\\, d[u] + w(u,v)\\right)" },
    },
    {
      type: "equation",
      caption: "",
      position: 1,
      sectionId: sectionByKind.get("theory"),
      data: { latex: "T(V,E) = O\\left((V + E)\\log V\\right)" },
    },
    {
      type: "table",
      caption: "Measured median execution time by graph size",
      position: 0,
      sectionId: sectionByKind.get("observations"),
      data: {
        columns: ["Vertices", "Edges", "Median time (ms)", "Memory (MB)"],
        rows: [
          ["100", "396", "1.8", "12"],
          ["400", "1,584", "9.4", "21"],
          ["1,600", "6,336", "46.2", "37"],
          ["6,400", "25,344", "221.7", "78"],
        ],
      },
    },
    {
      type: "code",
      caption: "Heap-based Dijkstra implementation in Python",
      position: 0,
      sectionId: sectionByKind.get("results"),
      data: {
        language: "python",
        code: [
          "import heapq",
          "",
          "def dijkstra(graph, source):",
          "    distances = {vertex: float('inf') for vertex in graph}",
          "    distances[source] = 0",
          "    queue = [(0, source)]",
          "    settled = set()",
          "",
          "    while queue:",
          "        distance, vertex = heapq.heappop(queue)",
          "        if vertex in settled:",
          "            continue",
          "        settled.add(vertex)",
          "        for neighbour, weight in graph[vertex]:",
          "            candidate = distance + weight",
          "            if candidate < distances[neighbour]:",
          "                distances[neighbour] = candidate",
          "                heapq.heappush(queue, (candidate, neighbour))",
          "",
          "    return distances",
        ].join("\n"),
      },
    },
  ];

  await db.insert(reportBlocks).values(
    blocks.map((block) => ({
      reportId: report.id,
      sectionId: block.sectionId ?? null,
      type: block.type,
      caption: block.caption,
      position: block.position,
      data: block.data,
    })),
  );

  await db.insert(citations).values([
    {
      userId: user.id,
      reportId: report.id,
      type: "journal",
      authors: "Claude E. Shannon",
      title: "A Mathematical Theory of Communication",
      containerTitle: "Bell System Technical Journal",
      publisher: "",
      year: "1948",
      volume: "27",
      issue: "3",
      pages: "379-423",
      doi: "10.1002/j.1538-7305.1948.tb01338.x",
      verificationStatus: "manual",
      verificationMessage: "Imported without a Crossref check. Verify before submission.",
    },
    {
      userId: user.id,
      reportId: report.id,
      type: "book",
      authors: "Thomas H. Cormen; Charles E. Leiserson; Ronald L. Rivest; Clifford Stein",
      title: "Introduction to Algorithms",
      containerTitle: "",
      publisher: "MIT Press",
      year: "2022",
      verificationStatus: "manual",
      verificationMessage: "Entered manually from the course textbook. Add a DOI or URL if available.",
    } as typeof citations.$inferInsert,
  ]);
}
