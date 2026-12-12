import { ALGORITHM_PROBLEMS, AlgorithmProblem } from './visualizerProblems';

export const COMPANY_REPO_URL = 'https://github.com/liquidslr/leetcode-company-wise-problems';
export const COMPANY_REPO_RAW_BASE =
  'https://raw.githubusercontent.com/liquidslr/leetcode-company-wise-problems/main';

export interface CompanyTimeframeOption {
  file:
    | '1. Thirty Days.csv'
    | '2. Three Months.csv'
    | '3. Six Months.csv'
    | '4. More Than Six Months.csv'
    | '5. All.csv';
  shortLabel: string;
  label: string;
}

export const COMPANY_TIMEFRAMES: CompanyTimeframeOption[] = [
  { file: '1. Thirty Days.csv', shortLabel: '30 Days', label: 'Last 30 Days' },
  { file: '2. Three Months.csv', shortLabel: '3 Months', label: 'Last 3 Months' },
  { file: '3. Six Months.csv', shortLabel: '6 Months', label: 'Last 6 Months' },
  { file: '4. More Than Six Months.csv', shortLabel: '6+ Months', label: 'More Than 6 Months' },
  { file: '5. All.csv', shortLabel: 'All Time', label: 'All Time' },
];

export const FEATURED_COMPANIES: readonly string[] = [
  'Google',
  'Amazon',
  'Meta',
  'Microsoft',
  'Apple',
  'Netflix',
  'Uber',
  'Adobe',
  'Goldman Sachs',
  'Atlassian',
  'Nvidia',
  'Stripe',
  'Flipkart',
  'tcs',
];

export const ALL_REPO_COMPANIES: readonly string[] = [
  'AMD',
  'AQR Capital Management',
  'Accenture',
  'Accolite',
  'Acko',
  'Activision',
  'Adobe',
  'Affirm',
  'Agoda',
  'Airbnb',
  'Airbus SE',
  'Airtel',
  'Airwallex',
  'Akamai',
  'Akuna Capital',
  'Alibaba',
  'Altimetrik',
  'Amadeus',
  'Amazon',
  'Amdocs',
  'American Express',
  'Analytics quotient',
  'Anduril',
  'Aon',
  'Apollo.io',
  'AppDynamics',
  'AppFolio',
  'Apple',
  'Applied Intuition',
  'Arcesium',
  'Arista Networks',
  'Asana',
  'Atlassian',
  'Attentive',
  'Audible',
  'Aurora',
  'Autodesk',
  'Avalara',
  'Avito',
  'Axon',
  'BILL Holdings',
  'BNY Mellon',
  'BP',
  'Baidu',
  'Bank of America',
  'Barclays',
  'Bentley Systems',
  'BharatPe',
  'BitGo',
  'BlackRock',
  'BlackStone',
  'Blizzard',
  'Block',
  'Bloomberg',
  'Bolt',
  'Booking.com',
  'Bosch',
  'Box',
  'Braze',
  'Brex',
  'Bridgewater Associates',
  'ByteDance',
  'CARS24',
  'CEDCOSS',
  'CME Group',
  'CRED',
  'CTC',
  'CVENT',
  'Cadence',
  'Canonical',
  'Capgemini',
  'Capital One',
  'Careem',
  'Cashfree',
  'Celigo',
  'Chewy',
  'Chime',
  'Circle',
  'Cisco',
  'Citadel',
  'Citigroup',
  'Citrix',
  'Clari',
  'Cleartrip',
  'Cloudera',
  'Cloudflare',
  'Coforge',
  'Cognizant',
  'Cohesity',
  'Coinbase',
  'Comcast',
  'Commvault',
  'Compass',
  'Confluent',
  'ConsultAdd',
  'Coupang',
  'Coursera',
  'Coveo',
  'Credit Karma',
  'Criteo',
  'CrowdStrike',
  'Cruise',
  'CureFit',
  'DE Shaw',
  'DP world',
  'DRW',
  'DXC Technology',
  'Darwinbox',
  'Databricks',
  'Datadog',
  'Dataminr',
  'Delhivery',
  'Deliveroo',
  'Dell',
  'Deloitte',
  'DeltaX',
  'Deutsche Bank',
  'DevRev',
  'Devsinc',
  'Devtron',
  'Directi',
  'Disney',
  'Docusign',
  'DoorDash',
  'Dream11',
  'Dropbox',
  'Druva',
  'Dunzo',
  'Duolingo',
  'EPAM Systems',
  'EY',
  'EarnIn',
  'Edelweiss Group',
  'Electronic Arts',
  'Epic Systems',
  'Expedia',
  'FPT',
  'FactSet',
  'Faire',
  'Fastenal',
  'Fidelity',
  'Fiverr',
  'Flexera',
  'Flexport',
  'Flipkart',
  'Fortinet',
  'Freecharge',
  'FreshWorks',
  'GE Digital',
  'GE Healthcare',
  'GSA Capital',
  'GSN Games',
  'Gameskraft',
  'Garmin',
  'Geico',
  'General Motors',
  'Genpact',
  'GoDaddy',
  'Gojek',
  'Goldman Sachs',
  'Google',
  'Grab',
  'Grammarly',
  'Graviton',
  'Groupon',
  'Groww',
  'Grubhub',
  'Guidewire',
  'Gusto',
  'HCL',
  'HP',
  'HPE',
  'HSBC',
  'Harness',
  'HashedIn',
  'Hertz',
  'HiLabs',
  'Highspot',
  'Hive',
  'Hiver',
  'Honeywell',
  'Hotstar',
  'Houzz',
  'Huawei',
  'Hubspot',
  'Hudson River Trading',
  'Hulu',
  'IBM',
  'IIT Bombay',
  'IMC',
  'INDmoney',
  'IVP',
  'IXL',
  'InMobi',
  'Indeed',
  'Info Edge',
  'Informatica',
  'Infosys',
  'Instacart',
  'Intel',
  'Intuit',
  'J.P. Morgan',
  'Jane Street',
  'Jump Trading',
  'Juniper Networks',
  'Juspay',
  'KLA',
  'Kakao',
  'Karat',
  'Komprise',
  'LINE',
  'LTI',
  'Larsen & Toubro',
  'Lendingkart Technologies',
  'Lenskart',
  'Licious',
  'Liftoff',
  'LinkedIn',
  'LiveRamp',
  "Lowe's",
  'Lucid',
  'Luxoft',
  'Lyft',
  'MAQ Software',
  'MSCI',
  'Machine Zone',
  'MakeMyTrip',
  'Mapbox',
  'Mastercard',
  'MathWorks',
  'McKinsey',
  'Media.net',
  'Meesho',
  'Mercari',
  'Meta',
  'Microsoft',
  'Microstrategy',
  'Millennium',
  'MindTree',
  'Mindtickle',
  'Miro',
  'Mitsogo',
  'Mixpanel',
  'Mobileye',
  'Moengage',
  'Moloco',
  'MongoDB',
  'Morgan Stanley',
  'Mountblue',
  'Moveworks',
  'Myntra',
  'NCR',
  'Nagarro',
  'National Instruments',
  'National Payments Corporation of India',
  'Navan',
  'Navi',
  'NetApp',
  'NetEase',
  'Netflix',
  'Netskope',
  'Netsuite',
  'Nextdoor',
  'Niantic',
  'Nielsen',
  'Nike',
  'NinjaCart',
  'Nokia',
  'Nordstrom',
  'Notion',
  'Nuro',
  'Nutanix',
  'Nvidia',
  'Nykaa',
  'OKX',
  'Odoo',
  'Okta',
  'Ola Cabs',
  'OpenAI',
  'Opendoor',
  'Optiver',
  'Optum',
  'Oracle',
  'Otter.ai',
  'Ozon',
  'Palantir Technologies',
  'Palo Alto Networks',
  'Patreon',
  'PayPal',
  'PayPay',
  'PayU',
  'Paycom',
  'Paytm',
  'Peloton',
  'PhonePe',
  'Pinterest',
  'Pocket Gems',
  'Point72',
  'Pony.ai',
  'Poshmark',
  'Postmates',
  'PubMatic',
  'Publicis Sapient',
  'Pure Storage',
  'Pwc',
  'QBurst',
  'Qualcomm',
  'Qualtrics',
  'Quora',
  'RBC',
  'Rakuten',
  'Reddit',
  'Remitly',
  'Revolut',
  'Riot Games',
  'Ripple',
  'Rippling',
  'Rivian',
  'Robinhood',
  'Roblox',
  'Roche',
  'Rokt',
  'Roku',
  'Rubrik',
  'SAP',
  'SIG',
  'SOTI',
  'Salesforce',
  'Samsara',
  'Samsung',
  'Scale AI',
  'Sentry',
  'ServiceNow',
  'ShareChat',
  'Shopee',
  'Shopify',
  'Siemens',
  'Sigmoid',
  'Slice',
  'Smartsheet',
  'Snap',
  'Snapdeal',
  'Snowflake',
  'SoFi',
  'Societe Generale',
  'Softwire',
  'Sony',
  'SoundHound',
  'Splunk',
  'Spotify',
  'Sprinklr',
  'Squarepoint Capital',
  'Squarespace',
  'StackAdapt',
  'Stackline',
  'Stripe',
  'Sumo Logic',
  'Swiggy',
  'Synopsys',
  'Tanium',
  'Target',
  'Tech Mahindra',
  'Tejas Networks',
  'Tekion',
  'Tencent',
  'Teradata',
  'Tesco',
  'Tesla',
  'Texas Instruments',
  'The Trade Desk',
  'Thomson Reuters',
  'ThoughtWorks',
  'ThousandEyes',
  'Tiger Analytics',
  'TikTok',
  'Tinder',
  'Tinkoff',
  'Toast',
  'Toptal',
  'Tower Research Capital',
  'Trexquant',
  'Trilogy',
  'Tripadvisor',
  'TuSimple',
  'Turing',
  'Turo',
  'Turvo',
  'Twilio',
  'Twitch',
  'Two Sigma',
  'UBS',
  'UKG',
  'USAA',
  'Uber',
  'UiPath',
  'Unity',
  'Upstart',
  'Urban Company',
  'VK',
  'VMware',
  'Valve',
  'Vanguard',
  'Veeva Systems',
  'Verily',
  'Veritas',
  'Verkada',
  'Vimeo',
  'Virtu Financial',
  'Virtusa',
  'Visa',
  'Walmart Labs',
  'Warnermedia',
  'WatchGuard',
  'Wayfair',
  'Waymo',
  'WeRide',
  'Wealthfront',
  'Wells Fargo',
  'Western Digital',
  'Whatnot',
  'WinZO',
  'Wipro',
  'Wise',
  'Wish',
  'Wissen Technology',
  'Wix',
  'Workday',
  'Works Applications',
  'WorldQuant',
  'X',
  'Yahoo',
  'Yandex',
  'Yelp',
  'Yext',
  'ZS Associates',
  'ZScaler',
  'Zalando',
  'Zendesk',
  'Zenefits',
  'Zepto',
  'Zeta',
  'Zillow',
  'ZipRecruiter',
  'Zluri',
  'Zoho',
  'Zomato',
  'Zoom',
  'Zoox',
  'Zopsmart',
  'Zynga',
  'athenahealth',
  'blinkit',
  'carwale',
  'ciena',
  'eBay',
  'fourkites',
  'instabase',
  'jio',
  'josh technology',
  'opentext',
  'oyo',
  'peak6',
  'persistent systems',
  'razorpay',
  'redbus',
  'smartnews',
  'tcs',
  'thoughtspot',
  'zeta suite',
];

export interface CompanyProblemRow {
  slug: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  frequency: number;
  acceptanceRate: number;
  link: string;
  topics: string[];
  matchedProblemId?: string;
}

export const COMPANY_SOLVED_STORAGE_KEY = 'polyglotmesh_company_solved_v1';

export function readStoredCompanySolvedSlugs(): string[] {
  try {
    const raw = window.localStorage.getItem(COMPANY_SOLVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveStoredCompanySolvedSlugs(slugs: string[]): void {
  try {
    window.localStorage.setItem(COMPANY_SOLVED_STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // ignore quota errors
  }
}

export function formatCompanyDisplayName(name: string): string {
  if (name === 'tcs') return 'TCS';
  if (name === 'jio') return 'Jio';
  if (name === 'oyo') return 'OYO';
  if (name === 'eBay') return 'eBay';
  return name.charAt(0) === name.charAt(0).toLowerCase()
    ? name.replace(/\b\w/g, (c) => c.toUpperCase())
    : name;
}

export function normalizeProblemKey(input: string): string {
  return input
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const ALGORITHM_BY_SLUG = new Map<string, AlgorithmProblem>();
for (const prob of ALGORITHM_PROBLEMS) {
  ALGORITHM_BY_SLUG.set(normalizeProblemKey(prob.id), prob);
  ALGORITHM_BY_SLUG.set(normalizeProblemKey(prob.title), prob);
}

export function findMatchingAlgorithmProblem(slug: string, title: string): AlgorithmProblem | undefined {
  return (
    ALGORITHM_BY_SLUG.get(normalizeProblemKey(slug)) ||
    ALGORITHM_BY_SLUG.get(normalizeProblemKey(title))
  );
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function extractSlugFromLink(link: string, fallbackTitle: string): string {
  const match = link.match(/\/problems\/([^/?#]+)/i);
  if (match && match[1]) return match[1].toLowerCase();
  return normalizeProblemKey(fallbackTitle);
}

function parseAcceptancePercentage(raw: string): number {
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  // Repository CSV stores e.g. 0.0058036 for 58.0%
  if (parsed <= 0.015) return Math.min(100, Math.round(parsed * 100000) / 10);
  if (parsed <= 1) return Math.min(100, Math.round(parsed * 1000) / 10);
  return Math.min(100, Math.round(parsed * 10) / 10);
}

export function parseCompanyProblemsCsv(csvText: string): CompanyProblemRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idxDifficulty = header.findIndex((h) => h.includes('difficulty'));
  const idxTitle = header.findIndex((h) => h.includes('title'));
  const idxFreq = header.findIndex((h) => h.includes('frequency'));
  const idxAccept = header.findIndex((h) => h.includes('acceptance'));
  const idxLink = header.findIndex((h) => h.includes('link'));
  const idxTopics = header.findIndex((h) => h.includes('topic'));

  const rows: CompanyProblemRow[] = [];
  const seenSlugs = new Set<string>();

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 2) continue;

    const rawDiff = (cols[idxDifficulty >= 0 ? idxDifficulty : 0] || 'MEDIUM').toUpperCase();
    const difficulty: 'easy' | 'medium' | 'hard' =
      rawDiff === 'EASY' ? 'easy' : rawDiff === 'HARD' ? 'hard' : 'medium';

    const title = cols[idxTitle >= 0 ? idxTitle : 1] || '';
    if (!title) continue;

    const freqRaw = Number.parseFloat(cols[idxFreq >= 0 ? idxFreq : 2] || '0');
    const frequency = Number.isFinite(freqRaw) ? Math.max(0, Math.min(100, Math.round(freqRaw * 10) / 10)) : 0;

    const acceptanceRate = parseAcceptancePercentage(cols[idxAccept >= 0 ? idxAccept : 3] || '0');
    const rawLink = cols[idxLink >= 0 ? idxLink : 4] || '';
    const slug = extractSlugFromLink(rawLink, title);
    const link = rawLink.startsWith('http')
      ? rawLink
      : `https://leetcode.com/problems/${slug}/`;

    const topicsRaw = cols[idxTopics >= 0 ? idxTopics : 5] || '';
    const topics = topicsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const matched = findMatchingAlgorithmProblem(slug, title);

    rows.push({
      slug,
      title,
      difficulty,
      frequency,
      acceptanceRate,
      link,
      topics,
      matchedProblemId: matched?.id,
    });
  }

  return rows;
}

const clientCsvCache = new Map<string, CompanyProblemRow[]>();

export async function fetchCompanyProblems(
  company: string,
  timeframeFile: CompanyTimeframeOption['file'],
  forceRefresh = false
): Promise<CompanyProblemRow[]> {
  const cacheKey = `${company}::${timeframeFile}`;
  if (!forceRefresh && clientCsvCache.has(cacheKey)) {
    return clientCsvCache.get(cacheKey)!;
  }

  const rawUrl = `${COMPANY_REPO_RAW_BASE}/${encodeURIComponent(company)}/${encodeURIComponent(
    timeframeFile
  )}`;

  let csvText = '';
  let fetched = false;

  try {
    const resp = await fetch(rawUrl, { cache: forceRefresh ? 'no-cache' : 'default' });
    if (resp.status === 404) {
      clientCsvCache.set(cacheKey, []);
      return [];
    }
    if (resp.ok) {
      csvText = await resp.text();
      fetched = true;
    }
  } catch {
    // fall through to backend proxy
  }

  if (!fetched) {
    const proxyUrl = `/api/company-problems?company=${encodeURIComponent(
      company
    )}&timeframe=${encodeURIComponent(timeframeFile)}${forceRefresh ? '&refresh=1' : ''}`;
    const proxyResp = await fetch(proxyUrl);
    if (!proxyResp.ok) {
      throw new Error(`Could not load problems for ${company} (HTTP ${proxyResp.status}).`);
    }
    const data = await proxyResp.json();
    csvText = typeof data?.csv === 'string' ? data.csv : '';
  }

  const parsed = parseCompanyProblemsCsv(csvText);
  clientCsvCache.set(cacheKey, parsed);
  return parsed;
}

function toCamelMethod(title: string): string {
  const cleaned = title
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return 'solve';
  const [first, ...rest] = cleaned;
  let candidate =
    first.toLowerCase() +
    rest.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  if (/^[0-9]/.test(candidate)) {
    candidate = 'solve' + candidate.charAt(0).toUpperCase() + candidate.slice(1);
  }
  return candidate;
}

export function buildAlgorithmProblemFromCompanyRow(
  row: CompanyProblemRow,
  company: string
): AlgorithmProblem {
  if (row.matchedProblemId) {
    const existing = ALGORITHM_PROBLEMS.find((p) => p.id === row.matchedProblemId);
    if (existing) return existing;
  }

  const displayCompany = formatCompanyDisplayName(company);
  const methodName = toCamelMethod(row.title);
  const topicText = row.topics.length > 0 ? row.topics.join(', ') : 'Algorithms';

  return {
    id: row.slug,
    category: row.topics[0] || `${displayCompany} Interview`,
    title: row.title,
    difficulty: row.difficulty,
    topics: row.topics.length > 0 ? row.topics : ['Algorithms'],
    description: `${displayCompany} interview question (${row.frequency.toFixed(
      1
    )}% frequency · ${row.acceptanceRate.toFixed(
      1
    )}% acceptance). Topics: ${topicText}.\n\nImplement your solution below and add custom test cases in the Testcase tab, or review the full problem prompt on LeetCode (${row.link}).`,
    examples: [
      {
        input: 'nums = [1, 2, 3]',
        output: '0',
        explanation: `Customize test inputs for "${row.title}" in the Testcase tab or solve directly in main() / Solution class.`,
      },
    ],
    expectedPrintSubstring: '',
    hasVisualiser: true,
    pythonCode: `class Solution:\n    def ${methodName}(self, nums: list[int]) -> int:\n        # ${row.title} (${displayCompany})\n        return 0\n\nif __name__ == "__main__":\n    print(Solution().${methodName}([1, 2, 3]))`,
    javascriptCode: `function ${methodName}(nums) {\n  // ${row.title} (${displayCompany})\n  return 0;\n}\n\nconsole.log(${methodName}([1, 2, 3]));`,
  };
}
