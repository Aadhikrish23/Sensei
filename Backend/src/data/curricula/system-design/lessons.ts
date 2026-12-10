import type { Lesson } from "../lesson.types.js";

// One lesson per system design group, written for Sensei.

export const SD_LESSONS: Record<string, Lesson> = {
  "sd-foundations": {
    title: "Foundations and estimation",
    minutes: 10,
    intro:
      "Before drawing boxes, agree on what the system must do and how big it is. A few rough numbers decide whether one database is enough or you need fifty.",
    blocks: [
      { t: "h", text: "Words you will use all the time" },
      {
        t: "cards",
        items: [
          { title: "Latency", text: "How long one request takes, usually quoted as p50, p95 or p99." },
          { title: "Throughput", text: "How many requests per second the system handles." },
          { title: "Scalability", text: "Adding machines adds capacity roughly in proportion. Slow for one user is a performance problem; slow only under load is a scalability problem." },
          { title: "Availability", text: "The share of time the system answers correctly. 99.9% allows about 8.8 hours of downtime a year; 99.99% about 53 minutes." },
        ],
      },
      { t: "h", text: "Numbers worth knowing by heart" },
      {
        t: "table",
        caption: "Rough orders of magnitude",
        head: ["Operation", "Roughly"],
        rows: [
          ["Read from memory", "100 ns"],
          ["Read 1 MB from memory", "about 10 µs"],
          ["Random read from SSD", "about 100 µs"],
          ["Round trip inside one data centre", "about 0.5 ms"],
          ["Round trip across a continent", "about 50-150 ms"],
        ],
      },
      { t: "h", text: "Back-of-the-envelope estimation" },
      {
        t: "p",
        text: "A day has about 86,400 seconds; round it to 100,000 to make maths easy. Then 1 million requests a day is about 10 per second, and 100 million is about 1,000. Peak traffic is often two to five times the average.",
      },
      {
        t: "code",
        lang: "text",
        text: "Photo app: 10M daily users, each uploads 2 photos of 500 KB\nwrites/day  = 20M          -> ~200 writes/s average, ~1,000 at peak\nstorage/day = 20M x 500 KB = 10 TB\nstorage/yr  = ~3.6 PB      -> object storage, not a database",
      },
      { t: "h", text: "A plan for any design question" },
      {
        t: "list",
        items: [
          "Clarify: who uses it, which features are in scope, read-heavy or write-heavy.",
          "Estimate: users, requests per second, storage, bandwidth.",
          "Sketch a simple design that works for one server, then find the bottleneck.",
          "Scale the bottleneck with the building blocks in this course, and state each trade-off.",
        ],
      },
    ],
    quiz: [
      { q: "About how many requests per second is 100 million requests a day?", options: ["About 10", "About 100", "About 1,000", "About 100,000"], answer: 2, why: "100M divided by roughly 100,000 seconds in a day is about 1,000 per second." },
      { q: "A system is fast for one user but slow under heavy load. What kind of problem is it?", options: ["Performance", "Scalability", "Consistency", "Durability"], answer: 1, why: "Slowness that appears only as load grows is a scalability problem." },
      { q: "Which is slowest?", options: ["Reading from memory", "A random SSD read", "A round trip inside one data centre", "A round trip across a continent"], answer: 3, why: "Crossing a continent costs tens of milliseconds; the others are microseconds or less." },
      { q: "What should you do first in a design question?", options: ["Pick a database", "Clarify requirements and scope", "Draw the load balancer", "Choose a cache size"], answer: 1, why: "Every later choice depends on what the system must do and how big it is." },
    ],
  },

  "sd-networking": {
    title: "Networking, HTTP and DNS",
    minutes: 9,
    intro:
      "Every design starts with a client sending a request. Knowing what happens on the way tells you where time goes and where things can fail.",
    blocks: [
      { t: "h", text: "What happens when you open a URL" },
      {
        t: "list",
        items: [
          "DNS turns the name into an IP address, using caches at the browser, the OS and the resolver before asking the authoritative servers.",
          "The client opens a TCP connection (a three-way handshake) and, for HTTPS, a TLS handshake on top.",
          "The client sends an HTTP request; the server sends back a status code, headers and a body.",
          "The connection is kept open and reused for later requests.",
        ],
      },
      { t: "h", text: "TCP or UDP" },
      {
        t: "table",
        caption: "The two transport protocols",
        head: ["Compare", "TCP", "UDP"],
        rows: [
          ["Delivery", "Reliable, in order, retransmits", "Best effort, may drop or reorder"],
          ["Connection", "Handshake first", "None"],
          ["Good for", "Web, APIs, databases, chat messages", "Live video, voice, games, DNS lookups"],
        ],
      },
      { t: "h", text: "HTTP in one screen" },
      {
        t: "cards",
        items: [
          { title: "Verbs", text: "GET reads, POST creates, PUT replaces, PATCH updates part, DELETE removes. GET, PUT and DELETE should be idempotent." },
          { title: "Status codes", text: "2xx success, 3xx redirect, 4xx the client's fault (404, 429), 5xx the server's fault (500, 503)." },
          { title: "Headers", text: "Carry caching rules (Cache-Control, ETag), auth tokens and content type." },
          { title: "Versions", text: "HTTP/2 sends many requests over one connection; HTTP/3 runs over QUIC on UDP to avoid head-of-line blocking." },
        ],
      },
      { t: "h", text: "DNS as a design tool" },
      {
        t: "p",
        text: "DNS can return different addresses by region or weight, which gives you coarse load balancing and failover. Answers are cached for their TTL, so a change can take minutes to reach everyone; keep TTLs short on records you may need to move.",
      },
    ],
    quiz: [
      { q: "Which protocol suits a live voice call best?", options: ["TCP", "UDP", "SMTP", "FTP"], answer: 1, why: "A late voice packet is useless, so dropping it beats waiting for a retransmit." },
      { q: "Which status code range means the client made a mistake?", options: ["2xx", "3xx", "4xx", "5xx"], answer: 2, why: "4xx codes such as 400, 404 and 429 point at the request." },
      { q: "Why might a DNS change take a while to reach users?", options: ["Every server on the path must recompute the record first", "Resolvers cache answers until the TTL expires", "TCP must reconnect", "Browsers ignore DNS"], answer: 1, why: "Cached answers are reused until their TTL runs out." },
      { q: "Which HTTP verb is not expected to be idempotent?", options: ["GET", "PUT", "DELETE", "POST"], answer: 3, why: "Sending the same POST twice may create two resources." },
    ],
  },

  "sd-load-balancing": {
    title: "Load balancing and proxies",
    minutes: 9,
    intro:
      "Once one server is not enough, you put several behind a load balancer. It spreads requests, stops sending to sick servers and becomes the single front door.",
    blocks: [
      { t: "h", text: "The picture" },
      { t: "code", lang: "text", text: "clients -> DNS -> load balancer -> [ app 1 | app 2 | app 3 ] -> database\n                     (health checks every few seconds)" },
      { t: "h", text: "Choosing a server" },
      {
        t: "table",
        caption: "Common algorithms",
        head: ["Algorithm", "How", "Good when"],
        rows: [
          ["Round robin", "Next server in turn", "Servers and requests are similar"],
          ["Least connections", "Server with fewest open requests", "Requests vary in length"],
          ["Weighted", "Bigger servers get more", "Mixed machine sizes"],
          ["Hash of client or key", "Same key to same server", "You need stickiness or local caches"],
        ],
      },
      { t: "h", text: "Layer 4 or layer 7" },
      {
        t: "p",
        text: "A layer 4 balancer looks only at IPs and ports and forwards packets: very fast but blind to content. A layer 7 balancer reads HTTP, so it can route /api and /images to different pools, terminate TLS and add headers, at more cost per request.",
      },
      { t: "h", text: "Keep app servers stateless" },
      {
        t: "p",
        text: "If a session lives in one server's memory, that user is stuck to it and loses the session when it dies. Store sessions in a shared cache or a signed token instead; then any server can take any request and you can add or remove servers freely.",
      },
      { t: "h", text: "Reverse proxy and redundancy" },
      {
        t: "cards",
        items: [
          { title: "Reverse proxy", text: "Sits in front of servers to terminate TLS, compress, cache static files and hide the backend. Useful even with one server." },
          { title: "No single point of failure", text: "Run balancers in pairs (active-passive with a floating IP, or active-active) so the front door itself can fail over." },
          { title: "Availability maths", text: "Parts in series multiply: two 99.9% parts give about 99.8%. Parts in parallel: 1 - 0.001² = 99.9999%." },
        ],
      },
    ],
    quiz: [
      { q: "Requests vary a lot in how long they take. Which algorithm spreads load best?", options: ["Round robin", "Least connections", "Random with no health checks", "Always the first server"], answer: 1, why: "Least connections steers new work away from servers still busy with long requests." },
      { q: "What can a layer 7 balancer do that a layer 4 one cannot?", options: ["Forward TCP packets", "Route by URL path", "Use IP addresses", "Balance UDP"], answer: 1, why: "Only layer 7 parses HTTP, so only it sees the path." },
      { q: "Why keep application servers stateless?", options: ["To save disk", "So any server can handle any request and servers can come and go", "Because a load balancer can only forward requests to servers that never write anything", "To avoid TLS"], answer: 1, why: "Shared or client-held state removes stickiness and makes scaling and failover simple." },
      { q: "Two components each 99.9% available, both needed (in series). Overall?", options: ["About 99.99%", "About 99.9%", "About 99.8%", "About 99%"], answer: 2, why: "0.999 x 0.999 is about 0.998." },
    ],
  },

  "sd-caching": {
    title: "Caching",
    minutes: 10,
    intro:
      "A cache keeps a copy of hot data somewhere faster. Most read-heavy systems scale mainly by caching; the hard part is keeping the copy fresh enough.",
    blocks: [
      { t: "h", text: "Where caches live" },
      {
        t: "list",
        items: [
          "Browser and app: Cache-Control and ETag headers.",
          "CDN: static files and sometimes whole pages near the user.",
          "Application: an in-memory store such as Redis or Memcached in front of the database.",
          "Database: its own buffer pool and query cache.",
        ],
      },
      { t: "h", text: "Patterns" },
      {
        t: "table",
        caption: "How reads and writes meet the cache",
        head: ["Pattern", "How", "Trade-off"],
        rows: [
          ["Cache-aside", "App reads cache; on miss reads DB and fills cache", "Simple; first read is slow; data can go stale"],
          ["Write-through", "Write goes to cache and DB together", "Cache always fresh; slower writes"],
          ["Write-behind", "Write to cache, DB updated later", "Fast writes; data loss if cache dies"],
          ["Refresh-ahead", "Reload popular keys before they expire", "Fewer misses; wasted work if guessed wrong"],
        ],
      },
      { t: "code", lang: "text", text: "cache-aside read:\n  value = cache.get(key)\n  if value is missing:\n      value = db.query(key)\n      cache.set(key, value, ttl=300)\n  return value\non write: update db, then delete cache[key]" },
      { t: "h", text: "Eviction and expiry" },
      {
        t: "p",
        text: "Memory is limited, so the cache evicts entries, usually the least recently used (LRU). A TTL bounds how stale an entry can be. Deleting the key on write is usually safer than updating it, because two racing updates cannot leave the wrong value behind for long.",
      },
      { t: "h", text: "Things that go wrong" },
      {
        t: "cards",
        items: [
          { title: "Stampede", text: "A hot key expires and thousands of requests hit the DB at once. Fix: one request refills while others wait, or add jitter to TTLs." },
          { title: "Stale data", text: "Users see old values. Decide per feature how stale is acceptable." },
          { title: "Cold start", text: "A fresh cache is empty and the DB takes full load. Warm it before switching traffic." },
        ],
      },
    ],
    quiz: [
      { q: "In cache-aside, who loads data into the cache on a miss?", options: ["The database", "The application", "The CDN", "The load balancer"], answer: 1, why: "The app reads the DB itself and then fills the cache." },
      { q: "Which pattern risks losing recent writes if the cache crashes?", options: ["Cache-aside", "Write-through", "Write-behind", "Refresh-ahead"], answer: 2, why: "Write-behind acknowledges writes before they reach the database." },
      { q: "A popular key expires and the database is flooded. What is this called?", options: ["Cache stampede", "Split brain", "Hot partition", "Replication lag"], answer: 0, why: "Many simultaneous misses on one key cause a stampede." },
      { q: "What is the most common eviction policy?", options: ["Random", "LRU", "Largest first", "Never evict"], answer: 1, why: "Least recently used keeps what was touched recently, which matches most access patterns." },
    ],
  },

  "sd-databases": {
    title: "Databases: SQL and NoSQL",
    minutes: 10,
    intro:
      "The database is usually the hardest part to scale and to change later, so choose it from how the data is shaped and queried, not from fashion.",
    blocks: [
      { t: "h", text: "Relational databases" },
      {
        t: "p",
        text: "Tables with a fixed schema, joins and transactions. ACID means a transaction is all-or-nothing (atomic), leaves the data valid (consistent), is not disturbed by others running at once (isolated) and survives a crash once committed (durable).",
      },
      { t: "h", text: "Indexes" },
      {
        t: "p",
        text: "An index, usually a B-tree, turns a full table scan into a lookup in O(log n). Each index speeds the reads that use it and slows every write, because it must be updated too. Index the columns you filter and sort by.",
      },
      { t: "code", lang: "sql", text: "CREATE INDEX idx_orders_user_time ON orders (user_id, created_at);\n-- serves: WHERE user_id = ? ORDER BY created_at DESC" },
      { t: "h", text: "The NoSQL families" },
      {
        t: "cards",
        items: [
          { title: "Key-value", text: "Get and put by key, very fast. Sessions, caches, counters. Redis, DynamoDB." },
          { title: "Document", text: "JSON-like documents with flexible fields. Profiles, catalogues. MongoDB." },
          { title: "Wide-column", text: "Rows with many columns grouped in families, built for huge write volumes. Time series, logs. Cassandra, HBase." },
          { title: "Graph", text: "Nodes and edges for many-hop relationships. Social graphs, recommendations. Neo4j." },
        ],
      },
      { t: "h", text: "How to choose" },
      {
        t: "table",
        caption: "SQL or NoSQL",
        head: ["Lean SQL when", "Lean NoSQL when"],
        rows: [
          ["Data is relational and needs joins", "Access is mostly by a single key"],
          ["You need multi-row transactions", "Write volume is huge and simple"],
          ["The schema is well known", "Records vary in shape"],
          ["Queries are ad hoc", "You know the queries ahead and can model for them"],
        ],
      },
      { t: "p", text: "Many systems use both: a relational store for orders and money, a key-value or wide-column store for feeds, logs and counters." },
    ],
    quiz: [
      { q: "What does the A in ACID guarantee?", options: ["Reads are fast", "A transaction happens fully or not at all", "Data is copied", "Every write is copied to all replicas first"], answer: 1, why: "Atomicity means no half-done transactions." },
      { q: "What is the cost of adding an index?", options: ["Slower writes and more storage", "Slower reads", "Loss of transactions", "Nothing"], answer: 0, why: "Every insert and update must also update the index." },
      { q: "Which store fits a friends-of-friends query best?", options: ["Key-value", "Wide-column", "Graph", "Object storage"], answer: 2, why: "Graph databases walk edges cheaply across many hops." },
      { q: "Payments that must update two accounts together suggest:", options: ["A relational database with transactions", "A CDN", "A key-value cache", "A log file"], answer: 0, why: "Multi-row atomic updates are what relational transactions do well." },
    ],
  },

  "sd-replication-sharding": {
    title: "Replication and sharding",
    minutes: 10,
    intro:
      "Replication copies the same data to several machines for more reads and survival. Sharding splits different data across machines for more writes and more space.",
    blocks: [
      { t: "h", text: "Leader and followers" },
      { t: "code", lang: "text", text: "writes -> leader --replicates--> follower 1, follower 2\nreads  -> leader or any follower" },
      {
        t: "p",
        text: "Followers serve reads, so read capacity grows with each copy. Replication is usually asynchronous, so a follower may lag: a user can write and then read an older value. If the leader dies, a follower is promoted, and unreplicated writes can be lost.",
      },
      {
        t: "cards",
        items: [
          { title: "Read-your-writes", text: "Send a user's reads to the leader for a short time after they write." },
          { title: "Multi-leader", text: "Several nodes accept writes, for example one per region; conflicts must be resolved." },
          { title: "Leaderless (quorum)", text: "Write to W of N nodes, read from R; if R + W > N, a read sees the latest write." },
        ],
      },
      { t: "h", text: "Sharding" },
      {
        t: "table",
        caption: "Ways to pick the shard",
        head: ["Method", "How", "Risk"],
        rows: [
          ["Range", "user_id 1-1M on shard A, and so on", "Hot shard when new IDs all land together"],
          ["Hash", "hash(key) mod N", "Changing N moves most keys"],
          ["Consistent hashing", "Keys and nodes on a ring", "Adding a node moves only a slice of keys"],
          ["Directory", "A lookup table maps key to shard", "The table must be fast and available"],
        ],
      },
      { t: "h", text: "Costs of sharding" },
      {
        t: "list",
        items: [
          "Joins and transactions across shards become hard or impossible.",
          "A celebrity key can make one shard hot whatever the method.",
          "Rebalancing data while serving traffic needs care.",
          "Federation (one database per feature) and denormalization (store copies to avoid joins) are simpler first steps.",
        ],
      },
    ],
    quiz: [
      { q: "What does adding read replicas mainly increase?", options: ["Write capacity", "Read capacity and availability", "Storage per node", "Transaction isolation"], answer: 1, why: "Every replica holds all data and can serve reads; writes still go through the leader." },
      { q: "A user updates a profile and then sees the old one. Likely cause?", options: ["Replication lag", "A missing index", "DNS caching", "TCP retransmit"], answer: 0, why: "The read hit a follower that had not yet applied the write." },
      { q: "Why use consistent hashing instead of hash mod N?", options: ["It is more secure", "Adding a node moves only a small part of the keys", "It spreads the requests for one very popular key over every node", "It allows joins"], answer: 1, why: "With mod N almost every key moves when N changes." },
      { q: "With N = 3 replicas, which R and W guarantee reads see the latest write?", options: ["R=1, W=1", "R=1, W=2", "R=2, W=2", "R=0, W=3"], answer: 2, why: "R + W = 4 > 3, so read and write sets always overlap." },
    ],
  },

  "sd-consistency-cap": {
    title: "Consistency and CAP",
    minutes: 9,
    intro:
      "Once data lives on several machines, you must decide what a read may return after a write, and what to do when machines cannot talk to each other.",
    blocks: [
      { t: "h", text: "CAP in plain words" },
      {
        t: "p",
        text: "Networks do split (a partition). During a partition a system must choose: refuse some requests to stay consistent (CP), or answer everything and risk returning stale data (AP). When the network is healthy you can have both; the choice is only about the bad times.",
      },
      {
        t: "table",
        caption: "Which way to lean",
        head: ["Choose", "Behaviour in a partition", "Fits"],
        rows: [
          ["CP", "Some requests fail or wait", "Balances, bookings, inventory you must not oversell"],
          ["AP", "Every node answers, possibly stale", "Likes, feeds, presence, product reviews"],
        ],
      },
      { t: "h", text: "Consistency levels" },
      {
        t: "cards",
        items: [
          { title: "Strong", text: "Every read sees the latest committed write. Needs coordination, so it is slower." },
          { title: "Eventual", text: "Replicas converge if writes stop. Reads may be stale for a while." },
          { title: "Weak", text: "No promise a read sees a write. Fine for live video or game state." },
          { title: "Session guarantees", text: "Read-your-writes and monotonic reads: a middle ground that keeps a single user's view sane." },
        ],
      },
      { t: "h", text: "Latency is the everyday trade-off" },
      {
        t: "p",
        text: "PACELC adds: Else, when there is no partition, you still trade Latency for Consistency. Waiting for a replica in another region before answering costs a round trip on every write.",
      },
      { t: "h", text: "Resolving conflicts" },
      {
        t: "list",
        items: [
          "Last write wins by timestamp: simple, but silently drops one update.",
          "Version vectors detect concurrent edits so the app can merge them.",
          "CRDTs are data types (counters, sets) that merge automatically.",
        ],
      },
    ],
    quiz: [
      { q: "When does CAP force a choice between consistency and availability?", options: ["Always", "Only during a network partition", "Only with SQL", "Only with caches"], answer: 1, why: "Without a partition you can be both consistent and available." },
      { q: "A seat-booking system that must never double-book should lean:", options: ["AP", "CP", "Weak consistency", "No replication"], answer: 1, why: "Refusing a request is better than selling one seat twice." },
      { q: "A like counter showing a slightly old number is acceptable. This is:", options: ["Strong consistency", "Eventual consistency", "Linearizability", "Two-phase commit"], answer: 1, why: "The count converges later; temporary staleness is fine." },
      { q: "What does last-write-wins risk?", options: ["Deadlocks", "Silently losing a concurrent update", "Higher latency", "Partitions"], answer: 1, why: "The earlier of two concurrent writes is simply discarded." },
    ],
  },

  "sd-queues-async": {
    title: "Queues and async work",
    minutes: 9,
    intro:
      "Not everything must happen before you reply. Put slow or bursty work on a queue, answer the user fast, and let workers catch up at their own pace.",
    blocks: [
      { t: "h", text: "The shape" },
      { t: "code", lang: "text", text: "API --enqueue--> [ queue ] --> worker 1\n  |                         --> worker 2\n  +-- 202 Accepted to the user" },
      { t: "h", text: "What a queue gives you" },
      {
        t: "cards",
        items: [
          { title: "Smoothing", text: "A burst of 10,000 jobs waits in the queue instead of crushing the database." },
          { title: "Decoupling", text: "Producers and consumers deploy, scale and fail separately." },
          { title: "Retries", text: "A failed job goes back on the queue or to a dead-letter queue for inspection." },
          { title: "Fan-out", text: "With pub/sub, one event reaches many consumers: email, search index, analytics." },
        ],
      },
      { t: "h", text: "Delivery guarantees" },
      {
        t: "table",
        caption: "What the queue promises",
        head: ["Guarantee", "Meaning", "Consequence"],
        rows: [
          ["At most once", "May lose messages, never duplicates", "Fine for metrics"],
          ["At least once", "Never loses, may duplicate", "Most common; workers must be idempotent"],
          ["Exactly once", "Neither", "Costly; usually built from at-least-once plus dedup"],
        ],
      },
      {
        t: "p",
        text: "Idempotent means running a job twice has the same effect as once. Give each job an ID and record processed IDs, or write with upserts, so a redelivered message does no harm.",
      },
      { t: "h", text: "Back pressure" },
      {
        t: "p",
        text: "A queue can hide a problem until it grows without limit. Bound its size, watch its depth and the age of the oldest message, and when full, reject new work (HTTP 503 or 429) so clients back off with exponential delay and jitter.",
      },
    ],
    quiz: [
      { q: "Why reply 202 Accepted and process a video upload in the background?", options: ["It is more secure", "The user gets a fast answer while slow work happens later", "Queued uploads skip transcoding, so the server has less work in total", "HTTP requires it"], answer: 1, why: "The request returns at once; workers do the slow transcoding." },
      { q: "With at-least-once delivery, workers should be:", options: ["Idempotent", "Stateless only", "Single-threaded", "Written in SQL"], answer: 0, why: "Duplicates will arrive, so processing twice must be harmless." },
      { q: "Where do messages that keep failing go?", options: ["They are deleted silently", "A dead-letter queue", "The cache", "The load balancer"], answer: 1, why: "A dead-letter queue keeps them for inspection without blocking others." },
      { q: "What is a good signal that workers are falling behind?", options: ["CPU of the API", "Queue depth and oldest message age growing", "DNS TTL", "Number of indexes"], answer: 1, why: "A growing backlog shows consumers are slower than producers." },
    ],
  },

  "sd-apis-rate-limiting": {
    title: "APIs and rate limiting",
    minutes: 9,
    intro:
      "The API is the contract between your system and its clients. Design it to be predictable, safe to retry and protected from being overwhelmed.",
    blocks: [
      { t: "h", text: "Styles" },
      {
        t: "table",
        caption: "REST, RPC and GraphQL",
        head: ["Style", "Shape", "Good for"],
        rows: [
          ["REST", "Resources and HTTP verbs: GET /users/42", "Public APIs, caching with HTTP"],
          ["RPC (gRPC)", "Calls like getUser(42) over HTTP/2 with a schema", "Fast service-to-service calls"],
          ["GraphQL", "Client asks for exactly the fields it needs", "Many client screens with different data needs"],
        ],
      },
      { t: "h", text: "Habits of a good API" },
      {
        t: "list",
        items: [
          "Paginate lists with a cursor (the last ID seen) rather than offsets, which get slow and skip items when data changes.",
          "Accept an Idempotency-Key header on POSTs that create or charge, so a retried request is not applied twice.",
          "Version the API (/v1/) and only add fields within a version.",
          "Return clear errors with a code and message; use 429 for too many requests.",
        ],
      },
      { t: "h", text: "Rate limiting algorithms" },
      {
        t: "cards",
        items: [
          { title: "Token bucket", text: "A bucket refills at a steady rate; each request takes a token. Allows short bursts up to the bucket size. The common default." },
          { title: "Leaky bucket", text: "Requests drain at a fixed rate; extras queue or drop. Gives a smooth output rate." },
          { title: "Fixed window", text: "Count per minute. Simple, but allows double the limit across a window edge." },
          { title: "Sliding window", text: "Weights the previous window to remove the edge burst, at a little more cost." },
        ],
      },
      { t: "code", lang: "text", text: "token bucket, per user, in a shared store such as Redis:\n  tokens = min(capacity, tokens + rate * (now - last))\n  if tokens >= 1: tokens -= 1, allow\n  else: reply 429 with Retry-After" },
      { t: "p", text: "Keep counters in a shared store so every server sees the same limit, and limit by user or API key rather than only by IP." },
    ],
    quiz: [
      { q: "Why prefer cursor pagination over offsets for a live feed?", options: ["Cursors are shorter", "Offsets get slow and skip or repeat items when data changes", "Cursors let the client jump straight to any page number without reading the rows before it", "Cursors need no index"], answer: 1, why: "A cursor continues from a fixed point; an offset shifts as rows are inserted." },
      { q: "What does an idempotency key prevent?", options: ["Slow reads", "A retried payment being charged twice", "DNS failures", "Cache misses"], answer: 1, why: "The server recognises the key and returns the first result instead of repeating the action." },
      { q: "Which algorithm allows short bursts while keeping an average rate?", options: ["Token bucket", "Fixed window", "Round robin", "LRU"], answer: 0, why: "A full bucket lets a burst through, then refills at the set rate." },
      { q: "Which status code tells a client it is being rate limited?", options: ["401", "404", "429", "500"], answer: 2, why: "429 Too Many Requests, often with a Retry-After header." },
    ],
  },

  "sd-storage-cdn": {
    title: "Object storage and CDNs",
    minutes: 8,
    intro:
      "Photos, videos and backups do not belong in a database. Put them in object storage and serve them through a CDN close to the user.",
    blocks: [
      { t: "h", text: "Three kinds of storage" },
      {
        t: "table",
        caption: "Block, file and object",
        head: ["Kind", "Accessed as", "Use"],
        rows: [
          ["Block", "A raw disk attached to one server", "Database files"],
          ["File", "A shared file system with folders", "Shared files between a few servers"],
          ["Object", "Key to blob over HTTP, almost unlimited size", "Media, uploads, backups, logs (S3, GCS)"],
        ],
      },
      { t: "h", text: "Uploading large files" },
      {
        t: "list",
        items: [
          "The client asks your API for a pre-signed upload URL.",
          "The client uploads straight to object storage, so the bytes never pass through your servers.",
          "Storage notifies your system, which saves the metadata (owner, key, size) in the database and queues processing such as thumbnails.",
        ],
      },
      { t: "h", text: "CDNs" },
      {
        t: "p",
        text: "A CDN is a network of edge servers worldwide that caches your content near users, cutting latency and taking load off your origin.",
      },
      {
        t: "cards",
        items: [
          { title: "Pull CDN", text: "The edge fetches from your origin on the first request and caches it for the TTL. Easy; first viewer waits." },
          { title: "Push CDN", text: "You upload content to the CDN ahead of time. Good for large, rarely changing files." },
          { title: "Invalidation", text: "Rather than purging, put a version or hash in the file name (app.3f9c.js) so a new file is a new URL." },
        ],
      },
    ],
    quiz: [
      { q: "Where should user-uploaded videos be stored?", options: ["In a SQL table as blobs, next to the rest of the user's rows", "In object storage, with metadata in the database", "On each app server's disk", "In the cache"], answer: 1, why: "Object storage is cheap, durable and scales; the database keeps only the pointer and details." },
      { q: "Why use pre-signed upload URLs?", options: ["So your servers can scan and resize every byte while it is still being uploaded", "So large uploads go straight to storage, not through your servers", "To avoid DNS", "To make files public"], answer: 1, why: "Your servers stay free of heavy upload traffic." },
      { q: "In a pull CDN, when is content first cached at an edge?", options: ["When you deploy", "On the first request for it at that edge", "Never", "Every night"], answer: 1, why: "The edge fetches from the origin on the first miss." },
      { q: "The easiest way to make users get a changed CSS file is:", options: ["Wait for the TTL", "Put a content hash in the file name", "Restart the CDN", "Disable caching everywhere"], answer: 1, why: "A new name is a new URL, so no cache has the old one." },
    ],
  },

  "sd-observability": {
    title: "Observability and reliability",
    minutes: 9,
    intro:
      "You cannot fix what you cannot see. Good systems tell you they are unhealthy before users do, and fail in small, contained ways.",
    blocks: [
      { t: "h", text: "Three kinds of signal" },
      {
        t: "cards",
        items: [
          { title: "Metrics", text: "Numbers over time: request rate, error rate, latency percentiles. Cheap, good for dashboards and alerts." },
          { title: "Logs", text: "Detailed events. Structure them as JSON with a request ID so you can search them." },
          { title: "Traces", text: "One request followed across services, showing where its time went." },
        ],
      },
      { t: "h", text: "The four golden signals" },
      { t: "list", items: ["Latency (and separately, the latency of failed requests).", "Traffic: requests per second.", "Errors: the share that fail.", "Saturation: how full the scarcest resource is (CPU, memory, connections, queue)."] },
      { t: "h", text: "SLIs, SLOs and error budgets" },
      {
        t: "p",
        text: "An SLI measures what users feel, such as the share of requests answered under 300 ms. An SLO is the target: 99.9% over 30 days. The remaining 0.1% is the error budget; while you have budget you ship freely, and when it is spent you slow down and fix reliability. Alert on burning the budget, not on every CPU spike.",
      },
      { t: "h", text: "Failing well" },
      {
        t: "table",
        caption: "Patterns that limit damage",
        head: ["Pattern", "What it does"],
        rows: [
          ["Timeouts", "Never wait forever on another service"],
          ["Retries with backoff and jitter", "Recover from blips without a retry storm"],
          ["Circuit breaker", "Stop calling a failing dependency for a while and fail fast"],
          ["Bulkheads", "Separate pools so one slow dependency cannot use up every thread"],
          ["Graceful degradation", "Hide recommendations rather than failing the whole page"],
        ],
      },
    ],
    quiz: [
      { q: "Which signal shows where one slow request spent its time across services?", options: ["Metrics", "Logs", "Traces", "Health checks"], answer: 2, why: "A trace follows a single request through every hop." },
      { q: "An SLO of 99.9% over 30 days leaves an error budget of:", options: ["0.01%", "0.1%", "1%", "10%"], answer: 1, why: "The budget is what the target leaves: 100% - 99.9%." },
      { q: "What does a circuit breaker do?", options: ["Encrypts traffic", "Stops calling a failing dependency for a while", "Balances load", "Compresses logs"], answer: 1, why: "It fails fast instead of piling up requests to a broken service." },
      { q: "Which is a golden signal?", options: ["Number of commits", "Saturation", "Lines of code", "DNS TTL"], answer: 1, why: "Latency, traffic, errors and saturation are the four." },
    ],
  },

  "sd-case-url-shortener": {
    title: "Case study: URL shortener",
    minutes: 11,
    intro:
      "A classic first design: turn a long URL into a short code and redirect. It is small enough to finish and touches estimation, IDs, storage and caching.",
    blocks: [
      { t: "h", text: "Requirements" },
      { t: "list", items: ["Create a short link for a long URL; optional custom alias and expiry.", "Visiting the short link redirects quickly.", "Very read-heavy: say 100 redirects per link created.", "Links must not collide and should be hard to guess in bulk."] },
      { t: "h", text: "Estimates" },
      { t: "code", lang: "text", text: "new links: 100M / month   -> ~40 writes/s\nredirects: 100x            -> ~4,000 reads/s\nstorage:   500 bytes x 100M x 12 x 5 years = ~3 TB\ncode length: 62^7 = ~3.5 trillion codes (base62, 7 chars)" },
      { t: "h", text: "API" },
      { t: "code", lang: "text", text: "POST /v1/links  { url, alias?, expiresAt? } -> 201 { code }\nGET  /{code}                               -> 301 or 302 Location: url" },
      { t: "p", text: "A 301 lets browsers cache the redirect, cutting load; a 302 sends every visit to you, which you need if you count clicks." },
      { t: "h", text: "Making the code" },
      {
        t: "table",
        caption: "Options",
        head: ["Method", "Pros", "Cons"],
        rows: [
          ["Hash the URL, take 7 chars", "Same URL gives same code", "Collisions to check and resolve"],
          ["Counter encoded in base62", "No collisions, short", "Guessable; the counter must be distributed (ranges per server)"],
          ["Random 7 chars", "Hard to guess", "Check for a collision on insert"],
        ],
      },
      { t: "h", text: "The design" },
      { t: "code", lang: "text", text: "client -> LB -> app servers -> cache (code -> url, LRU)\n                       |          miss\n                       +--------> key-value store, sharded by code\nclick events -> queue -> analytics workers" },
      {
        t: "list",
        items: [
          "A key-value store sharded by code fits: every lookup is by one key.",
          "A cache in front absorbs hot links; a small share of links gets most traffic.",
          "Analytics go through a queue so redirects stay fast.",
          "Rate-limit link creation per user to stop spam.",
        ],
      },
    ],
    quiz: [
      { q: "Roughly how many 7-character base62 codes exist?", options: ["About 3.5 million", "About 3.5 billion", "About 3.5 trillion", "About 62 thousand"], answer: 2, why: "62^7 is about 3.5 x 10^12." },
      { q: "Why might you return 302 instead of 301?", options: ["302 is faster", "So every visit reaches you and can be counted", "301 is deprecated", "Browsers cache a 302 for longer, so you get fewer requests"], answer: 1, why: "Browsers cache 301s and stop asking you." },
      { q: "Which store suits code-to-URL lookups best?", options: ["A graph database", "A sharded key-value store", "Object storage", "A message queue"], answer: 1, why: "Every access is a single-key get or put." },
      { q: "Why send click analytics through a queue?", options: ["To keep redirects fast", "To make codes shorter", "To avoid DNS", "Queues are required for HTTP"], answer: 0, why: "Recording stats is slow work the user should not wait for." },
    ],
  },

  "sd-case-news-feed": {
    title: "Case study: news feed",
    minutes: 11,
    intro:
      "A feed shows recent posts from everyone you follow. The core question is when to do the work: when a post is written, or when a feed is read.",
    blocks: [
      { t: "h", text: "Requirements" },
      { t: "list", items: ["Post text or media; follow other users.", "Home feed shows recent posts from followed users, newest first, quickly.", "Reads far outnumber writes.", "A few accounts have millions of followers."] },
      { t: "h", text: "Fan-out on write or on read" },
      {
        t: "table",
        caption: "Two ways to build a feed",
        head: ["Compare", "Fan-out on write (push)", "Fan-out on read (pull)"],
        rows: [
          ["When", "On post, add the post ID to each follower's feed list", "On read, fetch recent posts of everyone you follow and merge"],
          ["Read cost", "One cache read", "Many queries and a merge"],
          ["Write cost", "One write per follower", "One write"],
          ["Weak spot", "Celebrities with millions of followers", "Users following thousands of accounts"],
        ],
      },
      { t: "h", text: "The hybrid most systems use" },
      {
        t: "p",
        text: "Push for normal accounts, pull for celebrities. When you read your feed, take your precomputed list from the cache and merge in recent posts from the few celebrities you follow. Skip pushing to inactive users and rebuild their feed if they return.",
      },
      { t: "h", text: "The design" },
      { t: "code", lang: "text", text: "post -> API -> posts DB (sharded by post id) + object storage for media\n          \\-> queue -> fan-out workers -> feed cache: user_id -> [post ids]\nread feed -> feed cache -> hydrate post ids from post cache -> client" },
      {
        t: "cards",
        items: [
          { title: "Store IDs, not posts", text: "Feed lists hold post IDs; post bodies are cached once and shared by every feed." },
          { title: "Trim", text: "Keep only the latest few hundred IDs per feed; older pages come from the database." },
          { title: "Eventual is fine", text: "A post appearing a few seconds late is acceptable, so fan-out runs async." },
        ],
      },
    ],
    quiz: [
      { q: "What is the main weakness of pure fan-out on write?", options: ["Slow reads", "Celebrity posts cause millions of writes", "No caching", "Strong consistency"], answer: 1, why: "One post must be written to every follower's feed." },
      { q: "How does the hybrid model treat celebrity accounts?", options: ["Pushes them harder", "Pulls their posts at read time", "Ignores them", "Stores them in SQL only"], answer: 1, why: "Their posts are merged in when a follower reads, avoiding giant fan-outs." },
      { q: "Why store post IDs rather than full posts in each feed?", options: ["Full posts cannot be sorted by time, while IDs always can", "One copy of each post serves every feed, saving memory", "Posts cannot be cached", "It is required by Redis"], answer: 1, why: "Duplicating bodies across millions of feeds would waste memory and complicate edits." },
      { q: "Why can fan-out run asynchronously?", options: ["Feeds can tolerate a few seconds of delay", "Queues are faster than databases", "Posts are never read", "It needs no workers"], answer: 0, why: "Eventual consistency is acceptable for a feed." },
    ],
  },

  "sd-case-chat": {
    title: "Case study: chat",
    minutes: 11,
    intro:
      "Chat flips the usual pattern: the server must push messages to clients the moment they arrive, keep them in order and know who is online.",
    blocks: [
      { t: "h", text: "Requirements" },
      { t: "list", items: ["One-to-one and small group messages, delivered in near real time.", "Message history on every device.", "Sent, delivered and read receipts.", "Online and last-seen presence."] },
      { t: "h", text: "Keeping a connection open" },
      {
        t: "table",
        caption: "Ways to push to a client",
        head: ["Method", "How", "Notes"],
        rows: [
          ["Short polling", "Ask every few seconds", "Wasteful and slow"],
          ["Long polling", "Request waits until there is news", "Works everywhere; a new request after each message"],
          ["WebSocket", "One open, two-way connection", "The usual choice for chat"],
        ],
      },
      { t: "h", text: "The design" },
      { t: "code", lang: "text", text: "client <=WebSocket=> chat server A        client <=WS=> chat server B\n                         |   session registry: user -> server   |\n                         +--> message store (by conversation) <-+\n                         +--> pub/sub or queue to route to B\noffline recipient -> push notification service" },
      {
        t: "list",
        items: [
          "Chat servers hold many open connections and are stateful; a registry records which server each user is on.",
          "On send: store the message, then route it to the recipient's server, which pushes it down the socket.",
          "If the recipient is offline, keep it stored and send a mobile push notification.",
        ],
      },
      { t: "h", text: "Order, duplicates and storage" },
      {
        t: "cards",
        items: [
          { title: "Ordering", text: "Give each message a sequence number per conversation; clients sort by it instead of trusting clocks." },
          { title: "Dedup", text: "The client attaches its own message ID, so a resend after a dropped connection is stored once." },
          { title: "Storage", text: "A wide-column store keyed by conversation and sequence suits huge, append-heavy, range-read history." },
          { title: "Presence", text: "Heartbeats every few seconds update a TTL key; no heartbeat means offline. Fan presence out only to contacts who are looking." },
        ],
      },
    ],
    quiz: [
      { q: "Which transport is the usual choice for real-time chat in a browser?", options: ["Short polling", "WebSocket", "FTP", "SMTP"], answer: 1, why: "A WebSocket keeps one two-way connection open for instant pushes." },
      { q: "How does the system know which chat server holds a user's connection?", options: ["DNS", "A session registry mapping user to server", "The CDN", "Round robin"], answer: 1, why: "Connections are stateful, so the mapping must be recorded and looked up." },
      { q: "How should messages in a conversation be ordered?", options: ["By each client's clock", "By a per-conversation sequence number", "Alphabetically", "By message size"], answer: 1, why: "Client clocks drift; a server-assigned sequence is reliable." },
      { q: "A client resends after a network drop. What stops a duplicate message?", options: ["A client-generated message ID used for dedup", "A longer TTL", "A bigger cache", "HTTP/2"], answer: 0, why: "The server sees the same ID and stores the message once." },
    ],
  },

  "sd-case-web-crawler": {
    title: "Case study: web crawler",
    minutes: 10,
    intro:
      "A crawler fetches pages, extracts links and repeats, billions of times. It is a study in queues, politeness, deduplication and storage at scale.",
    blocks: [
      { t: "h", text: "The loop" },
      { t: "code", lang: "text", text: "seed URLs -> URL frontier (queues) -> fetchers -> DNS cache\n                ^                        |\n                |                        v\n        new, unseen URLs <- link extractor <- content store (object storage)\n                          (URL seen? / content seen?)" },
      { t: "h", text: "Estimates" },
      { t: "p", text: "One billion pages a month is about 400 pages per second. At 100 KB per page that is 100 TB a month of raw content, so pages go to object storage and only metadata to a database." },
      { t: "h", text: "The frontier" },
      {
        t: "cards",
        items: [
          { title: "Priority", text: "Front queues rank URLs by importance and how often the page changes." },
          { title: "Politeness", text: "Back queues hold one host each, so a worker waits between requests to the same site and respects robots.txt." },
          { title: "Freshness", text: "Recrawl pages that change often more often." },
        ],
      },
      { t: "h", text: "Deduplication" },
      {
        t: "table",
        caption: "Two kinds of duplicate",
        head: ["Duplicate", "Check"],
        rows: [
          ["Same URL", "Normalise the URL, then test a seen-set (a Bloom filter saves memory)"],
          ["Same content at a different URL", "Hash the page body (or a similarity hash for near duplicates)"],
        ],
      },
      { t: "h", text: "Staying robust" },
      {
        t: "list",
        items: [
          "Timeouts and size limits on every fetch.",
          "Detect spider traps such as endless calendar pages by capping depth per site.",
          "Cache DNS, because lookups would otherwise be a bottleneck.",
          "Keep the frontier on disk-backed queues so a crash does not lose progress.",
        ],
      },
    ],
    quiz: [
      { q: "What keeps a crawler from overloading one website?", options: ["A bigger cache", "Per-host queues with delays and robots.txt", "More DNS servers", "A CDN"], answer: 1, why: "Politeness means spacing requests to each host." },
      { q: "Why use a Bloom filter for seen URLs?", options: ["It stores every URL exactly, so lookups never give a false answer", "It tests membership for billions of URLs in little memory", "It sorts URLs", "It stores page content"], answer: 1, why: "It is compact; its rare false positives only skip a few pages." },
      { q: "Where should raw page content go?", options: ["The URL frontier", "Object storage", "The DNS cache", "An in-memory cache only"], answer: 1, why: "Petabytes of blobs belong in cheap, durable object storage." },
      { q: "How do you catch the same page served under two URLs?", options: ["Compare URLs", "Hash the content", "Check robots.txt", "Use HTTP/2"], answer: 1, why: "Identical bodies produce identical hashes whatever the URL." },
    ],
  },
};
