import type { TopicCourse, TopicGroup } from "../topic.js";
import { SD_LESSONS } from "./lessons.js";

// System design, from estimates and building blocks to whole case studies.
// Practice links point at sections of the System Design Primer
// (github.com/donnemartin/system-design-primer, CC BY 4.0) and a few other
// stable free pages. The lessons are written for Sensei.

const PRIMER = "https://github.com/donnemartin/system-design-primer";
const readme = (anchor: string) => `${PRIMER}#${anchor}`;
const solution = (name: string) => `${PRIMER}/blob/master/solutions/system_design/${name}/README.md`;

const groups: TopicGroup[] = [
  {
    id: "sd-foundations",
    name: "Foundations and estimation",
    about: "Scalability, latency, availability and back-of-the-envelope numbers.",
    practice: [
      { key: "p:sd-perf-scale", title: "Performance vs scalability", url: readme("performance-vs-scalability"), difficulty: "Easy", note: "Read, then explain the difference in two sentences." },
      { key: "p:sd-latency-numbers", title: "Latency numbers every programmer should know", url: readme("latency-numbers-every-programmer-should-know"), difficulty: "Easy", note: "Memorise the orders of magnitude, not the exact values." },
      { key: "p:sd-powers-of-two", title: "Powers of two table", url: readme("powers-of-two-table"), difficulty: "Easy", note: "Estimate storage for 100 million users at 1 KB each." },
    ],
  },
  {
    id: "sd-networking",
    name: "Networking, HTTP and DNS",
    about: "How a request finds a server and travels there: DNS, TCP, UDP and HTTP.",
    after: ["sd-foundations"],
    practice: [
      { key: "p:sd-dns", title: "Domain name system", url: readme("domain-name-system"), difficulty: "Easy", note: "Trace what happens when you type a URL." },
      { key: "p:sd-http", title: "HTTP", url: readme("hypertext-transfer-protocol-http"), difficulty: "Easy", note: "List the verbs and which are idempotent." },
      { key: "p:sd-tcp", title: "TCP", url: readme("transmission-control-protocol-tcp"), difficulty: "Easy", note: "Compare with the UDP section right after it." },
    ],
  },
  {
    id: "sd-load-balancing",
    name: "Load balancing and proxies",
    about: "Spreading traffic over many servers, health checks and reverse proxies.",
    after: ["sd-networking"],
    practice: [
      { key: "p:sd-load-balancer", title: "Load balancer", url: readme("load-balancer"), difficulty: "Easy", note: "Note the difference between layer 4 and layer 7." },
      { key: "p:sd-reverse-proxy", title: "Reverse proxy", url: readme("reverse-proxy-web-server"), difficulty: "Easy", note: "When is a reverse proxy useful with only one server?" },
      { key: "p:sd-availability-patterns", title: "Availability patterns", url: readme("availability-patterns"), difficulty: "Medium", note: "Work out the availability of two 99.9% parts in series and in parallel." },
    ],
  },
  {
    id: "sd-caching",
    name: "Caching",
    about: "Where to cache, which pattern to use, and how to keep the cache honest.",
    after: ["sd-networking"],
    practice: [
      { key: "p:sd-cache", title: "Cache", url: readme("cache"), difficulty: "Easy", note: "List every layer a cache can live at." },
      { key: "p:sd-cache-aside", title: "Cache-aside", url: readme("cache-aside"), difficulty: "Medium", note: "Then read write-through and write-behind and compare." },
      { key: "p:sd-query-cache", title: "Design a key-value cache for search results", url: solution("query_cache"), difficulty: "Medium", note: "Try it yourself before reading the solution." },
    ],
  },
  {
    id: "sd-databases",
    name: "Databases: SQL and NoSQL",
    about: "Relational databases, the NoSQL families, indexes and how to choose.",
    after: ["sd-foundations"],
    practice: [
      { key: "p:sd-rdbms", title: "Relational databases", url: readme("relational-database-management-system-rdbms"), difficulty: "Easy", note: "Read up to and including ACID." },
      { key: "p:sd-nosql", title: "NoSQL", url: readme("nosql"), difficulty: "Medium", note: "One example product for each of the four families." },
      { key: "p:sd-sql-or-nosql", title: "SQL or NoSQL", url: readme("sql-or-nosql"), difficulty: "Medium", note: "Pick one for a shop's orders and one for a click log, and say why." },
    ],
  },
  {
    id: "sd-replication-sharding",
    name: "Replication and sharding",
    about: "Copies for reads and failover, splitting data for writes and size.",
    after: ["sd-databases"],
    practice: [
      { key: "p:sd-leader-follower", title: "Master-slave replication", url: readme("master-slave-replication"), difficulty: "Medium", note: "What happens to writes when the leader dies?" },
      { key: "p:sd-sharding", title: "Sharding", url: readme("sharding"), difficulty: "Medium", note: "Name two ways to choose a shard key and one way each goes wrong." },
      { key: "p:sd-federation", title: "Federation and denormalization", url: readme("federation"), difficulty: "Medium", note: "Continue into the denormalization section." },
    ],
  },
  {
    id: "sd-consistency-cap",
    name: "Consistency and CAP",
    about: "What a read may return after a write, and the trade-off during a partition.",
    after: ["sd-replication-sharding"],
    practice: [
      { key: "p:sd-cap", title: "CAP theorem", url: readme("cap-theorem"), difficulty: "Medium", note: "Classify three systems you know as CP or AP." },
      { key: "p:sd-consistency-patterns", title: "Consistency patterns", url: readme("consistency-patterns"), difficulty: "Medium", note: "Weak, eventual and strong: one product example each." },
    ],
  },
  {
    id: "sd-queues-async",
    name: "Queues and async work",
    about: "Message queues, task queues, back pressure and idempotent workers.",
    after: ["sd-load-balancing"],
    practice: [
      { key: "p:sd-message-queues", title: "Message queues", url: readme("message-queues"), difficulty: "Easy", note: "Then read task queues just below." },
      { key: "p:sd-back-pressure", title: "Back pressure", url: readme("back-pressure"), difficulty: "Medium", note: "What should a client do when it gets HTTP 503?" },
      { key: "p:sd-asynchronism", title: "Asynchronism", url: readme("asynchronism"), difficulty: "Easy", note: "Find one slow step in an app you know that could move to a queue." },
    ],
  },
  {
    id: "sd-apis-rate-limiting",
    name: "APIs and rate limiting",
    about: "REST and RPC, pagination, idempotency keys and limiting clients fairly.",
    after: ["sd-networking"],
    practice: [
      { key: "p:sd-rest", title: "REST", url: readme("representational-state-transfer-rest"), difficulty: "Easy", note: "Design the endpoints for a to-do list." },
      { key: "p:sd-rpc", title: "RPC", url: readme("remote-procedure-call-rpc"), difficulty: "Medium", note: "When would you choose RPC over REST inside a company?" },
      { key: "p:sd-rate-limit-strategies", title: "Rate-limiting strategies and techniques", url: "https://cloud.google.com/architecture/rate-limiting-strategies-techniques", difficulty: "Medium", note: "Compare token bucket with fixed window." },
    ],
  },
  {
    id: "sd-storage-cdn",
    name: "Object storage and CDNs",
    about: "Storing files and media, and serving them from near the user.",
    after: ["sd-caching"],
    practice: [
      { key: "p:sd-cdn", title: "Content delivery network", url: readme("content-delivery-network"), difficulty: "Easy", note: "Push CDN or pull CDN for a video site? Why?" },
      { key: "p:sd-pastebin-storage", title: "Design Pastebin (storage part)", url: solution("pastebin"), difficulty: "Medium", note: "Focus on where the paste text lives and why." },
    ],
  },
  {
    id: "sd-observability",
    name: "Observability and reliability",
    about: "Logs, metrics, traces, the golden signals, SLOs and failing well.",
    after: ["sd-load-balancing"],
    practice: [
      { key: "p:sd-sre-monitoring", title: "Monitoring distributed systems (Google SRE book)", url: "https://sre.google/sre-book/monitoring-distributed-systems/", difficulty: "Medium", note: "Read the four golden signals section." },
      { key: "p:sd-sre-slo", title: "Service level objectives (Google SRE book)", url: "https://sre.google/sre-book/service-level-objectives/", difficulty: "Medium", note: "Write an SLI and SLO for a login page." },
      { key: "p:sd-scaling-aws", title: "Scale a system to millions of users", url: solution("scaling_aws"), difficulty: "Hard", note: "Note where monitoring is added and why." },
    ],
  },
  {
    id: "sd-case-url-shortener",
    name: "Case study: URL shortener",
    about: "Short codes, a read-heavy store, caching and redirects.",
    after: ["sd-caching", "sd-replication-sharding", "sd-apis-rate-limiting"],
    practice: [
      { key: "p:sd-pastebin", title: "Design Pastebin (or Bit.ly)", url: solution("pastebin"), difficulty: "Medium", note: "Do the estimates and API yourself first, then compare." },
      { key: "p:sd-interview-approach", title: "How to approach a system design interview question", url: readme("how-to-approach-a-system-design-interview-question"), difficulty: "Easy", note: "Use the four steps on the URL shortener." },
    ],
  },
  {
    id: "sd-case-news-feed",
    name: "Case study: news feed",
    about: "Fan-out on write or read, timelines in cache and celebrity accounts.",
    after: ["sd-case-url-shortener", "sd-queues-async", "sd-consistency-cap"],
    practice: [
      { key: "p:sd-twitter", title: "Design the Twitter timeline and search", url: solution("twitter"), difficulty: "Hard", note: "Pay attention to fan-out and the celebrity problem." },
      { key: "p:sd-social-graph", title: "Design the data structures for a social network", url: solution("social_graph"), difficulty: "Hard", note: "How is the friend graph sharded?" },
    ],
  },
  {
    id: "sd-case-chat",
    name: "Case study: chat",
    about: "Long-lived connections, message ordering, delivery receipts and presence.",
    after: ["sd-case-url-shortener", "sd-queues-async", "sd-consistency-cap", "sd-observability"],
    practice: [
      { key: "p:sd-udp", title: "UDP (and when not to use it)", url: readme("user-datagram-protocol-udp"), difficulty: "Easy", note: "Why do chat apps still use TCP for messages?" },
      { key: "p:sd-interview-questions", title: "More system design questions with solutions", url: readme("system-design-interview-questions-with-solutions"), difficulty: "Hard", note: "Pick one you have not seen and design it in 45 minutes." },
    ],
  },
  {
    id: "sd-case-web-crawler",
    name: "Case study: web crawler",
    about: "A frontier queue, politeness, deduplication and a large page store.",
    after: ["sd-queues-async", "sd-storage-cdn"],
    practice: [
      { key: "p:sd-crawler", title: "Design a web crawler", url: solution("web_crawler"), difficulty: "Hard", note: "Sketch the frontier and dedup before reading." },
      { key: "p:sd-sales-rank", title: "Design Amazon's sales rank by category", url: solution("sales_rank"), difficulty: "Hard", note: "Another batch pipeline; compare it with the crawler." },
    ],
  },
];

export const systemDesign: TopicCourse = {
  id: "system-design",
  name: "System design",
  summary:
    "Fifteen groups from estimation, networking and caching to databases, consistency and queues, then case studies: a URL shortener, a news feed, chat and a web crawler. Each has a lesson, a quiz, practice reading and a checkpoint.",
  aliases: ["system design", "systems design", "system design interview", "distributed systems", "scalability", "architecture"],
  goal: "Design scalable systems and pass system design interviews",
  level: "Intermediate",
  version: 1,
  groups,
  lessons: SD_LESSONS,
};
