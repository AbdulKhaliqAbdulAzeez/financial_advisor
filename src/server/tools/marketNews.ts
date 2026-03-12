// ============================================================
//  marketNews.js — MCP Tool: Get Financial Market News
//  Returns top financial headlines and market sentiment
// ============================================================

export const declaration = {
    name: 'get_market_news',
    description: 'Gets the latest financial market news headlines and sentiment. Use when the user asks about market conditions, economic news, or wants context for investment decisions.',
    parameters: {
        type: 'OBJECT',
        properties: {
            topic: {
                type: 'STRING',
                description: 'Topic to search for (e.g., "stocks", "interest rates", "inflation", "housing market")',
            },
        },
        required: ['topic'],
    },
};

/**
 * Handler: Fetches market news. Uses Alpha Vantage if key available,
 * otherwise returns curated simulated headlines.
 */
export async function handler({ topic }: { topic: string }) {
    const apiKey = process.env.ALPHA_VANTAGE_KEY;

    if (apiKey) {
        try {
            const url = `https://www.alphavantage.co/query?function=NEWS_SENTIMENT&tickers=SPY&topics=${encodeURIComponent(topic)}&limit=3&apikey=${apiKey}`;
            const res = await fetch(url);
            const data = await res.json();
            if (data.feed && data.feed.length > 0) {
                return {
                    headlines: data.feed.slice(0, 3).map((item: any) => ({
                        title: item.title,
                        summary: item.summary?.slice(0, 200),
                        sentiment: item.overall_sentiment_label,
                        source: item.source,
                    })),
                    source: 'Alpha Vantage News API',
                };
            }
        } catch (err: any) {
            console.error('[MCP:marketNews] API error:', err.message);
        }
    }

    // Simulated headlines based on current financial landscape
    const simulatedNews = {
        stocks: [
            { title: 'S&P 500 continues upward trend amid strong earnings season', sentiment: 'Bullish', source: 'Market Simulation' },
            { title: 'Tech sector leads gains as AI investment accelerates', sentiment: 'Bullish', source: 'Market Simulation' },
            { title: 'Federal Reserve signals steady rate path for 2026', sentiment: 'Neutral', source: 'Market Simulation' },
        ],
        'interest rates': [
            { title: 'Fed holds rates steady at 4.25-4.5% range', sentiment: 'Neutral', source: 'Market Simulation' },
            { title: 'HYSA yields remain attractive at 4-5% APY', sentiment: 'Bullish', source: 'Market Simulation' },
            { title: 'Mortgage rates tick down to 6.7% for 30-year fixed', sentiment: 'Slightly Bullish', source: 'Market Simulation' },
        ],
        inflation: [
            { title: 'CPI shows inflation cooling to 2.8% year-over-year', sentiment: 'Bullish', source: 'Market Simulation' },
            { title: 'Core inflation remains sticky above Fed 2% target', sentiment: 'Bearish', source: 'Market Simulation' },
            { title: 'Grocery prices stabilize after two years of increases', sentiment: 'Neutral', source: 'Market Simulation' },
        ],
        default: [
            { title: 'Markets show mixed signals as economic data diverges', sentiment: 'Neutral', source: 'Market Simulation' },
            { title: 'Young investors increasingly favor index funds over stock picking', sentiment: 'Neutral', source: 'Market Simulation' },
            { title: 'Emergency fund rates near decade highs with HYSA at 4-5%', sentiment: 'Bullish', source: 'Market Simulation' },
        ],
    };

    const key = Object.keys(simulatedNews).find(k => topic.toLowerCase().includes(k)) || 'default';
    return {
        headlines: simulatedNews[key as keyof typeof simulatedNews],
        source: 'Simulated (no Alpha Vantage key)',
        note: 'Add ALPHA_VANTAGE_KEY to .env for live data',
    };
}
