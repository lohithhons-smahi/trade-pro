// ======================================================
// TRADE PRO v1.5.0
// FYERS HISTORICAL CHART + MARKET INTELLIGENCE
// ======================================================

const TRADE_PRO_API = "https://trade-pro-api-eqyx.onrender.com";

const CHART_LIBRARY_URL =
    "https://unpkg.com/lightweight-charts/dist/lightweight-charts.standalone.production.js";

let chartLibraryPromise = null;
let activeChart = null;
let candleSeries = null;
let ema9Series = null;
let ema20Series = null;
let ema50Series = null;
let chartResizeObserver = null;
let chartRequestId = 0;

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
${smallCard("Directional lean", "NEUTRAL", "No live evidence available")}
${smallCard("Trend strength", "—", "ADX pending data")}
${smallCard("Signal alignment", "0 / 8", "Scorecard not calculated")}
</div>

<div class="section-head">
<h2>Multi-factor bias scorecard</h2>
<span class="pill amber">Requires live data</span>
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
Directional conclusions will require verified market data.
No score will be generated from placeholders.
</p>

</div>
`
},

technical: {
title: "Technical Analysis",

render: () => `
<div class="card">
<h3>Technical Chart Workspace</h3>

${chartWorkspace()}

<div class="section-head">
<h2>Technical Indicators</h2>
</div>

<div class="grid two">

${[
"EMA 9",
"EMA 20",
"EMA 50",
"EMA 200",
"RSI 14",
"MACD",
"ADX",
"Supertrend",
"VWAP",
"Bollinger Bands",
"ATR",
"CPR"
].map(x => `
<div class="score-row">
<span>${x}</span>
<span class="pill">Calculation pending / feed dependent</span>
</div>
`).join("")}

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

        </div>

        <div id="chart-status" class="sub" style="margin-bottom:8px">
            Waiting for chart data...
        </div>

        <div id="trade-pro-chart"
            style="width:100%;height:360px;min-height:300px">
        </div>

        <div class="grid two" style="margin-top:12px">

            <div class="card">
                <div class="metric-label">RSI 14</div>
                <div class="metric" id="chart-rsi">—</div>
                <div class="metric-foot" id="chart-rsi-status">Waiting for candles</div>
            </div>

            <div class="card">
                <div class="metric-label">MACD</div>
                <div class="metric" id="chart-macd">—</div>
                <div class="metric-foot" id="chart-macd-status">Waiting for candles</div>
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
// ======================================================

function calculateEMA(data, period) {

    if (data.length < period) {
        return [];
    }

    const multiplier = 2 / (period + 1);

    let ema = data[0].close;

    return data.map((candle, index) => {

        if (index === 0) {
            ema = candle.close;
        } else {
            ema =
                (candle.close - ema) * multiplier + ema;
        }

        return {
            time: candle.time,
            value: ema
        };

    });
}

// ======================================================
// RSI CALCULATION
// ======================================================

function calculateRSI(data, period = 14) {

    if (data.length <= period) {
        return null;
    }

    let gains = 0;
    let losses = 0;

    for (let i = 1; i <= period; i++) {

        const change =
            data[i].close - data[i - 1].close;

        if (change > 0) {
            gains += change;
        } else {
            losses += Math.abs(change);
        }
    }

    let averageGain = gains / period;
    let averageLoss = losses / period;

    for (let i = period + 1; i < data.length; i++) {

        const change =
            data[i].close - data[i - 1].close;

        const gain = Math.max(change, 0);
        const loss = Math.max(-change, 0);

        averageGain =
            (averageGain * (period - 1) + gain) / period;

        averageLoss =
            (averageLoss * (period - 1) + loss) / period;
    }

    if (averageLoss === 0) {
        return 100;
    }

    const rs = averageGain / averageLoss;

    return 100 - (100 / (1 + rs));
}

// ======================================================
// MACD CALCULATION
// ======================================================

function calculateMACD(data) {

    if (data.length < 35) {
        return null;
    }

    const ema12 = calculateEMA(data, 12);
    const ema26 = calculateEMA(data, 26);

    const macdValues = [];

    for (let i = 0; i < data.length; i++) {

        if (!ema26[i]) continue;

        macdValues.push({
            time: data[i].time,
            close: ema12[i].value - ema26[i].value
        });
    }

    const signalInput = macdValues.map(x => ({
        time: x.time,
        close: x.close
    }));

    const signal = calculateEMA(signalInput, 9);

    if (!signal.length) return null;

    const lastMACD =
        macdValues[macdValues.length - 1].close;

    const lastSignal =
        signal[signal.length - 1].value;

    return {
        macd: lastMACD,
        signal: lastSignal,
        histogram: lastMACD - lastSignal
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
            ["1D", "1W"].includes(selectedTimeframe) ? 180 : 5;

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

        const candles = rawCandles
            .map(c => {

                const time = normalizeCandleTime(c.time);

                return {
                    time,
                    open: Number(c.open),
                    high: Number(c.high),
                    low: Number(c.low),
                    close: Number(c.close),
                    volume: Number(c.volume || 0)
                };

            })
            .filter(c =>
                c.time &&
                Number.isFinite(c.open) &&
                Number.isFinite(c.high) &&
                Number.isFinite(c.low) &&
                Number.isFinite(c.close)
            )
            .sort((a, b) => a.time - b.time)
            .filter((c, i, arr) =>
                i === 0 || c.time !== arr[i - 1].time
            );

        if (!candles.length) {
            throw new Error("No valid historical candles returned");
        }

        createOrUpdateChart(container, candles);

        status.textContent =
            `FYERS HISTORICAL DATA · ${candles.length} candles · ${selectedSymbol} · ${selectedTimeframe}`;

        updateIndicatorValues(candles);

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

function createOrUpdateChart(container, candles) {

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

    ema9Series = activeChart.addSeries(
        LC.LineSeries,
        {
            color: "#2563eb",
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: true
        }
    );

    ema20Series = activeChart.addSeries(
        LC.LineSeries,
        {
            color: "#d97706",
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: true
        }
    );

    ema50Series = activeChart.addSeries(
        LC.LineSeries,
        {
            color: "#9333ea",
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: true
        }
    );

    ema9Series.setData(calculateEMA(candles, 9));
    ema20Series.setData(calculateEMA(candles, 20));
    ema50Series.setData(calculateEMA(candles, 50));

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

// ======================================================
// EMA VISIBILITY
// ======================================================

function updateEMAVisibility() {

    if (!activeChart) return;

    const show9 =
        document.getElementById("show-ema9")?.checked ?? true;

    const show20 =
        document.getElementById("show-ema20")?.checked ?? true;

    const show50 =
        document.getElementById("show-ema50")?.checked ?? true;

    if (ema9Series) {
        ema9Series.applyOptions({
            visible: show9
        });
    }

    if (ema20Series) {
        ema20Series.applyOptions({
            visible: show20
        });
    }

    if (ema50Series) {
        ema50Series.applyOptions({
            visible: show50
        });
    }
}

// ======================================================
// INDICATOR VALUES
// ======================================================

function updateIndicatorValues(candles) {

    const rsi = calculateRSI(candles, 14);

    const rsiElement =
        document.getElementById("chart-rsi");

    const rsiStatus =
        document.getElementById("chart-rsi-status");

    if (rsiElement) {

        rsiElement.textContent =
            rsi === null ? "—" : rsi.toFixed(2);

        if (rsiStatus && rsi !== null) {

            rsiStatus.textContent =
                rsi >= 70
                ? "Overbought zone"
                : rsi <= 30
                ? "Oversold zone"
                : "Neutral zone";
        }
    }

    const macd = calculateMACD(candles);

    const macdElement =
        document.getElementById("chart-macd");

    const macdStatus =
        document.getElementById("chart-macd-status");

    if (macdElement) {

        macdElement.textContent =
            macd ? macd.macd.toFixed(2) : "—";

        if (macdStatus && macd) {

            macdStatus.textContent =
                `Signal ${macd.signal.toFixed(2)} · Histogram ${macd.histogram.toFixed(2)}`;
        }
    }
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
        "show-ema50"
    ].forEach(id => {

        const element = document.getElementById(id);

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
                        "FYERS · Live quote";
                }

            });

        });

        const status =
            document.querySelector(".market-status");

        if (status) {
            status.innerHTML =
                "<i></i> Market data: FYERS LIVE";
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
