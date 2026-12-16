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
    <div class="trade-chart-workspace">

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

       <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:12px 0">
    <div id="chart-status" class="sub">
        Waiting for chart data...
    </div>

    <div style="display:flex;gap:8px">
        <button class="btn" id="expand-chart">
            ⛶ Expand Chart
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

function indicatorMetric(title, id, statusId) {
    return `
    <div class="card">
        <div class="metric-label">${title}</div>
        <div class="metric" id="${id}">—</div>
        <div class="metric-foot" id="${statusId}">Waiting for candles</div>
    </div>`;
}

// ======================================================
// LOAD CHART LIBRARY
// ======================================================

function loadChartLibrary() {

    if (window.LightweightCharts) {
        return Promise.resolve();
    }

    if (chartLibraryPromise) {
        return chartLibraryPromise;
    }

    chartLibraryPromise = new Promise((resolve, reject) => {

        const script = document.createElement("script");

        script.src = CHART_LIBRARY_URL;
        script.onload = resolve;

        script.onerror = () => {
            chartLibraryPromise = null;
            reject(new Error("Unable to load chart library"));
        };

        document.head.appendChild(script);

    });

    return chartLibraryPromise;
}

// ======================================================
// CANDLE TIME CONVERSION
// ======================================================

function normalizeCandleTime(value) {

    if (typeof value === "number") {
        return Math.floor(
            value > 1000000000000 ? value / 1000 : value
        );
    }

    if (typeof value === "string") {

        const numeric = Number(value);

        if (Number.isFinite(numeric) && numeric > 0) {
            return Math.floor(
                numeric > 1000000000000 ? numeric / 1000 : numeric
            );
        }

        const parsed = Date.parse(value);

        if (!Number.isNaN(parsed)) {
            return Math.floor(parsed / 1000);
        }
    }

    return null;
}

// ======================================================
// EMA CALCULATION
// SMA INITIALIZATION
// ======================================================

function calculateEMA(data, period) {

    if (!data || data.length < period) {
        return [];
    }

    const multiplier = 2 / (period + 1);

    let sum = 0;

    for (let i = 0; i < period; i++) {
        sum += data[i].close;
    }

    let ema = sum / period;

    const output = [];

    output.push({
        time: data[period - 1].time,
        value: ema
    });

    for (let i = period; i < data.length; i++) {

        ema =
            (data[i].close - ema) * multiplier + ema;

        output.push({
            time: data[i].time,
            value: ema
        });
    }

    return output;
}

// ======================================================
// RSI CALCULATION
// WILDER SMOOTHING
// ======================================================

function calculateRSISeries(data, period = 14) {

    if (data.length <= period) {
        return [];
    }

    let gains = 0;
    let losses = 0;

    for (let i = 1; i <= period; i++) {

        const change =
            data[i].close - data[i - 1].close;

        gains += Math.max(change, 0);
        losses += Math.max(-change, 0);
    }

    let averageGain = gains / period;
    let averageLoss = losses / period;

    const output = [];

    function getRSI() {

        if (averageLoss === 0) {
            return averageGain === 0 ? 50 : 100;
        }

        const rs = averageGain / averageLoss;

        return 100 - (100 / (1 + rs));
    }

    output.push({
        time: data[period].time,
        value: getRSI()
    });

    for (let i = period + 1; i < data.length; i++) {

        const change =
            data[i].close - data[i - 1].close;

        const gain = Math.max(change, 0);
        const loss = Math.max(-change, 0);

        averageGain =
            (averageGain * (period - 1) + gain) / period;

        averageLoss =
            (averageLoss * (period - 1) + loss) / period;

        output.push({
            time: data[i].time,
            value: getRSI()
        });
    }

    return output;
}

function calculateRSI(data, period = 14) {

    const values = calculateRSISeries(data, period);

    return values.length
        ? values[values.length - 1].value
        : null;
}

// ======================================================
// MACD CALCULATION
// ======================================================

function calculateMACD(data) {

    const fastPeriod = 12;
    const slowPeriod = 26;
    const signalPeriod = 9;

    if (data.length < slowPeriod + signalPeriod) {
        return null;
    }

    const fastEMA = calculateEMA(data, fastPeriod);
    const slowEMA = calculateEMA(data, slowPeriod);

    const fastMap = new Map(
        fastEMA.map(x => [x.time, x.value])
    );

    const macdValues = [];

    slowEMA.forEach(item => {

        if (!fastMap.has(item.time)) return;

        macdValues.push({
            time: item.time,
            value: fastMap.get(item.time) - item.value
        });

    });

    if (macdValues.length < signalPeriod) {
        return null;
    }

    const signalInput = macdValues.map(x => ({
        time: x.time,
        close: x.value
    }));

    const signal = calculateEMA(signalInput, signalPeriod);

    if (!signal.length) return null;

    const signalMap = new Map(
        signal.map(x => [x.time, x.value])
    );

    const latest = macdValues[macdValues.length - 1];

    const latestSignal = signalMap.get(latest.time);

    if (latestSignal === undefined) return null;

    return {
        macd: latest.value,
        signal: latestSignal,
        histogram: latest.value - latestSignal
    };
}

// ======================================================
// TRUE RANGE AND ATR
// ======================================================

function calculateTrueRange(data) {

    const output = [];

    for (let i = 1; i < data.length; i++) {

        const current = data[i];
        const previous = data[i - 1];

        const tr = Math.max(
            current.high - current.low,
            Math.abs(current.high - previous.close),
            Math.abs(current.low - previous.close)
        );

        output.push({
            time: current.time,
            value: tr
        });
    }

    return output;
}

function calculateATRSeries(data, period = 14) {

    const tr = calculateTrueRange(data);

    if (tr.length < period) {
        return [];
    }

    let total = 0;

    for (let i = 0; i < period; i++) {
        total += tr[i].value;
    }

    let atr = total / period;

    const output = [{
        time: tr[period - 1].time,
        value: atr
    }];

    for (let i = period; i < tr.length; i++) {

        atr =
            ((atr * (period - 1)) + tr[i].value) / period;

        output.push({
            time: tr[i].time,
            value: atr
        });
    }

    return output;
}

function calculateATR(data, period = 14) {

    const values = calculateATRSeries(data, period);

    return values.length
        ? values[values.length - 1].value
        : null;
}

// ======================================================
// ADX + DI CALCULATION
// WILDER SMOOTHING
// ======================================================

function calculateADX(data, period = 14) {

    if (data.length < (period * 2 + 1)) {
        return null;
    }

    const tr = [];
    const plusDM = [];
    const minusDM = [];

    for (let i = 1; i < data.length; i++) {

        const current = data[i];
        const previous = data[i - 1];

        const upMove =
            current.high - previous.high;

        const downMove =
            previous.low - current.low;

        plusDM.push(
            upMove > downMove && upMove > 0
                ? upMove
                : 0
        );

        minusDM.push(
            downMove > upMove && downMove > 0
                ? downMove
                : 0
        );

        tr.push(Math.max(
            current.high - current.low,
            Math.abs(current.high - previous.close),
            Math.abs(current.low - previous.close)
        ));
    }

    let smoothTR = 0;
    let smoothPlus = 0;
    let smoothMinus = 0;

    for (let i = 0; i < period; i++) {
        smoothTR += tr[i];
        smoothPlus += plusDM[i];
        smoothMinus += minusDM[i];
    }

    const dxValues = [];

    function calculateDI() {

        if (smoothTR === 0) {
            return {
                plusDI: 0,
                minusDI: 0
            };
        }

        return {
            plusDI: 100 * smoothPlus / smoothTR,
            minusDI: 100 * smoothMinus / smoothTR
        };
    }

    let di = calculateDI();

    dxValues.push({
        time: data[period].time,
        plusDI: di.plusDI,
        minusDI: di.minusDI,
        dx: di.plusDI + di.minusDI === 0
            ? 0
            : 100 * Math.abs(di.plusDI - di.minusDI) /
              (di.plusDI + di.minusDI)
    });

    for (let i = period; i < tr.length; i++) {

        smoothTR =
            smoothTR - smoothTR / period + tr[i];

        smoothPlus =
            smoothPlus - smoothPlus / period + plusDM[i];

        smoothMinus =
            smoothMinus - smoothMinus / period + minusDM[i];

        di = calculateDI();

        const denominator =
            di.plusDI + di.minusDI;

        const dx = denominator === 0
            ? 0
            : 100 * Math.abs(di.plusDI - di.minusDI) /
              denominator;

        dxValues.push({
            time: data[i + 1].time,
            plusDI: di.plusDI,
            minusDI: di.minusDI,
            dx
        });
    }

    if (dxValues.length < period) {
        return null;
    }

    let adx = 0;

    for (let i = 0; i < period; i++) {
        adx += dxValues[i].dx;
    }

    adx /= period;

    const output = [];

    output.push({
        time: dxValues[period - 1].time,
        adx,
        plusDI: dxValues[period - 1].plusDI,
        minusDI: dxValues[period - 1].minusDI
    });

    for (let i = period; i < dxValues.length; i++) {

        adx =
            ((adx * (period - 1)) + dxValues[i].dx) / period;

        output.push({
            time: dxValues[i].time,
            adx,
            plusDI: dxValues[i].plusDI,
            minusDI: dxValues[i].minusDI
        });
    }

    return output.length
        ? output[output.length - 1]
        : null;
}

// ======================================================
// BOLLINGER BANDS
// ======================================================

function calculateBollinger(data, period = 20, multiplier = 2) {

    if (data.length < period) {
        return [];
    }

    const output = [];

    for (let i = period - 1; i < data.length; i++) {

        const window = data.slice(i - period + 1, i + 1);

        const mean =
            window.reduce((sum, x) => sum + x.close, 0) / period;

        const variance =
            window.reduce(
                (sum, x) => sum + Math.pow(x.close - mean, 2),
                0
            ) / period;

        const standardDeviation = Math.sqrt(variance);

        output.push({
            time: data[i].time,
            middle: mean,
            upper: mean + multiplier * standardDeviation,
            lower: mean - multiplier * standardDeviation
        });
    }

    return output;
}

// ======================================================
// SUPERTREND
// ATR PERIOD 10 / MULTIPLIER 3
// ======================================================

function calculateSupertrend(data, period = 10, multiplier = 3) {

    const atrValues = calculateATRSeries(data, period);

    if (!atrValues.length) {
        return [];
    }

    const atrMap = new Map(
        atrValues.map(x => [x.time, x.value])
    );

    let finalUpper = null;
    let finalLower = null;
    let previousTrend = 1;

    const output = [];

    for (const candle of data) {

        const atr = atrMap.get(candle.time);

        if (atr === undefined) continue;

        const midpoint = (candle.high + candle.low) / 2;

        const basicUpper = midpoint + multiplier * atr;
        const basicLower = midpoint - multiplier * atr;

        const currentIndex = output.length;

        let upper = basicUpper;
        let lower = basicLower;
        let trend = previousTrend;

        if (finalUpper !== null && finalLower !== null) {

            const previousClose =
                data.find(x => x.time === output[currentIndex - 1]?.time)?.close;

            if (previousClose !== undefined) {

                upper =
                    basicUpper < finalUpper || previousClose > finalUpper
                    ? basicUpper
                    : finalUpper;

                lower =
                    basicLower > finalLower || previousClose < finalLower
                    ? basicLower
                    : finalLower;

                if (previousTrend === -1 && candle.close > upper) {
                    trend = 1;
                } else if (
                    previousTrend === 1 &&
                    candle.close < lower
                ) {
                    trend = -1;
                }
            }
        }

        const value = trend === 1 ? lower : upper;

        output.push({
            time: candle.time,
            value,
            trend
        });

        finalUpper = upper;
        finalLower = lower;
        previousTrend = trend;
    }

    return output;
}

// ======================================================
// INDICATOR CALCULATION BUNDLE
// ======================================================

function calculateAllIndicators(candles) {

    return {
        ema9: calculateEMA(candles, 9),
        ema20: calculateEMA(candles, 20),
        ema50: calculateEMA(candles, 50),
        ema200: calculateEMA(candles, 200),

        rsi: calculateRSI(candles, 14),
        rsiSeries: calculateRSISeries(candles, 14),

        macd: calculateMACD(candles),

        adx: calculateADX(candles, 14),

        atr: calculateATR(candles, 14),

        supertrend: calculateSupertrend(
            candles,
            INDICATOR_CONFIG.supertrend.period,
            INDICATOR_CONFIG.supertrend.multiplier
        ),

        bollinger: calculateBollinger(
            candles,
            INDICATOR_CONFIG.bollinger.period,
            INDICATOR_CONFIG.bollinger.multiplier
        )
    };
}

// ======================================================
// LOAD HISTORICAL CANDLES
// ======================================================

async function loadHistoricalChart() {

    const container =
        document.getElementById("trade-pro-chart");

    if (!container) return;

    const status =
        document.getElementById("chart-status");

    const requestId = ++chartRequestId;

    selectedSymbol =
        document.getElementById("chart-symbol").value;

    selectedTimeframe =
        document.getElementById("chart-timeframe").value;

    status.textContent =
        `Loading ${selectedTimeframe} historical candles...`;

    try {

        await loadChartLibrary();

        if (requestId !== chartRequestId) return;

        const days =
            ["1D", "1W"].includes(selectedTimeframe) ? 180 : 30;

        const url =
            `${TRADE_PRO_API}/market/history` +
            `?symbol=${encodeURIComponent(selectedSymbol)}` +
            `&timeframe=${encodeURIComponent(selectedTimeframe)}` +
            `&days=${days}`;

        const response = await fetch(url);

        const result = await response.json();

        if (!response.ok) {

            const detail =
                typeof result.detail === "string"
                ? result.detail
                : JSON.stringify(result.detail || result);

            throw new Error(
                `HTTP ${response.status}: ${detail}`
            );
        }

        if (requestId !== chartRequestId) return;

        const rawCandles = result.candles || [];

        const candleMap = new Map();

        rawCandles.forEach(c => {

            const time = normalizeCandleTime(c.time);

            const candle = {
                time,
                open: Number(c.open),
                high: Number(c.high),
                low: Number(c.low),
                close: Number(c.close),
                volume: Number(c.volume || 0)
            };

            if (
                time &&
                Number.isFinite(candle.open) &&
                Number.isFinite(candle.high) &&
                Number.isFinite(candle.low) &&
                Number.isFinite(candle.close) &&
                candle.high >= candle.low
            ) {
                candleMap.set(time, candle);
            }

        });

        const candles = Array.from(candleMap.values())
            .sort((a, b) => a.time - b.time);

        if (!candles.length) {
            throw new Error("No valid historical candles returned");
        }

        const indicators =
            calculateAllIndicators(candles);

        if (requestId !== chartRequestId) return;

        createOrUpdateChart(container, candles, indicators);

        const timestamp =
            result.timestamp_utc
            ? new Date(result.timestamp_utc).toLocaleString("en-IN")
            : "Timestamp unavailable";

        status.textContent =
            `FYERS HISTORICAL DATA · ${candles.length} candles · ${selectedSymbol} · ${selectedTimeframe} · Retrieved ${timestamp}`;

        updateIndicatorValues(candles, indicators);

    } catch (error) {

        console.error("Chart error:", error);

        if (requestId === chartRequestId) {
            status.textContent =
                `Chart error: ${error.message}`;
        }
    }
}

// ======================================================
// CREATE / UPDATE CHART
// ======================================================

function createOrUpdateChart(container, candles, indicators) {

    const LC = window.LightweightCharts;

    if (activeChart) {
        activeChart.remove();
        activeChart = null;
    }

    if (chartResizeObserver) {
        chartResizeObserver.disconnect();
        chartResizeObserver = null;
    }

    activeChart = LC.createChart(container, {

        width: container.clientWidth,
        height: 360,

        layout: {
            background: {
                type: "solid",
                color: "#ffffff"
            },
            textColor: "#334155"
        },

        grid: {
            vertLines: {
                color: "#eef1f6"
            },
            horzLines: {
                color: "#eef1f6"
            }
        },

        rightPriceScale: {
            borderColor: "#e2e8f0"
        },

        timeScale: {
            borderColor: "#e2e8f0",
            timeVisible: true,
            secondsVisible: false
        },

        crosshair: {
            mode: LC.CrosshairMode.Normal
        }

    });

    candleSeries = activeChart.addSeries(
        LC.CandlestickSeries,
        {
            upColor: "#16a34a",
            downColor: "#dc2626",
            borderVisible: false,
            wickUpColor: "#16a34a",
            wickDownColor: "#dc2626"
        }
    );

    candleSeries.setData(candles);

    ema9Series = addLineSeries("#2563eb", 2);
    ema20Series = addLineSeries("#d97706", 2);
    ema50Series = addLineSeries("#9333ea", 2);
    ema200Series = addLineSeries("#0f766e", 2);

    supertrendSeries = addLineSeries("#16a34a", 2);

    bbUpperSeries = addLineSeries("#94a3b8", 1);
    bbMiddleSeries = addLineSeries("#64748b", 1);
    bbLowerSeries = addLineSeries("#94a3b8", 1);

    ema9Series.setData(indicators.ema9);
    ema20Series.setData(indicators.ema20);
    ema50Series.setData(indicators.ema50);
    ema200Series.setData(indicators.ema200);

    supertrendSeries.setData(
        indicators.supertrend.map(x => ({
            time: x.time,
            value: x.value
        }))
    );

    bbUpperSeries.setData(
        indicators.bollinger.map(x => ({
            time: x.time,
            value: x.upper
        }))
    );

    bbMiddleSeries.setData(
        indicators.bollinger.map(x => ({
            time: x.time,
            value: x.middle
        }))
    );

    bbLowerSeries.setData(
        indicators.bollinger.map(x => ({
            time: x.time,
            value: x.lower
        }))
    );

    activeChart.timeScale().fitContent();

    chartResizeObserver =
        new ResizeObserver(entries => {

            if (!activeChart) return;

            const width = entries[0].contentRect.width;

            activeChart.applyOptions({
                width: Math.max(300, width)
            });

        });

    chartResizeObserver.observe(container);

    updateEMAVisibility();
}

function addLineSeries(color, width) {

    return activeChart.addSeries(
        window.LightweightCharts.LineSeries,
        {
            color,
            lineWidth: width,
            priceLineVisible: false,
            lastValueVisible: true
        }
    );
}

// ======================================================
// CHART VISIBILITY
// ======================================================

function updateEMAVisibility() {

    if (!activeChart) return;

    const visibility = {
        ema9Series: "show-ema9",
        ema20Series: "show-ema20",
        ema50Series: "show-ema50",
        ema200Series: "show-ema200",
        supertrendSeries: "show-supertrend"
    };

    Object.entries(visibility).forEach(([seriesName, id]) => {

        const checkbox =
            document.getElementById(id);

        const series = {
            ema9Series,
            ema20Series,
            ema50Series,
            ema200Series,
            supertrendSeries
        }[seriesName];

        if (series && checkbox) {
            series.applyOptions({
                visible: checkbox.checked
            });
        }

    });

    const showBB =
        document.getElementById("show-bollinger")?.checked ?? false;

    [bbUpperSeries, bbMiddleSeries, bbLowerSeries]
        .forEach(series => {

            if (series) {
                series.applyOptions({
                    visible: showBB
                });
            }

        });
}

// ======================================================
// INDICATOR DISPLAY
// ======================================================

function setMetric(id, statusId, value, status) {

    const element = document.getElementById(id);
    const detail = document.getElementById(statusId);

    if (element) {
        element.textContent = value;
    }

    if (detail) {
        detail.textContent = status;
    }
}

function updateIndicatorValues(candles, indicators) {

    const latest = candles[candles.length - 1];

    // RSI

    const rsi = indicators.rsi;

    setMetric(
        "chart-rsi",
        "chart-rsi-status",
        rsi === null ? "—" : rsi.toFixed(2),
        rsi === null
            ? "Insufficient history"
            : rsi >= 70
            ? "Overbought zone"
            : rsi <= 30
            ? "Oversold zone"
            : "Neutral zone"
    );

    // MACD

    const macd = indicators.macd;

    setMetric(
        "chart-macd",
        "chart-macd-status",
        macd ? macd.macd.toFixed(2) : "—",
        macd
            ? `Signal ${macd.signal.toFixed(2)} · Histogram ${macd.histogram.toFixed(2)}`
            : "Insufficient history"
    );

    // ADX

    const adx = indicators.adx;

    setMetric(
        "chart-adx",
        "chart-adx-status",
        adx ? adx.adx.toFixed(2) : "—",
        adx
            ? adx.adx >= 25
                ? "Strong trend strength"
                : "Weak / developing trend"
            : "Insufficient history"
    );

    // ATR

    const atr = indicators.atr;

    setMetric(
        "chart-atr",
        "chart-atr-status",
        atr === null ? "—" : atr.toFixed(2),
        atr === null
            ? "Insufficient history"
            : "Price volatility"
    );

    // EMA 200

    const ema200 =
        indicators.ema200.length
        ? indicators.ema200[indicators.ema200.length - 1].value
        : null;

    setMetric(
        "chart-ema200",
        "chart-ema200-status",
        ema200 === null ? "—" : ema200.toFixed(2),
        ema200 === null
            ? "Insufficient history"
            : latest.close > ema200
                ? "Price above EMA 200"
                : "Price below EMA 200"
    );

    // Supertrend

    const st =
        indicators.supertrend.length
        ? indicators.supertrend[indicators.supertrend.length - 1]
        : null;

    setMetric(
        "chart-supertrend",
        "chart-supertrend-status",
        st ? st.value.toFixed(2) : "—",
        st
            ? st.trend === 1
                ? "Bullish trend"
                : "Bearish trend"
            : "Insufficient history"
    );

    // Bollinger Bands

    const bb =
        indicators.bollinger.length
        ? indicators.bollinger[indicators.bollinger.length - 1]
        : null;

    setMetric(
        "chart-bb",
        "chart-bb-status",
        bb ? bb.middle.toFixed(2) : "—",
        bb
            ? `Upper ${bb.upper.toFixed(2)} · Lower ${bb.lower.toFixed(2)}`
            : "Insufficient history"
    );

    // Directional indicators

    setMetric(
        "chart-di",
        "chart-di-status",
        adx
            ? adx.plusDI > adx.minusDI
                ? "+DI leads"
                : adx.minusDI > adx.plusDI
                    ? "−DI leads"
                    : "Balanced"
            : "—",
        adx
            ? `+DI ${adx.plusDI.toFixed(2)} · −DI ${adx.minusDI.toFixed(2)}`
            : "Insufficient history"
    );

    updateTechnicalSummary(candles, indicators);
}

// ======================================================
// TECHNICAL INTERPRETATION
// ======================================================

function updateTechnicalSummary(candles, indicators) {

    const container =
        document.getElementById("technical-summary");

    if (!container) return;

    const latest =
        candles[candles.length - 1];

    const ema = indicators.ema200.length
        ? indicators.ema200[indicators.ema200.length - 1].value
        : null;

    const adx = indicators.adx;
    const st = indicators.supertrend.length
        ? indicators.supertrend[indicators.supertrend.length - 1]
        : null;

    const macd = indicators.macd;
    const rsi = indicators.rsi;

    const rows = [];

    if (ema !== null) {
        rows.push([
            "EMA 200",
            latest.close > ema ? "Bullish price position" : "Bearish price position"
        ]);
    }

    if (rsi !== null) {
        rows.push([
            "RSI 14",
            rsi >= 70
                ? "Overbought"
                : rsi <= 30
                    ? "Oversold"
                    : "Neutral"
        ]);
    }

    if (macd) {
        rows.push([
            "MACD",
            macd.histogram > 0
                ? "Positive momentum"
                : macd.histogram < 0
                    ? "Negative momentum"
                    : "Neutral momentum"
        ]);
    }

    if (adx) {
        rows.push([
            "ADX",
            adx.adx >= 25
                ? "Trend strength elevated"
                : "Trend strength weak"
        ]);
    }

    if (st) {
        rows.push([
            "Supertrend",
            st.trend === 1 ? "Bullish" : "Bearish"
        ]);
    }

    container.innerHTML = `
        <div class="grid two">
            ${rows.map(row => `
                <div class="score-row">
                    <span>${row[0]}</span>
                    <span class="pill">${row[1]}</span>
                </div>
            `).join("")}
        </div>
        <p class="sub" style="margin-top:12px">
            Last candle close: ${latest.close.toFixed(2)}.
            Interpretations are indicator readings, not trade instructions.
        </p>
    `;
}

// ======================================================
// CHART EVENT LISTENERS
// ======================================================

function attachChartEvents() {

    const symbol =
        document.getElementById("chart-symbol");

    const timeframe =
        document.getElementById("chart-timeframe");

    const refresh =
        document.getElementById("reload-chart");

    if (!symbol || !timeframe || !refresh) return;

    symbol.onchange = loadHistoricalChart;
    timeframe.onchange = loadHistoricalChart;
    refresh.onclick = loadHistoricalChart;

    [
        "show-ema9",
        "show-ema20",
        "show-ema50",
        "show-ema200",
        "show-supertrend",
        "show-bollinger"
    ].forEach(id => {

        const element =
            document.getElementById(id);

        if (element) {
            element.onchange = updateEMAVisibility;
        }

    });

    loadHistoricalChart();
}

// ======================================================
// NAVIGATION
// ======================================================

function render(page) {

    const p = pages[page] || pages.overview;

    document.getElementById("page-title").textContent =
        p.title;

    document.getElementById("page-content").innerHTML =
        p.render();

    document.querySelectorAll(".nav-item").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.page === page
        );

    });

    const calc =
        document.getElementById("calc-trade");

    if (calc) {
        calc.onclick = calculate;
    }

    if (
        page === "overview" ||
        page === "technical"
    ) {
        attachChartEvents();
    }
}

document.getElementById("nav").addEventListener("click", e => {

    const button = e.target.closest("[data-page]");

    if (button) {
        render(button.dataset.page);
    }

});

document.getElementById("theme-toggle").onclick = () => {

    document.body.classList.toggle("dark");

};

// ======================================================
// TRADE CALCULATOR
// ======================================================

function calculate() {

    const entry =
        +document.getElementById("entry").value;

    const stop =
        +document.getElementById("stop").value;

    const target =
        +document.getElementById("target").value;

    const lot =
        +document.getElementById("lot").value;

    const risk =
        +document.getElementById("risk").value;

    const out =
        document.getElementById("calc-result");

    if (!(entry > stop && stop > 0 && lot > 0 && risk > 0)) {

        out.textContent =
            "Enter valid entry, stop, lot size and risk. Entry must be above stop for a long option.";

        return;
    }

    const perLot = (entry - stop) * lot;

    const lots = Math.floor(risk / perLot);

    document.getElementById("lots").value =
        String(lots);

    out.textContent = lots
        ? `Risk / lot ₹${perLot.toFixed(2)} · Max lots ${lots} · Planned risk ₹${(lots * perLot).toFixed(2)}${target > entry ? ` · Reward/risk ${((target - entry) / (entry - stop)).toFixed(2)}R` : ""}`
        : `Risk / lot ₹${perLot.toFixed(2)} exceeds the selected risk cap. Skip; do not round up.`;
}

// ======================================================
// LIVE FYERS QUOTES
// ======================================================

async function loadFyersQuotes() {

    const rows =
        document.querySelectorAll(".index-row");

    if (!rows.length) return;

    try {

        const response = await fetch(
            `${TRADE_PRO_API}/market/quotes`
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();

        if (result.market_data?.s !== "ok") {
            throw new Error("Invalid FYERS quote response");
        }

        const quotes = result.market_data.d || [];

        quotes.forEach(item => {

            const symbol = item.n;
            const data = item.v;

            const indexName =
                symbol.includes("NIFTY50")
                ? "NIFTY 50"
                : symbol.includes("SENSEX")
                ? "SENSEX"
                : null;

            if (!indexName) return;

            rows.forEach(row => {

                const name =
                    row.querySelector(".index-name");

                if (
                    !name ||
                    name.firstChild.textContent.trim() !== indexName
                ) {
                    return;
                }

                const value =
                    row.querySelector(".index-val");

                if (!value) return;

                const changeClass =
                    data.ch >= 0 ? "positive" : "negative";

                value.innerHTML = `
                    ${Number(data.lp).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })}

                    <div class="index-change ${changeClass}">
                        ${data.ch >= 0 ? "+" : ""}
                        ${Number(data.ch).toFixed(2)}
                        (${Number(data.chp).toFixed(2)}%)
                    </div>
                `;

                const detail =
                    name.querySelector(".index-change");

                if (detail) {
                    detail.textContent =
                        "FYERS · Quote snapshot";
                }

            });

        });

        const status =
            document.querySelector(".market-status");

        if (status) {
            status.innerHTML =
                "<i></i> Market data: FYERS CONNECTED";
        }

    } catch (error) {

        console.error("FYERS quote error:", error);

        const status =
            document.querySelector(".market-status");

        if (status) {
            status.innerHTML =
                "<i></i> Market data: CONNECTION ERROR";
        }
    }
}

// ======================================================
// INITIALIZATION
// ======================================================

render("overview");

loadFyersQuotes();

setInterval(loadFyersQuotes, 10000);
