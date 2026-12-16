// ======================================================
// TRADE PRO v1.6.0
// TECHNICAL INTELLIGENCE ENGINE
// FYERS HISTORICAL CHART + MARKET INTELLIGENCE
// ======================================================

const TRADE_PRO_API = "https://trade-pro-api-eqyx.onrender.com";

const CHART_LIBRARY_URL =
    "https://unpkg.com/lightweight-charts/dist/lightweight-charts.standalone.production.js";

let chartLibraryPromise = null;
let activeChart = null;
let chartResizeObserver = null;
let chartRequestId = 0;

let candleSeries = null;
let ema9Series = null;
let ema20Series = null;
let ema50Series = null;
let ema200Series = null;
let supertrendSeries = null;
let bbUpperSeries = null;
let bbMiddleSeries = null;
let bbLowerSeries = null;

let selectedSymbol = "NSE:NIFTY50-INDEX";
let selectedTimeframe = "15m";

const TIMEFRAMES = [
    "1m", "3m", "5m", "10m", "15m",
    "30m", "1h", "4h", "1D", "1W"
];

const INSTRUMENTS = {
    "NIFTY 50": "NSE:NIFTY50-INDEX",
    "SENSEX": "BSE:SENSEX-INDEX"
};

const INDICATOR_CONFIG = {
    ema: [9, 20, 50, 200],
    rsi: 14,
    macd: [12, 26, 9],
    adx: 14,
    supertrend: {
        period: 10,
        multiplier: 3
    },
    bollinger: {
        period: 20,
        multiplier: 2
    },
    atr: 14
};

// ======================================================
// DASHBOARD PAGES
// ======================================================

const pages = {

overview: {
title: "Market Overview",

render: () => `
<div class="grid four">
${metric("Market breadth", "—", "Awaiting live feed")}
${metric("India VIX", "—", "Not connected")}
${metric("Active setups", "0", "No live scan running")}
${metric("Risk used today", "₹0", "Demo workspace")}
</div>

<div class="section-head">
<h2>Index Watchlist</h2>
<span class="pill amber">FYERS connection required</span>
</div>

<div class="grid two">

<div class="card">
<h3>Tracked indices</h3>

${[
"NIFTY 50",
"BANK NIFTY",
"FINNIFTY",
"MIDCPNIFTY",
"NIFTYNXT50",
"SENSEX",
"BANKEX"
].map(x => `
<div class="index-row">
<div class="index-name">
${x}
<div class="index-change">Exchange instrument · awaiting feed</div>
</div>

<div class="index-val">
—
<div class="index-change">No quote</div>
</div>
</div>
`).join("")}

</div>

<div class="card">
<h3>Market Chart</h3>
${chartWorkspace()}
</div>

</div>

<div class="section-head">
<h2>Today's desk status</h2>
<span class="pill blue">Rules configured</span>
</div>

<div class="grid three">
${smallCard("Trade limit", "2 trades / day", "User-configurable")}
${smallCard("Max risk / trade", "₹1,000", "Configured default")}
${smallCard("Daily loss cap", "₹2,000", "Stop trading at limit")}
</div>
`
},

intelligence: {
title: "Market Intelligence",

render: () => `
<div class="grid three">
${smallCard("Directional lean", "NEUTRAL", "No complete live evidence")}
${smallCard("Trend strength", "—", "ADX calculation available in Technical")}
${smallCard("Signal alignment", "—", "Combined scorecard pending")}
</div>

<div class="section-head">
<h2>Multi-factor bias scorecard</h2>
<span class="pill amber">Requires additional live data</span>
</div>

<div class="card">

${[
"PCR level and trend",
"OI walls vs spot",
"Change in OI",
"Futures price + OI",
"India VIX",
"Futures price vs VWAP",
"Relative volume",
"Max pain vs spot"
].map(x => `
<div class="score-row">
<span>${x}</span>
<span class="pill">Pending</span>
</div>
`).join("")}

<p class="sub">
Directional conclusions require verified market data.
Technical indicators alone will not generate a trade signal.
</p>

</div>
`
},

technical: {
title: "Technical Analysis",

render: () => `
<div class="card">
<h3>Technical Intelligence Workspace</h3>

${chartWorkspace()}

<div class="section-head">
<h2>Technical Indicator Summary</h2>
<span class="pill blue">Calculated from FYERS candles</span>
</div>

<div id="technical-summary">
<div class="empty">Waiting for historical candle calculations...</div>
</div>

<div class="notice" style="margin-top:15px">
ADX measures trend strength, not direction.
VWAP requires liquid futures data and is not calculated
from spot-index candles.
</div>

</div>
`
},

options: {
title: "Options Intelligence",

render: () => `
<div class="grid four">
${metric("OI PCR", "—", "Expiry-specific")}
${metric("Volume PCR", "—", "Intraday")}
${metric("Max Pain", "—", "Selected expiry")}
${metric("ATM IV", "—", "Selected strike")}
</div>

<div class="section-head">
<h2>Option-chain workspace</h2>
<span class="pill amber">No option-chain data</span>
</div>

<div class="card">

<div class="form-grid">
${field("Index", "NIFTY 50", "select")}
${field("Expiry", "Select expiry", "select")}
${field("Snapshot time", "—", "text")}
</div>

<div class="empty">
Strike-wise CE / PE OI, change in OI, volume,
IV and bid-ask will appear after data integration.
</div>

</div>
`
},

price: {
title: "Price Action",
render: () => indicatorPage([
"Previous day high / low / close",
"CPR (TC / Pivot / BC)",
"Classic pivots",
"Opening range high / low",
"Support and resistance",
"Breakout / retest validation"
], "Key levels must be sourced from verified candles")
},

volume: {
title: "Volume Analysis",
render: () => indicatorPage([
"Relative volume vs same time of day",
"Volume breakout / breakdown",
"Futures volume + OI buildup",
"Strike-wise option volume",
"Volume PCR"
], "Volume confirmation")
},

volatility: {
title: "Volatility",
render: () => indicatorPage([
"India VIX",
"ATR",
"Bollinger Bands",
"ATM implied volatility",
"IV percentile / rank",
"Expected move"
], "Volatility and premium-risk context")
},

analyst: {
title: "AI Analyst",

render: () => `
<div class="card">

<h3>Evidence-first market brief</h3>

<p class="sub">
The analyst will explain the market in plain language
while retaining source timestamps, timeframe,
evidence and invalidation.
</p>

${conditions([
"Separate observed data from interpretation.",
"Never invent prices, OI, PCR or news.",
"Return bullish / bearish / neutral scenarios.",
"Show data freshness and source beside every live metric."
])}

<div class="empty">
AI analysis is disabled until market-data sources
and model configuration are connected.
</div>

</div>
`
},

scanner: {
title: "CE / PE Scanner",

render: () => `
<div class="grid two">

<div class="card">
<h3>Call-side (CE) conditions</h3>

${conditions([
"15m structure bullish / higher high or breakout",
"5m candle close confirms trigger",
"Futures above rising VWAP",
"Volume confirms move",
"Option strike liquid; spread acceptable",
"Stop, target and risk fit configured limits"
])}
</div>

<div class="card">
<h3>Put-side (PE) conditions</h3>

${conditions([
"15m structure bearish / lower low or breakdown",
"5m candle close confirms trigger",
"Futures below falling VWAP",
"Volume confirms move",
"Option strike liquid; spread acceptable",
"Stop, target and risk fit configured limits"
])}
</div>

</div>

<div class="notice" style="margin-top:15px">
Scanner output will be conditional watchlist candidates only.
It will not auto-place orders.
</div>
`
},

planner: {
title: "Trade Planner",

render: () => `
<div class="card">

<h3>Pre-trade setup calculator</h3>

<div class="form-grid">

${field("Instrument", "NIFTY 50", "select")}
${field("Option side", "CE / PE", "select")}
${field("Strike", "Enter strike", "number")}
${field("Entry premium (₹)", "0", "number", "entry")}
${field("Stop premium (₹)", "0", "number", "stop")}
${field("Target premium (₹)", "0", "number", "target")}
${field("Lot size", "Enter current lot size", "number", "lot")}
${field("Max risk (₹)", "1000", "number", "risk")}
${field("Lots", "Calculated", "text", "lots")}

</div>

<div style="display:flex;gap:10px;align-items:center;margin-top:14px">

<button class="btn" id="calc-trade">
Calculate risk
</button>

<span class="sub" id="calc-result">
Enter values. Verify current lot size before sizing.
</span>

</div>

</div>
`
},

risk: {
title: "Risk Manager",

render: () => `
<div class="grid three">
${smallCard("Trading capital", "₹1,00,000+", "Editable profile value")}
${smallCard("Risk per trade", "₹1,000", "Default configuration")}
${smallCard("Maximum daily loss", "₹2,000", "Hard stop")}
</div>

<div class="section-head">
<h2>Trading guardrails</h2>
<span class="pill green">Discipline rules</span>
</div>

<div class="card">

${conditions([
"Maximum 2 trades per day",
"Stop after 2 consecutive losses",
"No averaging down",
"No entry before 5-minute confirmation",
"No chasing after planned entry is missed",
"Stop for the day when daily loss cap is reached",
"Do not convert intraday loss into overnight carry",
"Manual order execution; verify every order"
])}

</div>
`
},

backtest: {
title: "Backtesting",

render: () => `
<div class="card">

<h3>Strategy test configuration</h3>

<div class="form-grid">

${field("Underlying", "NIFTY 50", "select")}
${field("Strategy timeframe", "15m trend + 5m trigger", "select")}
${field("Date range", "Select historical range", "text")}
${field("Entry model", "Breakout / retest", "select")}
${field("Exit model", "SL / target / time stop", "select")}
${field("Costs & slippage", "Include brokerage and slippage", "select")}

</div>

<div class="empty">
Backtest engine planned for V2.0.
No historical performance claims are available.
</div>

</div>
`
},

journal: {
title: "Trade Journal",

render: () => `
<div class="grid four">
${metric("Trades", "0", "No records")}
${metric("Win rate", "—", "Not calculated")}
${metric("Net P&L", "₹0", "Before / after charges")}
${metric("Max drawdown", "—", "Not calculated")}
</div>

<div class="section-head">
<h2>Trade log</h2>
<span class="pill">Local prototype</span>
</div>

<div class="card">

<div class="table-wrap">

<table>
<thead>
<tr>
<th>Date</th>
<th>Instrument</th>
<th>Strike / expiry</th>
<th>Side</th>
<th>Entry</th>
<th>Stop</th>
<th>Exit</th>
<th>Lots</th>
<th>Net P&L</th>
<th>Plan followed</th>
</tr>
</thead>

<tbody id="journal-rows">
<tr>
<td colspan="10" class="empty">No trades logged yet.</td>
</tr>
</tbody>

</table>
</div>
</div>
`
},

news: {
title: "Market News",

render: () => `
<div class="card">

<h3>Market events and global cues</h3>

<div class="empty">
News feed is not connected.
Event calendar, RBI / macro events, earnings
and global cues will be integrated later.
</div>

</div>
`
},

reports: {
title: "Reports",

render: () => `
<div class="grid two">

<div class="card">
<h3>Pre-market intelligence report</h3>
<p class="sub">
Previous session · global cues · event risk · levels · scenarios · risk checklist.
</p>
<span class="pill amber">Template ready · data pending</span>
</div>

<div class="card">
<h3>End-of-day review</h3>
<p class="sub">
Market recap · setups · trade journal · rule adherence · lessons.
</p>
<span class="pill amber">Template ready · data pending</span>
</div>

</div>
`
}

};

// ======================================================
// COMMON UI HELPERS
// ======================================================

function metric(a, b, c) {
    return `
    <div class="card">
        <div class="metric-label">${a}</div>
        <div class="metric">${b}</div>
        <div class="metric-foot">${c}</div>
    </div>`;
}

function smallCard(a, b, c) {
    return `
    <div class="card">
        <div class="metric-label">${a}</div>
        <div class="metric" style="font-size:19px">${b}</div>
        <div class="metric-foot">${c}</div>
    </div>`;
}

function field(label, placeholder, type = "text", id = "") {
    return `
    <div class="field">
        <label>${label}</label>
        ${
            type === "select"
            ? `<select><option>${placeholder}</option></select>`
            : `<input ${id ? `id="${id}"` : ""}
                type="${type}"
                placeholder="${placeholder}"
                value="${id === "risk" ? "1000" : ""}">`
        }
    </div>`;
}

function conditions(arr) {
    return `
    <div class="rule-list">
        ${arr.map(x => `
        <div class="rule">
            <span class="check">✓</span>
            <span>${x}</span>
        </div>
        `).join("")}
    </div>`;
}

function indicatorPage(items, subtitle) {
    return `
    <div class="card">
        <div class="sub">${subtitle}</div>

        <div class="grid two" style="margin-top:12px">
            ${items.map(x => `
            <div class="score-row">
                <span>${x}</span>
                <span class="pill">Waiting for feed</span>
            </div>
            `).join("")}
        </div>

        <div class="chart-placeholder" style="margin-top:15px">
            <b>INDICATOR CHARTS</b>
            Connect verified candle data to render calculations
        </div>
    </div>`;
}

// ======================================================
// CHART WORKSPACE
// ======================================================

function chartWorkspace() {

    return `
    <div class="trade-chart-workspace" id="trade-chart-workspace">

        <div class="form-grid">

            <div class="field">
                <label>Instrument</label>
                <select id="chart-symbol">
                    <option value="NSE:NIFTY50-INDEX">NIFTY 50</option>
                    <option value="BSE:SENSEX-INDEX">SENSEX</option>
                </select>
            </div>

            <div class="field">
                <label>Timeframe</label>
                <select id="chart-timeframe">
                    ${TIMEFRAMES.map(tf => `
                    <option value="${tf}" ${tf === "15m" ? "selected" : ""}>
                        ${tf}
                    </option>
                    `).join("")}
                </select>
            </div>

        </div>

        <div style="display:flex;gap:12px;flex-wrap:wrap;margin:12px 0">

            <label><input type="checkbox" id="show-ema9" checked> EMA 9</label>
            <label><input type="checkbox" id="show-ema20" checked> EMA 20</label>
            <label><input type="checkbox" id="show-ema50" checked> EMA 50</label>
            <label><input type="checkbox" id="show-ema200" checked> EMA 200</label>
            <label><input type="checkbox" id="show-supertrend" checked> Supertrend</label>
            <label><input type="checkbox" id="show-bollinger"> Bollinger Bands</label>

        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0">

            <div id="chart-status" class="sub">
                Waiting for chart data...
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap">

                <button class="btn" id="expand-chart">
                    ⛶ Expand Chart
                </button>

                <button class="btn" id="fullscreen-chart">
                    ⛶ Full Screen
                </button>

            </div>

        </div>

        <div id="trade-pro-chart"
            style="width:100%;height:360px;min-height:300px">
        </div>

        <div class="grid four" style="margin-top:12px">

            ${indicatorMetric("RSI 14", "chart-rsi", "chart-rsi-status")}
            ${indicatorMetric("MACD", "chart-macd", "chart-macd-status")}
            ${indicatorMetric("ADX 14", "chart-adx", "chart-adx-status")}
            ${indicatorMetric("ATR 14", "chart-atr", "chart-atr-status")}

        </div>

        <div class="grid four" style="margin-top:10px">

            ${indicatorMetric("EMA 200", "chart-ema200", "chart-ema200-status")}
            ${indicatorMetric("Supertrend", "chart-supertrend", "chart-supertrend-status")}
            ${indicatorMetric("Bollinger Bands", "chart-bb", "chart-bb-status")}
            ${indicatorMetric("DI Direction", "chart-di", "chart-di-status")}

        </div>

        <div class="card" style="margin-top:12px">
            <h3>Technical interpretation</h3>

            <div id="chart-interpretation" class="sub">
                Waiting for indicator calculations...
            </div>
        </div>

        <div class="sub" style="margin-top:10px">
            Historical data supplied by FYERS.
            Charting powered by
            <a href="https://www.tradingview.com/" target="_blank" rel="noopener">
                TradingView
            </a>
            Lightweight Charts.
            Historical candles are not a live tick feed.
        </div>

        <button class="btn" id="reload-chart" style="margin-top:12px">
            Refresh chart
        </button>

    </div>
    `;
}
