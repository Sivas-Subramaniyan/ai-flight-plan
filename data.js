// AI Flight Plan — all content and every calibratable number lives in this file.
//
// IMPORTANT: every benchmark, unit cost, value band and goal band below is a
// STARTING ASSUMPTION written for the prototype. None of it is Deloitte data.
// Calibrate before a client sees a figure. Money is in rupees unless marked $.

const DATA = {
  levels: ['', 'Runway', 'Takeoff', 'Climb', 'Cruise', 'Stratosphere'], // 1..5; 5 is a destination only

  instruments: {
    strategy: 'Strategy & value',
    data: 'Data',
    platform: 'Platform & infrastructure',
    people: 'People & fluency',
    governance: 'Governance & operations',
  },

  roles: {
    ceo: { name: 'CEO', focus: null, note: 'Start with the destination and the first waypoint.' },
    cfo: { name: 'CFO', focus: 'total', note: 'Start with the five-year total and the payback range.' },
    cio: { name: 'CIO / CTO', focus: 'aircraft', note: 'Start with Aircraft: the data and platform climb.' },
    coo: { name: 'COO', focus: 'engineers', note: 'Start with the plays and when each goes live.' },
    chro: { name: 'CHRO', focus: 'crew', note: 'Start with Crew: who needs which fluency, and when.' },
  },

  // Band midpoints in ₹ crore / people. Assumption: midpoints stand in for the band.
  revBands: [
    { label: '₹500 – 1,000 cr', v: 750, craft: 'Turboprop' },
    { label: '₹1,000 – 5,000 cr', v: 2500, craft: 'Regional jet' },
    { label: '₹5,000 – 20,000 cr', v: 10000, craft: 'Narrow-body' },
    { label: '₹20,000 – 50,000 cr', v: 30000, craft: 'Wide-body' },
    { label: '₹50,000 cr +', v: 75000, craft: 'Long-haul flagship' },
  ],
  empBands: [
    { label: '1,000 – 5,000', v: 2500 },
    { label: '5,000 – 20,000', v: 10000 },
    { label: '20,000 – 50,000', v: 30000 },
    { label: '50,000 – 1,00,000', v: 70000 },
    { label: '1,00,000 +', v: 150000 },
  ],

  ambitions: {
    cost: 'Cut cost',
    revenue: 'Grow revenue',
    speed: 'Decide and deliver faster',
    risk: 'Control risk',
    product: 'Launch AI-native products',
  },
  dials: {
    follower: { name: 'Fast follower', line: 'Proven plays, safe pace.' },
    leader: { name: 'Industry leader', line: 'Ahead of peers by year 3.' },
    native: { name: 'AI-native', line: 'Run on AI by year 5.' },
  },

  comingSoon: ['Insurance', 'Pharma & life sciences', 'Telecom', 'Energy & utilities', 'Technology & services'],

  // What holds each instrument down, by current level (index 1..4).
  holding: {
    strategy: ['', 'AI is an experiment, not yet a funded agenda with owners.', 'Pilots are funded one by one; nothing ranks them against each other.', 'The agenda exists; AI targets are not yet in business P&Ls.', 'Strong. The next step is stopping weak bets faster.'],
    data: ['', 'Data is locked in separate systems; AI cannot see the full picture.', 'Data is consolidated but stale; agents need it fresh and trusted.', 'A trusted daily view exists; live, machine-readable data is the next climb.', 'Strong. Extend lineage and access to every domain.'],
    platform: ['', 'No shared place to build; every idea starts from zero.', 'Each use case is a custom project; little is reused.', 'A governed platform exists; model routing and reuse are the next climb.', 'Strong. Keep driving unit cost down.'],
    people: ['', 'Most people have not used AI on real work.', 'A few enthusiasts carry it; the organisation has not been trained.', 'People are trained; work itself has not been redesigned around AI.', 'Strong. Keep skills current as the tools change.'],
    governance: ['', 'No way to explain or audit an AI decision.', 'Oversight is manual and after the fact.', 'Logs and approvals cover key models; cost per transaction is not tracked.', 'Strong. Automate monitoring as volume grows.'],
  },

  // Bill of requirements: what "reaching level N" means (index 2..5).
  requirements: {
    strategy: ['', '', 'Named sponsor and funded pilots', 'Board-approved AI agenda with value targets and owners', 'AI targets in every business P&L; quarterly portfolio review', 'AI as the operating model, not a programme'],
    data: ['', '', 'Priority data sources consolidated in one store', 'One trusted, daily-refreshed view for priority domains; document extraction', 'Live, machine-readable data with lineage and access controls', 'Data products that agents find and use on their own'],
    platform: ['', '', 'Approved AI tooling for a first department', 'Governed AI platform: approved models, reusable components, guardrails', 'Model routing by cost and capability; evaluation and release pipeline', 'Agent platform: orchestration, memory and tool access at enterprise scale'],
    people: ['', '', 'AI literacy for leaders and early adopters', 'Organisation-wide fluency programme with power-user tracks', 'Roles and workflows redesigned around AI; AI in performance goals', 'AI-native ways of working as the default'],
    governance: ['', '', 'AI usage policy with a named owner', 'Model inventory, decision logs and approval workflow', 'Replayable decisions, continuous monitoring, cost per transaction', 'Automated controls and assurance for autonomous agents'],
  },

  // Questions shared by all industries. Answers score 1..4 in the order written.
  commonQuestions: {
    portfolio: { inst: 'strategy', q: 'How do you decide which AI idea gets money?', a: ['Whoever asks loudest', 'Case by case, on a business case', 'One portfolio, ranked by value and risk', 'Reviewed every quarter: weak bets stopped, winners scaled'] },
    models: { inst: 'platform', q: 'Where do your AI models run?', a: ['Public chat tools, used informally', 'One vendor tool, bought for one department', 'A governed platform with approved models', 'A platform that routes each job to the cheapest capable model'] },
    builders: { inst: 'people', q: 'Who builds your AI solutions?', a: ['Nobody in-house', 'Vendors, with a small internal team coordinating', 'An internal AI team working with partners', 'Product teams in each business, with their own AI engineers'] },
    cost: { inst: 'governance', q: 'Do you know what AI costs you each month?', a: ['No', 'Only the licence invoices', 'Usage and cost by team', 'Cost per transaction, tracked against the value it creates'] },
  },

  industries: {
    banking: {
      name: 'Banking & financial services',
      org: 'the bank',
      revLabel: 'Total income',
      itPct: 7, // assumption: IT spend as % of total income
      deskShare: 0.9, // assumption: share of staff who would use an AI assistant
      peer: { strategy: [2, 3], data: [2, 3], platform: [2, 3], people: [1.5, 2.5], governance: [2.5, 3.5] }, // assumption
      questions: [
        { inst: 'strategy', q: 'Where does AI sit in the bank\'s plan today?', a: ['Individual teams try tools on their own', 'A few funded pilots, no shared targets', 'A board-approved AI agenda with owners and value targets', 'AI targets are part of every business head\'s P&L'] },
        'portfolio',
        { inst: 'data', q: 'A relationship manager needs a customer\'s full picture: accounts, loans, cards, complaints. Today…', a: ['It takes calls and spreadsheets across systems', 'A report exists, but it is days old', 'One trusted customer view, refreshed daily', 'A live view that both people and AI agents read'] },
        { inst: 'data', q: 'KYC papers, bank statements and loan agreements are…', a: ['Scans in folders, read by people', 'Digitised, but searched by hand', 'Extracted and indexed for key products', 'Machine-readable across the bank, with lineage'] },
        { inst: 'platform', q: 'A team wants to launch a new AI use case. How long until it is live?', a: ['We have never taken one live', 'Six months or more, built from scratch each time', 'Two to three months on a shared platform', 'Weeks, using reusable components and guardrails'] },
        'models',
        { inst: 'people', q: 'If 100 employees had to use AI on a real task tomorrow…', a: ['Most would not know where to start', 'A few enthusiasts would manage', 'Most are trained and use it every week', 'It is part of how their work is designed and measured'] },
        'builders',
        { inst: 'governance', q: 'The regulator asks how an AI-assisted credit decision was made. You…', a: ['Could not reconstruct it', 'Could explain it after a manual investigation', 'Have logs and model documentation for key models', 'Can replay any decision, with human sign-off recorded'] },
        'cost',
      ],
      goals: { // {lo}–{hi} are indicative ambition bands at "Industry leader"; assumption
        cost: { t: 'cut cost-to-income by {lo}–{hi} points', b: [2, 4] },
        revenue: { t: 'lift revenue per relationship manager by {lo}–{hi}%', b: [10, 20] },
        speed: { t: 'cut credit turnaround time by {lo}–{hi}%', b: [30, 50] },
        risk: { t: 'cut fraud and credit losses by {lo}–{hi}%', b: [8, 15] },
        product: { t: 'earn {lo}–{hi}% of income from AI-native products', b: [3, 6] },
      },
      // vol: transactions a year per ₹ crore of revenue ('rev') or per employee ('emp').
      // tokens: per transaction, input + output, including agent loops.
      // build: person-months for a mid-size company (scaled by size in the engine).
      // value: annual run-rate benefit as % of revenue, [low, high]. All assumptions;
      // set lower for manufacturing and retail, where margins on revenue are thinner.
      plays: [
        { id: 'service', name: 'Customer service agents', line: 'Routine requests resolved across chat, voice and email.', drivers: ['cost', 'speed'], wp: 1, need: { data: 2, platform: 2, governance: 2, people: 2 }, vol: { per: 'rev', n: 1200 }, tokens: 6000, tier: 'light', build: 90, value: [0.15, 0.4] },
        { id: 'rm', name: 'Relationship manager copilot', line: 'Every RM starts the day with a brief, next best action and drafted outreach.', drivers: ['revenue', 'speed'], wp: 1, need: { data: 3, platform: 2, governance: 2, people: 2 }, vol: { per: 'emp', n: 690 }, tokens: 8000, tier: 'standard', build: 80, value: [0.2, 0.6] },
        { id: 'kyc', name: 'KYC and onboarding agents', line: 'Documents read, checked and filed; people handle exceptions.', drivers: ['cost', 'speed', 'risk'], wp: 1, need: { data: 2, platform: 2, governance: 3 }, vol: { per: 'rev', n: 60 }, tokens: 40000, tier: 'light', build: 90, value: [0.1, 0.25] },
        { id: 'contract', name: 'Contract intelligence', line: 'Agreements and circulars read; obligations and risks flagged.', drivers: ['risk', 'speed'], wp: 1, need: { data: 2, platform: 2, governance: 2 }, vol: { per: 'rev', n: 5 }, tokens: 120000, tier: 'standard', build: 60, value: [0.03, 0.1], demo: true },
        { id: 'credit', name: 'AI-assisted credit and risk approval', line: 'Agents spread financials and draft the credit note; a human approves.', drivers: ['speed', 'risk', 'cost'], wp: 2, need: { data: 3, platform: 3, governance: 4, people: 3 }, vol: { per: 'rev', n: 40 }, tokens: 150000, tier: 'standard', build: 160, value: [0.25, 0.6], demo: true },
        { id: 'collections', name: 'Collections and early-warning agents', line: 'Stress spotted early; outreach tailored to each borrower.', drivers: ['risk', 'revenue'], wp: 2, need: { data: 3, platform: 3, governance: 3 }, vol: { per: 'rev', n: 300 }, tokens: 5000, tier: 'light', build: 110, value: [0.2, 0.5] },
        { id: 'fraud', name: 'Fraud and AML investigation copilot', line: 'Alerts triaged and case files assembled for investigators.', drivers: ['risk', 'cost'], wp: 2, need: { data: 3, platform: 3, governance: 4 }, vol: { per: 'rev', n: 25 }, tokens: 60000, tier: 'standard', build: 130, value: [0.1, 0.3] },
        { id: 'pricing', name: 'Pricing impact simulator', line: 'Rate and fee changes tested on the portfolio before launch.', drivers: ['revenue'], wp: 2, need: { data: 4, platform: 3, governance: 3 }, vol: { per: 'rev', n: 2 }, tokens: 200000, tier: 'premium', build: 100, value: [0.15, 0.4], demo: true },
        { id: 'advisor', name: 'AI-native advisory products', line: 'Always-on personal financial guidance, sold as a product.', drivers: ['product', 'revenue'], wp: 3, need: { data: 4, platform: 4, governance: 4, people: 3 }, vol: { per: 'rev', n: 3000 }, tokens: 5000, tier: 'standard', build: 220, value: [0.4, 1.0] },
      ],
    },

    manufacturing: {
      name: 'Manufacturing & automotive',
      org: 'the company',
      revLabel: 'Revenue',
      itPct: 2,
      deskShare: 0.35,
      peer: { strategy: [1.5, 2.5], data: [1.5, 2.5], platform: [1.5, 2.5], people: [1.5, 2.5], governance: [1.5, 2.5] },
      questions: [
        { inst: 'strategy', q: 'Where is AI in the plant and business plan?', a: ['A few engineers experiment', 'Pilots on one line or in one plant', 'A funded roadmap across plants, with value targets', 'AI gains are built into every plant\'s annual operating plan'] },
        'portfolio',
        { inst: 'data', q: 'A machine on the line starts drifting out of tolerance. Today…', a: ['We find out when parts are rejected', 'Sensor data exists, but stays in the machine\'s own system', 'Plant data flows to one platform; alerts reach the supervisor', 'Machine, quality and maintenance data is joined live and acted on'] },
        { inst: 'data', q: 'Supplier, inventory and demand data are…', a: ['In separate ERPs and spreadsheets', 'Consolidated monthly for reporting', 'One planning view, refreshed daily', 'Shared live with suppliers and dealers, readable by AI agents'] },
        { inst: 'platform', q: 'A pilot works in one plant. Getting it to ten plants takes…', a: ['We have not got past a pilot', 'A new project for each plant', 'A few months on a common platform', 'Weeks: a template rollout, edge and cloud ready'] },
        'models',
        { inst: 'people', q: 'On the shop floor and in the offices, AI today is…', a: ['Something people read about', 'Used by a few engineers and analysts', 'A trained habit for supervisors, planners and engineers', 'Built into standard work and daily management'] },
        'builders',
        { inst: 'governance', q: 'An AI system recommends changing a process setting that affects quality or safety. You…', a: ['Have no rules for this', 'Rely on the engineer\'s judgement', 'Have approval steps and logs for such changes', 'Have tested limits, human sign-off and automatic rollback'] },
        'cost',
      ],
      goals: {
        cost: { t: 'cut conversion cost by {lo}–{hi}%', b: [4, 8] },
        revenue: { t: 'lift aftermarket and service revenue by {lo}–{hi}%', b: [8, 15] },
        speed: { t: 'cut plan-to-produce cycle time by {lo}–{hi}%', b: [20, 35] },
        risk: { t: 'cut unplanned downtime by {lo}–{hi}%', b: [20, 40] },
        product: { t: 'earn {lo}–{hi}% of revenue from AI-enabled products and services', b: [3, 6] },
      },
      plays: [
        { id: 'pdm', name: 'Predictive maintenance', line: 'Failures predicted and work orders raised before the line stops.', drivers: ['cost', 'risk', 'speed'], wp: 1, need: { data: 3, platform: 2, governance: 2 }, vol: { per: 'rev', n: 200 }, tokens: 4000, tier: 'light', build: 110, value: [0.15, 0.4], demo: true },
        { id: 'procure', name: 'Procurement negotiation engine', line: 'Should-cost, supplier history and negotiation moves prepared for every buy.', drivers: ['cost'], wp: 1, need: { data: 2, platform: 2, governance: 2 }, vol: { per: 'rev', n: 8 }, tokens: 80000, tier: 'standard', build: 80, value: [0.15, 0.45], demo: true },
        { id: 'shopfloor', name: 'Shop-floor knowledge assistant', line: 'Operators and technicians ask the manuals, SOPs and past fixes.', drivers: ['cost', 'speed'], wp: 1, need: { data: 2, platform: 2, governance: 2, people: 2 }, vol: { per: 'emp', n: 400 }, tokens: 5000, tier: 'light', build: 60, value: [0.05, 0.15] },
        { id: 'quality', name: 'Vision and quality agents', line: 'Defects caught at the station; root causes traced automatically.', drivers: ['cost', 'risk'], wp: 2, need: { data: 3, platform: 3, governance: 3 }, vol: { per: 'rev', n: 2000 }, tokens: 1500, tier: 'light', build: 140, value: [0.1, 0.3] },
        { id: 'planner', name: 'Demand and production planning copilot', line: 'Plans rebuilt daily from demand, stock and capacity.', drivers: ['cost', 'speed', 'revenue'], wp: 2, need: { data: 3, platform: 3, governance: 2, people: 3 }, vol: { per: 'rev', n: 50 }, tokens: 30000, tier: 'standard', build: 130, value: [0.1, 0.3] },
        { id: 'supply', name: 'Supply chain disruption simulator', line: 'Shocks simulated across tiers; responses ranked before they are needed.', drivers: ['risk', 'speed'], wp: 2, need: { data: 4, platform: 3, governance: 2 }, vol: { per: 'rev', n: 3 }, tokens: 250000, tier: 'premium', build: 120, value: [0.1, 0.25], demo: true },
        { id: 'dealer', name: 'Dealer and aftermarket service agents', line: 'Parts, warranty and service queries answered and upsold.', drivers: ['revenue', 'cost'], wp: 2, need: { data: 3, platform: 2, governance: 2 }, vol: { per: 'rev', n: 400 }, tokens: 6000, tier: 'light', build: 100, value: [0.08, 0.2] },
        { id: 'engineering', name: 'Product innovation assistant', line: 'Design options, simulations and compliance checks drafted for engineers.', drivers: ['product', 'speed'], wp: 2, need: { data: 3, platform: 3, governance: 3, people: 3 }, vol: { per: 'emp', n: 150 }, tokens: 20000, tier: 'standard', build: 120, value: [0.08, 0.25], demo: true },
        { id: 'autonomous', name: 'Self-optimising plant', line: 'Agents tune process settings within tested limits, shift by shift.', drivers: ['product', 'cost'], wp: 3, need: { data: 4, platform: 4, governance: 4, people: 3 }, vol: { per: 'rev', n: 5000 }, tokens: 2000, tier: 'standard', build: 240, value: [0.25, 0.6] },
      ],
    },

    retail: {
      name: 'Retail & consumer goods',
      org: 'the company',
      revLabel: 'Sales',
      itPct: 1.5,
      deskShare: 0.3,
      peer: { strategy: [2, 3], data: [2, 3], platform: [1.5, 2.5], people: [1.5, 2.5], governance: [1.5, 2.5] },
      questions: [
        { inst: 'strategy', q: 'Where is AI in the commercial plan?', a: ['Teams try tools on their own', 'Pilots in marketing or e-commerce', 'A funded agenda across merchandising, supply chain and stores', 'AI targets sit in every category and channel plan'] },
        'portfolio',
        { inst: 'data', q: 'You want yesterday\'s sales, stock and margin by store and SKU. Today…', a: ['It takes days and several teams', 'Weekly reports, often disputed', 'One trusted daily view', 'A live view that pricing and replenishment systems act on'] },
        { inst: 'data', q: 'What you know about a customer across store, app and loyalty is…', a: ['Scattered: we know transactions, not customers', 'A loyalty database used for campaigns', 'One customer profile across channels', 'A live profile driving offers in every channel, with consent tracked'] },
        { inst: 'platform', q: 'A new AI idea, say a markdown optimiser, would reach all stores in…', a: ['We have never taken one live', 'Six months or more, built from scratch', 'Two to three months on a shared platform', 'Weeks, using reusable components and guardrails'] },
        'models',
        { inst: 'people', q: 'Among buyers, planners and store managers, AI today is…', a: ['Something people read about', 'Used by a few enthusiasts', 'A trained habit, used every week', 'Built into how ranges, prices and rosters are decided'] },
        'builders',
        { inst: 'governance', q: 'An AI system sets a wrong price or writes a wrong product claim. You…', a: ['Would learn from a customer complaint', 'Might catch it in a manual review', 'Have approval rules and audit logs for prices and content', 'Have automatic checks and a named owner for every AI output'] },
        'cost',
      ],
      goals: {
        cost: { t: 'cut cost-to-serve by {lo}–{hi}%', b: [6, 12] },
        revenue: { t: 'lift like-for-like sales by {lo}–{hi}%', b: [3, 6] },
        speed: { t: 'cut time from decision to shelf by {lo}–{hi}%', b: [30, 50] },
        risk: { t: 'cut stock-outs and waste by {lo}–{hi}%', b: [15, 30] },
        product: { t: 'earn {lo}–{hi}% of sales through AI-native channels', b: [4, 8] },
      },
      plays: [
        { id: 'pricing', name: 'Pricing impact simulator', line: 'Price and promotion moves tested on demand and margin before launch.', drivers: ['revenue'], wp: 1, need: { data: 3, platform: 2, governance: 2 }, vol: { per: 'rev', n: 20 }, tokens: 100000, tier: 'standard', build: 100, value: [0.1, 0.25], demo: true },
        { id: 'service', name: 'Customer service agents', line: 'Orders, returns and queries resolved in every channel.', drivers: ['cost', 'speed'], wp: 1, need: { data: 2, platform: 2, governance: 2 }, vol: { per: 'rev', n: 1500 }, tokens: 5000, tier: 'light', build: 80, value: [0.03, 0.1] },
        { id: 'content', name: 'Product content and campaign factory', line: 'Listings, images and campaigns produced and localised in hours.', drivers: ['speed', 'revenue', 'cost'], wp: 1, need: { data: 2, platform: 2, governance: 3 }, vol: { per: 'rev', n: 300 }, tokens: 8000, tier: 'standard', build: 60, value: [0.03, 0.1] },
        { id: 'store', name: 'Store manager copilot', line: 'Each store gets a daily plan: stock gaps, rosters, local actions.', drivers: ['speed', 'cost'], wp: 1, need: { data: 3, platform: 2, governance: 2, people: 2 }, vol: { per: 'emp', n: 300 }, tokens: 5000, tier: 'light', build: 70, value: [0.03, 0.1] },
        { id: 'replen', name: 'Forecasting and replenishment agents', line: 'Demand forecast by store and SKU; orders placed within limits.', drivers: ['cost', 'revenue', 'risk'], wp: 2, need: { data: 3, platform: 3, governance: 2 }, vol: { per: 'rev', n: 3000 }, tokens: 1500, tier: 'light', build: 150, value: [0.1, 0.3] },
        { id: 'buyer', name: 'Buyer\'s cockpit', line: 'Range reviews, supplier scorecards and negotiation prep in one place.', drivers: ['cost', 'speed'], wp: 2, need: { data: 3, platform: 3, governance: 2, people: 3 }, vol: { per: 'rev', n: 15 }, tokens: 80000, tier: 'standard', build: 110, value: [0.07, 0.2], demo: true },
        { id: 'personal', name: 'Personalised offers in every channel', line: 'One customer, one conversation, across store, app and messaging.', drivers: ['revenue'], wp: 2, need: { data: 4, platform: 3, governance: 3 }, vol: { per: 'rev', n: 20000 }, tokens: 800, tier: 'light', build: 160, value: [0.12, 0.3] },
        { id: 'supply', name: 'Supply chain disruption simulator', line: 'Shocks simulated; re-routing and re-buying ranked in advance.', drivers: ['risk'], wp: 2, need: { data: 4, platform: 3, governance: 2 }, vol: { per: 'rev', n: 3 }, tokens: 250000, tier: 'premium', build: 110, value: [0.03, 0.1], demo: true },
        { id: 'storefront', name: 'Agentic AI storefront', line: 'Shoppers\' AI agents and yours browse, bargain and buy.', drivers: ['product', 'revenue'], wp: 3, need: { data: 4, platform: 4, governance: 4, people: 3 }, vol: { per: 'rev', n: 10000 }, tokens: 4000, tier: 'standard', build: 220, value: [0.15, 0.5], demo: true },
      ],
    },
  },

  // ---------- Cost model assumptions (all starting assumptions) ----------
  assumptions: {
    fx: 95, // ₹ per $
    workDays: 230,
    // $ per 1M tokens. Tiers taken from the Oct-2026 "Tokens for Partners" page; not re-verified since.
    prices: { light: { in: 0.10, out: 0.50 }, standard: { in: 2, out: 10 }, premium: { in: 10, out: 50 } },
    inputShare: 0.8, // share of tokens that are input
    assistant: { reqPerDay: 15, tokensPerReq: 3000, mix: { light: 0.7, standard: 0.3 } }, // costed on usage, not per-seat licences
    adoption: { follower: [0.15, 0.30, 0.50], leader: [0.25, 0.50, 0.75], native: [0.35, 0.70, 0.90] }, // desk staff using assistants, by period
    fluency: {
      literacy: 4000, power: 40000, leader: 200000, // ₹ per head
      leaderShare: 0.01, change: 0.2, // top 1% get the leader track; +20% change management
      coverage: { follower: 0.6, leader: 0.85, native: 1 },
      powerShare: { follower: 0.08, leader: 0.15, native: 0.25 },
      phase: { follower: [0.3, 0.3, 0.4], leader: [0.45, 0.3, 0.25], native: [0.6, 0.25, 0.15] },
    },
    infra: { pctPerLevel: { data: 0.04, platform: 0.03, governance: 0.015 }, runShare: 0.2 }, // share of annual IT spend to climb one level
    targets: { follower: [2.5, 3, 3.5], leader: [3, 3.5, 4], native: [3, 4, 5] }, // foundation level by year 2 / 3 / 5
    builders: { fteMonth: 400000, coe: { follower: 6, leader: 12, native: 25 }, coeRamp: [0.5, 0.8, 1, 1, 1], runShare: 0.2 }, // ₹ per person-month, blended in-house + partner
    climb: [1, 1.5, 2.5], // levels an instrument can safely climb by year 2 / 3 / 5
    pull: { follower: 0, leader: 1, native: 2 }, // waypoints a play is pulled ahead of its safe slot
    playCount: { follower: 5, leader: 7, native: 9 },
    goalMult: { follower: 0.6, leader: 1, native: 1.5 },
    range: { fuel: [0.6, 1.6], crew: [0.8, 1.3], aircraft: [0.75, 1.5], engineers: [0.8, 1.5] }, // low / high around the central figure
  },
};

if (typeof module !== 'undefined') module.exports = DATA;
