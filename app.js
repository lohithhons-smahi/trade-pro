const pages={
overview:{title:'Market Overview',render:()=>`<div class="grid four">${metric('Market breadth','—','Awaiting live feed')}${metric('India VIX','—','Not connected')}${metric('Active setups','0','No live scan running')}${metric('Risk used today','₹0','Demo workspace')}</div><div class="section-head"><h2>Index Watchlist</h2><span class="pill amber">Demo / no live quotes</span></div><div class="grid two"><div class="card"><h3>Tracked indices</h3>${['NIFTY 50','BANK NIFTY','FINNIFTY','MIDCPNIFTY','NIFTYNXT50','SENSEX','BANKEX'].map(x=>`<div class="index-row"><div class="index-name">${x}<div class="index-change">Exchange instrument · awaiting feed</div></div><div class="index-val">—<div class="index-change">No quote</div></div></div>`).join('')}</div><div class="card"><h3>Intraday chart</h3><div class="chart-placeholder"><b>CHART PANEL</b>Connect FYERS to load candles</div><div class="rule-list" style="margin-top:14px"><div class="rule"><span class="check">✓</span><span>15-minute trend context</span></div><div class="rule"><span class="check">✓</span><span>5-minute entry confirmation</span></div><div class="rule"><span class="check">✓</span><span>Manual order execution only</span></div></div></div></div><div class="section-head"><h2>Today's desk status</h2><span class="pill blue">Rules configured</span></div><div class="grid three">${smallCard('Trade limit','2 trades / day','User-configurable')}${smallCard('Max risk / trade','₹1,000','Configured default')}${smallCard('Daily loss cap','₹2,000','Stop trading at limit')}</div>`},
intelligence:{title:'Market Intelligence',render:()=>`<div class="grid three">${smallCard('Directional lean','NEUTRAL','No live evidence available')}${smallCard('Trend strength','—','ADX pending data')}${smallCard('Signal alignment','0 / 8','Scorecard not calculated')}</div><div class="section-head"><h2>Multi-factor bias scorecard</h2><span class="pill amber">Requires live data</span></div><div class="card">${['PCR level and trend','OI walls vs spot','Change in OI','Futures price + OI','India VIX','Futures price vs VWAP','Relative volume','Max pain vs spot'].map((x,i)=>`<div class="score-row"><span>${x}</span><span class="pill">Pending</span></div>`).join('')}<p class="sub">A lean will be conditional, evidence-backed, time-stamped and paired with an invalidation level. No directional score is generated from placeholders.</p></div>`},
technical:{title:'Technical Analysis',render:()=>indicatorPage(['EMA 9 / 20 / 50','VWAP (index futures, not spot)','RSI 14','MACD','ADX','Supertrend'],'15-minute trend · 5-minute trigger')},
options:{title:'Options Intelligence',render:()=>`<div class="grid four">${metric('OI PCR','—','Expiry-specific')}${metric('Volume PCR','—','Intraday')}${metric('Max Pain','—','Selected expiry')}${metric('ATM IV','—','Selected strike')}</div><div class="section-head"><h2>Option-chain workspace</h2><span class="pill amber">No option-chain data</span></div><div class="card"><div class="form-grid">${field('Index','NIFTY 50','select')}${field('Expiry','Select expiry','select')}${field('Snapshot time','—','text')}</div><div class="empty">Strike-wise CE / PE OI, change in OI, volume, IV and bid-ask will appear after data integration.</div></div>`},
price:{title:'Price Action',render:()=>indicatorPage(['Previous day high / low / close','CPR (TC / Pivot / BC)','Classic pivots','Opening range high / low','Support and resistance','Breakout / retest validation'],'Key levels must be sourced from verified candles')},
volume:{title:'Volume Analysis',render:()=>indicatorPage(['Relative volume vs same time of day','Volume breakout / breakdown','Futures volume + OI buildup','Strike-wise option volume','Volume PCR'],'Volume confirmation')},
volatility:{title:'Volatility',render:()=>indicatorPage(['India VIX','ATR','Bollinger Bands','ATM implied volatility','IV percentile / rank','Expected move'],'Volatility and premium-risk context')},
analyst:{title:'AI Analyst',render:()=>`<div class="card"><h3>Evidence-first market brief</h3><p class="sub">The analyst will explain the market in plain language while retaining source timestamps, timeframe, evidence and invalidation.</p><div class="rule-list"><div class="rule"><span class="check">✓</span><span>Separate observed data from interpretation.</span></div><div class="rule"><span class="check">✓</span><span>Never invent prices, OI, PCR, news or indicator values.</span></div><div class="rule"><span class="check">✓</span><span>Return bullish / bearish / neutral scenarios, not guaranteed predictions.</span></div><div class="rule"><span class="check">✓</span><span>Show data freshness and source beside every live metric.</span></div></div><div class="empty">AI analysis is disabled until market-data sources and model configuration are connected.</div></div>`},
scanner:{title:'CE / PE Scanner',render:()=>`<div class="grid two"><div class="card"><h3>Call-side (CE) conditions</h3>${conditions(['15m structure bullish / higher high or breakout','5m candle close confirms trigger','Futures above rising VWAP','Volume confirms move','Option strike liquid; spread acceptable','Stop, target and risk fit configured limits'])}</div><div class="card"><h3>Put-side (PE) conditions</h3>${conditions(['15m structure bearish / lower low or breakdown','5m candle close confirms trigger','Futures below falling VWAP','Volume confirms move','Option strike liquid; spread acceptable','Stop, target and risk fit configured limits'])}</div></div><div class="notice" style="margin-top:15px">Scanner output will be conditional watchlist candidates only. It will not auto-place orders or issue a buy instruction.</div>`},
planner:{title:'Trade Planner',render:()=>`<div class="card"><h3>Pre-trade setup calculator</h3><div class="form-grid">${field('Instrument','NIFTY 50','select')}${field('Option side','CE / PE','select')}${field('Strike','Enter strike','number')}${field('Entry premium (₹)','0','number','entry')}${field('Stop premium (₹)','0','number','stop')}${field('Target premium (₹)','0','number','target')}${field('Lot size','Enter current lot size','number','lot')}${field('Max risk (₹)','1000','number','risk')}${field('Lots','Calculated','text','lots')}</div><div style="display:flex;gap:10px;align-items:center;margin-top:14px"><button class="btn" id="calc-trade">Calculate risk</button><span class="sub" id="calc-result">Enter values. Verify current lot size before sizing.</span></div></div>`},
risk:{title:'Risk Manager',render:()=>`<div class="grid three">${smallCard('Trading capital','₹1,00,000+','Editable profile value')}${smallCard('Risk per trade','₹1,000','Default configuration')}${smallCard('Maximum daily loss','₹2,000','Hard stop')}</div><div class="section-head"><h2>Trading guardrails</h2><span class="pill green">Discipline rules</span></div><div class="card">${conditions(['Maximum 2 trades per day','Stop after 2 consecutive losses','No averaging down','No entry before 5-minute confirmation','No chasing after planned entry is missed','Stop for the day when daily loss cap is reached','Do not convert intraday loss into overnight carry','Manual order execution; verify every order'])}</div>`},
backtest:{title:'Backtesting',render:()=>`<div class="card"><h3>Strategy test configuration</h3><div class="form-grid">${field('Underlying','NIFTY 50','select')}${field('Strategy timeframe','15m trend + 5m trigger','select')}${field('Date range','Select historical range','text')}${field('Entry model','Breakout / retest','select')}${field('Exit model','SL / target / time stop','select')}${field('Costs & slippage','Include brokerage and slippage','select')}</div><div class="empty">Backtest engine planned for V2.0. No historical performance or win-rate claims are available in this prototype.</div></div>`},
journal:{title:'Trade Journal',render:()=>`<div class="grid four">${metric('Trades','0','No records')}${metric('Win rate','—','Not calculated')}${metric('Net P&L','₹0','Before / after charges')}${metric('Max drawdown','—','Not calculated')}</div><div class="section-head"><h2>Trade log</h2><span class="pill">Local prototype</span></div><div class="card"><div class="table-wrap"><table><thead><tr><th>Date</th><th>Instrument</th><th>Strike / expiry</th><th>Side</th><th>Entry</th><th>Stop</th><th>Exit</th><th>Lots</th><th>Net P&L</th><th>Plan followed</th></tr></thead><tbody id="journal-rows"><tr><td colspan="10" class="empty">No trades logged yet.</td></tr></tbody></table></div></div>`},
news:{title:'Market News',render:()=>`<div class="card"><h3>Market events and global cues</h3><div class="empty">News feed is not connected. Event calendar, RBI / macro events, earnings and global cues will be sourced and timestamped in a later integration phase.</div></div>`},
reports:{title:'Reports',render:()=>`<div class="grid two"><div class="card"><h3>Pre-market intelligence report</h3><p class="sub">Previous session · global cues · event risk · levels · scenarios · risk checklist.</p><span class="pill amber">Template ready · data pending</span></div><div class="card"><h3>End-of-day review</h3><p class="sub">Market recap · setups · trade journal · rule adherence · lessons.</p><span class="pill amber">Template ready · data pending</span></div></div>`}
};
function metric(a,b,c){return `<div class="card"><div class="metric-label">${a}</div><div class="metric">${b}</div><div class="metric-foot">${c}</div></div>`}function smallCard(a,b,c){return `<div class="card"><div class="metric-label">${a}</div><div class="metric" style="font-size:19px">${b}</div><div class="metric-foot">${c}</div></div>`}function field(label,placeholder,type='text',id=''){return `<div class="field"><label>${label}</label>${type==='select'?`<select><option>${placeholder}</option></select>`:`<input ${id?`id="${id}"`:''} type="${type}" placeholder="${placeholder}" value="${['risk'].includes(id)?'1000':''}">`}</div>`}function conditions(arr){return `<div class="rule-list">${arr.map(x=>`<div class="rule"><span class="check">✓</span><span>${x}</span></div>`).join('')}</div>`}function indicatorPage(items,subtitle){return `<div class="card"><div class="sub">${subtitle}</div><div class="grid two" style="margin-top:12px">${items.map(x=>`<div class="score-row"><span>${x}</span><span class="pill">Waiting for feed</span></div>`).join('')}</div><div class="chart-placeholder" style="margin-top:15px"><b>INDICATOR CHARTS</b>Connect verified candle data to render calculations</div></div>`}
function render(page){const p=pages[page]||pages.overview;document.getElementById('page-title').textContent=p.title;document.getElementById('page-content').innerHTML=p.render();document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));const calc=document.getElementById('calc-trade');if(calc)calc.onclick=calculate;}
document.getElementById('nav').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)render(b.dataset.page)});document.getElementById('theme-toggle').onclick=()=>document.body.classList.toggle('dark');function calculate(){const entry=+document.getElementById('entry').value,stop=+document.getElementById('stop').value,target=+document.getElementById('target').value,lot=+document.getElementById('lot').value,risk=+document.getElementById('risk').value;const out=document.getElementById('calc-result');if(!(entry>stop&&stop>0&&lot>0&&risk>0)){out.textContent='Enter valid entry, stop, lot size and risk. Entry must be above stop for a long option.';return}const perLot=(entry-stop)*lot,lots=Math.floor(risk/perLot);document.getElementById('lots').value=String(lots);out.textContent=lots?`Risk / lot ₹${perLot.toFixed(2)} · Max lots ${lots} · Planned risk ₹${(lots*perLot).toFixed(2)}${target>entry?` · Reward/risk ${((target-entry)/(entry-stop)).toFixed(2)}R`:''}`:`Risk / lot ₹${perLot.toFixed(2)} exceeds the selected risk cap. Skip; do not round up.`}render('overview');
// ======================================
// TRADE PRO - LIVE FYERS MARKET DATA
// ======================================

const FYERS_API = "https://trade-pro-api-eqyx.onrender.com";

async function loadFyersQuotes() {
    const status = document.querySelector(".market-status");

    try {
        const response = await fetch(`${FYERS_API}/market/quotes`);

        if (!response.ok) {
            throw new Error("FYERS connection unavailable");
        }

        const result = await response.json();

        if (result.market_data?.s !== "ok") {
            throw new Error("Invalid market data");
        }

        const quotes = result.market_data.d;

        quotes.forEach(item => {
            const symbol = item.n;
            const data = item.v;

            let indexName = "";

            if (symbol === "NSE:NIFTY50-INDEX") {
                indexName = "NIFTY 50";
            }

            if (symbol === "BSE:SENSEX-INDEX") {
                indexName = "SENSEX";
            }

            if (!indexName) return;

            document.querySelectorAll(".index-row").forEach(row => {
                const name = row.querySelector(".index-name");

                if (!name || name.firstChild.textContent.trim() !== indexName) {
                    return;
                }

                const value = row.querySelector(".index-val");

                const changeClass = data.ch >= 0 ? "positive" : "negative";

                value.innerHTML = `
                    ${data.lp.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })}
                    <div class="index-change ${changeClass}">
                        ${data.ch >= 0 ? "+" : ""}${data.ch.toFixed(2)}
                        (${data.chp.toFixed(2)}%)
                    </div>
                `;

                const detail = name.querySelector(".index-change");

                if (detail) {
                    detail.textContent = "FYERS · Live quote";
                }
            });
        });

        if (status) {
            status.innerHTML = "<i></i> Market data: FYERS LIVE";
        }

        document.querySelectorAll(".notice").forEach(notice => {
            notice.innerHTML = `
                <strong>FYERS LIVE</strong>
                NIFTY 50 and SENSEX quotes connected.
                Other indicators require their respective data feeds.
            `;
        });

    } catch (error) {
        console.error("FYERS:", error);

        if (status) {
            status.innerHTML = "<i></i> Market data: CONNECTION ERROR";
        }
    }
}

// Initial market data load
loadFyersQuotes();

// Refresh every 10 seconds
setInterval(loadFyersQuotes, 10000);
const TRADE_PRO_API = "https://trade-pro-api-eqyx.onrender.com";

async function loadIndexQuotes() {
    const rows = document.querySelectorAll(".index-row");

    if (!rows.length) return;

    try {
        const response = await fetch(
            `${TRADE_PRO_API}/market/quotes`
        );

        if (!response.ok) {
            throw new Error("Market data unavailable");
        }

        const result = await response.json();
        const quotes = result.market_data.d;

        quotes.forEach(item => {
            const symbol = item.n;
            const data = item.v;

            const indexName = symbol.includes("NIFTY50")
                ? "NIFTY 50"
                : symbol.includes("SENSEX")
                ? "SENSEX"
                : null;

            if (!indexName) return;

            rows.forEach(row => {
                const name = row.querySelector(".index-name");

                if (!name) return;

                if (!name.childNodes[0].textContent.trim().includes(indexName)) {
                    return;
                }

                row.querySelector(".index-val").innerHTML = `
                    ${data.lp.toLocaleString("en-IN", {
                        minimumFractionDigits: 2
                    })}
                    <div class="index-change">
                        ${data.ch >= 0 ? "+" : ""}${data.ch.toFixed(2)}
                        (${data.chp.toFixed(2)}%)
                    </div>
                `;

                name.querySelector(".index-change").textContent =
                    `Day High: ${data.high_price} | Low: ${data.low_price}`;
            });
        });

        const badge = document.querySelector(".section-head .pill");

        if (badge) {
            badge.textContent = "FYERS Live Data";
            badge.className = "pill green";
        }

    } catch (error) {
        console.error("TRADE PRO market feed:", error);
    }
}

loadIndexQuotes();
setInterval(loadIndexQuotes, 10000);
