// ============================================================
//  financialEducation.js — MCP Tool: Financial Literacy Resources
//  Curated articles, videos, and courses matched to user level
// ============================================================

export const declaration = {
    name: 'get_learning_resources',
    description: 'Gets curated financial education resources (articles, videos, courses) matched to the user\'s knowledge level and topic of interest. Use when the user asks to learn about a financial concept, needs an explanation, or wants educational content.',
    parameters: {
        type: 'OBJECT',
        properties: {
            topic: {
                type: 'STRING',
                description: 'Financial topic to learn about (e.g., "index funds", "budgeting", "credit score", "retirement accounts", "taxes")',
            },
            level: {
                type: 'STRING',
                description: 'User\'s financial literacy level: "beginner", "basic", "savvy", or "expert"',
            },
        },
        required: ['topic'],
    },
};

const RESOURCE_DB = {
    'budgeting': {
        beginner: [
            { type: 'article', title: 'The 50/30/20 Budget Rule Explained', source: 'NerdWallet', url: 'https://www.nerdwallet.com/article/finance/nerdwallet-budget-calculator', readTime: '5 min' },
            { type: 'video', title: 'How to Budget for Beginners', source: 'Khan Academy', url: 'https://www.khanacademy.org/college-careers-more/personal-finance', readTime: '10 min' },
        ],
        basic: [
            { type: 'article', title: 'Zero-Based Budgeting: Every Dollar Has a Job', source: 'Investopedia', url: 'https://www.investopedia.com/terms/z/zbb.asp', readTime: '7 min' },
            { type: 'tool', title: 'Mint/YNAB — Automatic Budget Tracking Apps', source: 'Intuit', readTime: 'Ongoing' },
        ],
        savvy: [
            { type: 'article', title: 'Tax-Loss Harvesting and Budget Optimization', source: 'Investopedia', readTime: '10 min' },
        ],
    },
    'investing': {
        beginner: [
            { type: 'video', title: 'Investing for Beginners: Stock Market 101', source: 'Khan Academy', readTime: '15 min' },
            { type: 'article', title: 'What is an Index Fund? Simple Explanation', source: 'Investopedia', url: 'https://www.investopedia.com/terms/i/indexfund.asp', readTime: '5 min' },
            { type: 'book', title: 'The Simple Path to Wealth by JL Collins', source: 'Book', readTime: '4 hours' },
        ],
        basic: [
            { type: 'article', title: 'How to Start a Brokerage Account', source: 'NerdWallet', readTime: '7 min' },
            { type: 'article', title: 'Dollar-Cost Averaging Explained', source: 'Investopedia', readTime: '6 min' },
            { type: 'video', title: 'Asset Allocation: How to Build a Portfolio', source: 'Fidelity', readTime: '12 min' },
        ],
        savvy: [
            { type: 'article', title: 'Tax-Advantaged Accounts: Roth vs Traditional', source: 'Investopedia', readTime: '10 min' },
            { type: 'article', title: 'Understanding Expense Ratios and Fund Selection', source: 'Morningstar', readTime: '8 min' },
        ],
    },
    'index funds': {
        beginner: [
            { type: 'video', title: 'Index Funds for Beginners: Why 90% of Investors Should Just Buy These', source: 'YouTube/Two Cents', readTime: '8 min' },
            { type: 'article', title: 'What Is the S&P 500 and Why Should You Care?', source: 'NerdWallet', readTime: '5 min' },
        ],
        basic: [
            { type: 'article', title: 'How to Choose Between VTI, VOO, and VXUS', source: 'Bogleheads', readTime: '10 min' },
            { type: 'article', title: 'Three-Fund Portfolio Explained', source: 'Bogleheads Wiki', readTime: '12 min' },
        ],
    },
    'retirement': {
        beginner: [
            { type: 'article', title: 'What Is a 401(k)? Simple Guide', source: 'Investopedia', readTime: '5 min' },
            { type: 'article', title: 'Roth IRA vs Traditional IRA: Which Is Better for Young People?', source: 'NerdWallet', readTime: '7 min' },
        ],
        basic: [
            { type: 'article', title: 'How Much Should I Save for Retirement by Age?', source: 'Fidelity', readTime: '6 min' },
            { type: 'video', title: 'How to Max Out Your 401(k) and Still Pay Rent', source: 'YouTube/Graham Stephan', readTime: '12 min' },
        ],
        savvy: [
            { type: 'article', title: 'Mega Backdoor Roth: Advanced Retirement Strategy', source: 'Investopedia', readTime: '10 min' },
            { type: 'article', title: 'FIRE Movement: Financial Independence, Retire Early', source: 'Mr. Money Mustache', readTime: '15 min' },
        ],
    },
    'credit score': {
        beginner: [
            { type: 'article', title: 'What Is a Credit Score? 5 Factors That Affect It', source: 'NerdWallet', readTime: '5 min' },
            { type: 'video', title: 'How to Build Credit from Scratch', source: 'Khan Academy', readTime: '8 min' },
        ],
        basic: [
            { type: 'article', title: 'How to Improve Your Credit Score Fast', source: 'Experian', readTime: '7 min' },
            { type: 'tool', title: 'Credit Karma — Free Credit Score Monitoring', source: 'Intuit', readTime: 'Ongoing' },
        ],
    },
    'taxes': {
        beginner: [
            { type: 'article', title: 'How Tax Brackets Actually Work (You\'re Not Losing Money)', source: 'NerdWallet', readTime: '5 min' },
            { type: 'video', title: 'Tax Basics for Young Adults', source: 'Khan Academy', readTime: '10 min' },
        ],
        basic: [
            { type: 'article', title: 'Tax Deductions vs Credits: What\'s the Difference?', source: 'Investopedia', readTime: '6 min' },
            { type: 'article', title: 'Should You Itemize or Take the Standard Deduction?', source: 'TurboTax', readTime: '5 min' },
        ],
    },
    'debt': {
        beginner: [
            { type: 'article', title: 'Avalanche vs Snowball: Best Debt Payoff Strategy', source: 'NerdWallet', readTime: '6 min' },
            { type: 'article', title: 'How Student Loan Interest Works', source: 'Federal Student Aid', readTime: '5 min' },
        ],
        basic: [
            { type: 'article', title: 'Balance Transfer Cards: Pay Off Credit Card Debt Faster', source: 'NerdWallet', readTime: '7 min' },
            { type: 'article', title: 'Income-Driven Repayment Plans Explained', source: 'Federal Student Aid', readTime: '8 min' },
        ],
    },
    'emergency fund': {
        beginner: [
            { type: 'article', title: 'Why You Need an Emergency Fund and How to Start One', source: 'NerdWallet', readTime: '5 min' },
            { type: 'article', title: 'Best High-Yield Savings Accounts', source: 'Bankrate', readTime: '5 min' },
        ],
    },
};

export async function handler({ topic, level = 'beginner' }: { topic: string; level?: string }) {
    const topicKey = topic.toLowerCase().trim();
    const matchedTopic = Object.keys(RESOURCE_DB).find(k => topicKey.includes(k) || k.includes(topicKey));
    const topicResources = (RESOURCE_DB as Record<string, Record<string, any[]>>)[matchedTopic || 'investing'];
    const levelKey = level.toLowerCase();
    const effectiveLevel = levelKey === 'expert' ? 'savvy' : levelKey;

    // Get resources for user's level and one level up
    const resources = [
        ...(topicResources[effectiveLevel] || topicResources['beginner'] || []),
        ...(effectiveLevel !== 'savvy' && topicResources['savvy'] ? [topicResources['savvy'][0]] : []),
    ].filter(Boolean);

    return {
        topic: matchedTopic || topic,
        level,
        resources: resources.slice(0, 4),
        quickTip: getQuickTip(matchedTopic || topicKey),
        source: 'Curated from Investopedia, NerdWallet, Khan Academy, and Bogleheads',
    };
}

function getQuickTip(topic: string) {
    const tips = {
        'budgeting': '💡 Start with the 50/30/20 rule: 50% needs, 30% wants, 20% savings/debt',
        'investing': '💡 The best time to start investing was yesterday. The second best time is today. Start with a low-cost index fund like VTI or VOO',
        'index funds': '💡 A single total market index fund (like VTI) gives you exposure to 4,000+ companies for just 0.03% in fees',
        'retirement': '💡 If your employer matches 401(k) contributions, ALWAYS contribute enough to get the full match — it\'s free money',
        'credit score': '💡 Pay your credit card in full every month and keep utilization below 30%. That alone builds great credit',
        'taxes': '💡 You only pay the higher tax rate on income ABOVE each bracket, not all your income. Tax brackets are your friend',
        'debt': '💡 The avalanche method (pay highest-rate debt first) saves the most money. The snowball method (smallest balance first) is more motivating',
        'emergency fund': '💡 Keep 3-6 months of expenses in a HYSA earning 4-5% APY. Build this before investing',
    };
    return tips[topic as keyof typeof tips] || '💡 The most important financial habit is consistency. Automate your savings and investments';
}
