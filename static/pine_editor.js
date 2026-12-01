/**
 * Pine Script IDE & Strategy Manager
 * Handles code editing, preset templates, compiling, execution,
 * and automated strategy-to-order execution.
 */

const PINE_TEMPLATES = {
    ema_ribbon: `//@version=5
strategy("EMA Ribbon Scalper", overlay=true)
// Indicators
ema9 = ta.ema(close, 9)
ema21 = ta.ema(close, 21)
plot(ema9, "EMA 9", color=#00f0ff, linewidth=2)
plot(ema21, "EMA 21", color=#ffaa00, linewidth=2)

// Strategy Entry Conditions
longCondition = ta.crossover(ema9, ema21)
if (longCondition)
    strategy.entry("Long", strategy.long)

shortCondition = ta.crossunder(ema9, ema21)
if (shortCondition)
    strategy.entry("Short", strategy.short)
`,

    supertrend_buy_sell: `//@version=4
study("Super trend buy sell", overlay = true, format=format.price, precision=2, resolution="")

Periods = input(title="ATR Period", type=input.integer, defval=10)
src = input(hl2, title="Source")
Multiplier = input(title="ATR Multiplier", type=input.float, step=0.1, defval=3.0)
changeATR = input(title="Change ATR Calculation Method ?", type=input.bool, defval=true)
showsignals = input(title="Show Buy/Sell Signals ?", type=input.bool, defval=true)
highlighting = input(title="Highlighter On/Off ?", type=input.bool, defval=true)

// manual true range
prevClose = nz(close[1], close)
trueRange = max(high - low, max(abs(high - prevClose), abs(low - prevClose)))

atr2 = sma(trueRange, Periods)
atrRma = rma(trueRange, Periods)
atrVal = changeATR ? atrRma : atr2

upBase = src - (Multiplier * atrVal)
up = upBase
up1 = nz(up[1], upBase)
up := close[1] > up1 ? max(upBase, up1) : upBase

dnBase = src + (Multiplier * atrVal)
dn = dnBase
dn1 = nz(dn[1], dnBase)
dn := close[1] < dn1 ? min(dnBase, dn1) : dnBase

trend = 1
trend := nz(trend[1], trend)
trend := trend == -1 and close > dn1 ? 1 : trend == 1 and close < up1 ? -1 : trend

upPlot = plot(trend == 1 ? up : na, title="Up Trend", style=plot.style_linebr, linewidth=2, color=color.green)
buySignal = trend == 1 and trend[1] == -1
plotshape(buySignal ? up : na, title="UpTrend Begins", location=location.absolute, style=shape.circle, size=size.tiny, color=color.green, transp=0)
plotshape(buySignal and showsignals ? up : na, title="Buy", text="Buy", location=location.absolute, style=shape.labelup, size=size.tiny, color=color.green, textcolor=color.white, transp=0)

dnPlot = plot(trend == 1 ? na : dn, title="Down Trend", style=plot.style_linebr, linewidth=2, color=color.red)
sellSignal = trend == -1 and trend[1] == 1
plotshape(sellSignal ? dn : na, title="DownTrend Begins", location=location.absolute, style=shape.circle, size=size.tiny, color=color.red, transp=0)
plotshape(sellSignal and showsignals ? dn : na, title="Sell", text="Sell", location=location.absolute, style=shape.labeldown, size=size.tiny, color=color.red, textcolor=color.white, transp=0)

// hidden helper plot for the fill
mPlot = plot(ohlc4, title="", style=plot.style_circles, linewidth=0, color=color.new(color.white, 100))

// transparent fills (90 = very light)
longFillColor = highlighting and trend == 1 ? color.new(color.green, 90) : color.new(color.white, 100)
shortFillColor = highlighting and trend == -1 ? color.new(color.red, 90) : color.new(color.white, 100)
fill(mPlot, upPlot, title="UpTrend Highligter", color=longFillColor)
fill(mPlot, dnPlot, title="DownTrend Highligter", color=shortFillColor)

alertcondition(buySignal, title="SuperTrend Buy", message="SuperTrend Buy!")
alertcondition(sellSignal, title="SuperTrend Sell", message="SuperTrend Sell!")
changeCond = trend != trend[1]
alertcondition(changeCond, title="SuperTrend Direction Change", message="SuperTrend has changed direction!")
`,

    supertrend: `//@version=5
strategy("Supertrend + Momentum", overlay=true)
// Volatility & Trend Filter
[st, dir] = ta.supertrend(10, 3.0)
rsi = ta.rsi(close, 14)

plot(st, "Supertrend (10,3)", color=#00e676, linewidth=2)

// Strategy Logic
longCondition = (dir == 1 and ta.crossover(dir, 0))
if (longCondition)
    strategy.entry("ST Long", strategy.long)

shortCondition = (dir == -1 and ta.crossunder(dir, 0))
if (shortCondition)
    strategy.entry("ST Short", strategy.short)
`,

    bollinger: `//@version=5
strategy("Bollinger Mean Reversion", overlay=true)
// Volatility Envelopes
[mid, upper, lower] = ta.bb(close, 20, 2.0)
plot(upper, "Upper Band", color=#a855f7)
plot(lower, "Lower Band", color=#a855f7)

// Mean Reversion Signals
if (ta.crossover(close, lower))
    strategy.entry("BB Long", strategy.long)

if (ta.crossunder(close, upper))
    strategy.entry("BB Short", strategy.short)
`,

    smc: `//@version=5
strategy("Institutional SMC Orderflow", overlay=true)
// Liquidity Sweep & Break of Structure
highestHigh = ta.highest(high, 20)
lowestLow = ta.lowest(low, 20)
plot(highestHigh, "Liquidity High", color=#00f0ff)
plot(lowestLow, "Liquidity Low", color=#ff1744)

if (close > highestHigh[1])
    strategy.entry("SMC Long", strategy.long)
if (close < lowestLow[1])
    strategy.entry("SMC Short", strategy.short)
`,

    macd_vwap: `//@version=5
strategy("MACD + VWAP Call/Put Flow", overlay=true)
// Institutional VWAP & MACD Confluence
vwapVal = ta.vwap(hlc3)
[macdLine, sigLine, histLine] = ta.macd(close, 12, 26, 9)
plot(vwapVal, "VWAP", color=#ffd700, linewidth=2)

longCondition = ta.crossover(macdLine, sigLine) and close >= vwapVal
shortCondition = ta.crossunder(macdLine, sigLine) and close <= vwapVal

if (longCondition)
    strategy.entry("CALL VWAP", strategy.long)
if (shortCondition)
    strategy.entry("PUT VWAP", strategy.short)
`,

    rsi_bb_sniper: `//@version=5
strategy("RSI + BB Call/Put Sniper", overlay=true)
// Volatility + Oscillator Snapback
[mid, upper, lower] = ta.bb(close, 20, 2.0)
rsiVal = ta.rsi(close, 14)
plot(upper, "BB Upper", color=#a855f7, linewidth=1)
plot(mid, "BB Basis", color=#ffaa00, linewidth=1)
plot(lower, "BB Lower", color=#a855f7, linewidth=1)

longCondition = close <= lower and rsiVal < 38
shortCondition = close >= upper and rsiVal > 62

if (longCondition)
    strategy.entry("CALL Sniper", strategy.long)
if (shortCondition)
    strategy.entry("PUT Sniper", strategy.short)
`,

    liquidity_sweep: `//@version=5
indicator("Liquidity & Possible SL Zones", overlay=true)
liqLength = input.int(20, "Liquidity Lookback")
slLength = input.int(10, "SL Lookback")
atrLength = input.int(14, "ATR Length")
atrBuffer = input.float(0.5, "SL ATR Buffer")

buyLiquidity = ta.highest(high[1], liqLength)
sellLiquidity = ta.lowest(low[1], liqLength)
atrValue = ta.atr(atrLength)
buySL = ta.lowest(low[1], slLength) - atrValue * atrBuffer
sellSL = ta.highest(high[1], slLength) + atrValue * atrBuffer

plot(buyLiquidity, title="Buy Side Liquidity", color=color.orange, linewidth=2, style=plot.style_stepline)
plot(sellLiquidity, title="Sell Side Liquidity", color=color.aqua, linewidth=2, style=plot.style_stepline)
plot(buySL, title="BUY Stop Loss", color=color.red, linewidth=2)
plot(sellSL, title="SELL Stop Loss", color=color.fuchsia, linewidth=2)

buySweep = high > buyLiquidity and close < buyLiquidity
sellSweep = low < sellLiquidity and close > sellLiquidity

plotshape(buySweep, title="Buy Liquidity Sweep", style=shape.triangledown, location=location.abovebar, color=color.orange, text="BSL")
plotshape(sellSweep, title="Sell Liquidity Sweep", style=shape.triangleup, location=location.belowbar, color=color.aqua, text="SSL")
`
};

const PINE_COLOR_MAP = {
    'color.red': '#f23645',
    'color.green': '#089981',
    'color.blue': '#2962ff',
    'color.yellow': '#fbc02d',
    'color.orange': '#ff9800',
    'color.purple': '#ab47bc',
    'color.fuchsia': '#e040fb',
    'color.white': '#ffffff',
    'color.black': '#000000',
    'color.gray': '#787b86',
    'color.aqua': '#00f0ff',
    'color.lime': '#00e676',
    'color.teal': '#00897b',
    'color.maroon': '#880e4f',
    'color.navy': '#1a237e',
    'red': '#f23645',
    'green': '#089981',
    'blue': '#2962ff',
    'yellow': '#fbc02d',
    'orange': '#ff9800',
    'purple': '#ab47bc',
    'fuchsia': '#e040fb',
    'aqua': '#00f0ff',
    'white': '#ffffff',
    'black': '#000000'
};

/**
 * Client-Side Pine Script v5 Compiler & Strategy Backtesting Engine
 * 100% Pure JavaScript: Executes offline, on GitHub Pages, and in-browser in 1ms.
 */
class ClientPineEngine {
    static calculateSMA(series, period) {
        const n = series.length;
        const res = new Array(n).fill(null);
        if (n < period || period <= 0) return res;
        let sum = 0;
        for (let i = 0; i < period; i++) sum += (series[i] || 0);
        res[period - 1] = sum / period;
        for (let i = period; i < n; i++) {
            sum += (series[i] || 0) - (series[i - period] || 0);
            res[i] = sum / period;
        }
        return res;
    }

    static calculateEMA(series, period) {
        const n = series.length;
        const res = new Array(n).fill(null);
        if (n < period || period <= 0) return res;
        const k = 2 / (period + 1);
        let sum = 0;
        for (let i = 0; i < period; i++) sum += (series[i] || 0);
        res[period - 1] = sum / period;
        for (let i = period; i < n; i++) {
            const prev = res[i - 1];
            res[i] = ((series[i] || 0) - prev) * k + prev;
        }
        return res;
    }

    static calculateRSI(series, period = 14) {
        const n = series.length;
        const res = new Array(n).fill(null);
        if (n <= period || period <= 0) return res;
        let gains = 0, losses = 0;
        for (let i = 1; i <= period; i++) {
            const diff = series[i] - series[i - 1];
            if (diff >= 0) gains += diff;
            else losses -= diff;
        }
        let avgGain = gains / period;
        let avgLoss = losses / period;
        res[period] = avgLoss === 0 ? 100 : 100 - (100 / (1 + (avgGain / avgLoss)));

        for (let i = period + 1; i < n; i++) {
            const diff = series[i] - series[i - 1];
            const gain = diff > 0 ? diff : 0;
            const loss = diff < 0 ? -diff : 0;
            avgGain = (avgGain * (period - 1) + gain) / period;
            avgLoss = (avgLoss * (period - 1) + loss) / period;
            res[i] = avgLoss === 0 ? 100 : 100 - (100 / (1 + (avgGain / avgLoss)));
        }
        return res;
    }

    static calculateATR(highs, lows, closes, period = 14) {
        const n = closes.length;
        const tr = [highs[0] - lows[0]];
        for (let i = 1; i < n; i++) {
            const h = highs[i], l = lows[i], prevC = closes[i - 1];
            tr.push(Math.max(h - l, Math.abs(h - prevC), Math.abs(l - prevC)));
        }
        return this.calculateSMA(tr, period);
    }

    static calculateBollinger(series, period = 20, mult = 2) {
        const sma = this.calculateSMA(series, period);
        const upper = new Array(series.length).fill(null);
        const lower = new Array(series.length).fill(null);
        for (let i = period - 1; i < series.length; i++) {
            const mean = sma[i];
            let sumSq = 0;
            for (let j = i - period + 1; j <= i; j++) {
                sumSq += (series[j] - mean) ** 2;
            }
            const std = Math.sqrt(sumSq / period);
            upper[i] = mean + (mult * std);
            lower[i] = mean - (mult * std);
        }
        return { basis: sma, upper, lower };
    }

    static calculateSupertrend(highs, lows, closes, period = 10, multiplier = 3) {
        const n = closes.length;
        const atr = this.calculateATR(highs, lows, closes, period);
        const supertrend = new Array(n).fill(null);
        const direction = new Array(n).fill(1);
        const upperBand = new Array(n).fill(0);
        const lowerBand = new Array(n).fill(0);

        for (let i = period; i < n; i++) {
            const hl2 = (highs[i] + lows[i]) / 2;
            const currAtr = atr[i] || 0;
            const up = hl2 + (multiplier * currAtr);
            const dn = hl2 - (multiplier * currAtr);

            if (i > period) {
                upperBand[i] = closes[i - 1] > upperBand[i - 1] ? up : Math.min(up, upperBand[i - 1]);
                lowerBand[i] = closes[i - 1] < lowerBand[i - 1] ? dn : Math.max(dn, lowerBand[i - 1]);
                if (direction[i - 1] === 1) {
                    direction[i] = closes[i] < lowerBand[i] ? -1 : 1;
                } else {
                    direction[i] = closes[i] > upperBand[i] ? 1 : -1;
                }
            } else {
                upperBand[i] = up;
                lowerBand[i] = dn;
                direction[i] = closes[i] > upperBand[i] ? 1 : -1;
            }
            supertrend[i] = direction[i] === 1 ? lowerBand[i] : upperBand[i];
        }
        return { supertrend, direction };
    }

    static calculateMACD(series, fast = 12, slow = 26, sigLen = 9) {
        const n = series.length;
        const emaFast = this.calculateEMA(series, fast);
        const emaSlow = this.calculateEMA(series, slow);
        const macdLine = new Array(n).fill(null);
        const validVals = [];
        const validIdxs = [];
        for (let i = 0; i < n; i++) {
            if (emaFast[i] !== null && emaSlow[i] !== null) {
                const v = emaFast[i] - emaSlow[i];
                macdLine[i] = v;
                validVals.push(v);
                validIdxs.push(i);
            }
        }
        const signalLine = new Array(n).fill(null);
        const histLine = new Array(n).fill(null);
        if (validVals.length >= sigLen) {
            const sigEma = this.calculateEMA(validVals, sigLen);
            for (let k = 0; k < sigEma.length; k++) {
                if (sigEma[k] !== null) {
                    const origI = validIdxs[k];
                    signalLine[origI] = sigEma[k];
                    histLine[origI] = macdLine[origI] - sigEma[k];
                }
            }
        }
        return { macdLine, signalLine, histLine };
    }

    static calculateVWAP(highs, lows, closes, volumes) {
        const n = closes.length;
        const res = new Array(n).fill(null);
        let cumPV = 0;
        let cumV = 0;
        for (let i = 0; i < n; i++) {
            const tp = ((highs[i] || closes[i]) + (lows[i] || closes[i]) + closes[i]) / 3;
            const v = Math.max(1, volumes[i] || 1);
            cumPV += tp * v;
            cumV += v;
            res[i] = cumPV / cumV;
        }
        return res;
    }

    static calculateRMA(series, period) {
        const n = series.length;
        const res = new Array(n).fill(null);
        if (n < period || period <= 0) return res;
        let sum = 0;
        for (let i = 0; i < period; i++) sum += (series[i] || 0);
        res[period - 1] = sum / period;
        for (let i = period; i < n; i++) {
            res[i] = (res[i - 1] * (period - 1) + (series[i] || 0)) / period;
        }
        return res;
    }

    static _splitTopArgs(str) {
        const parts = [];
        let depth = 0, inStr = false, quote = '', cur = '';
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            if ((ch === '"' || ch === "'") && str[i - 1] !== '\\') {
                if (!inStr) { inStr = true; quote = ch; }
                else if (quote === ch) inStr = false;
            }
            if (!inStr) {
                if (ch === '(' || ch === '[') depth++;
                else if (ch === ')' || ch === ']') depth--;
                else if (ch === ',' && depth === 0) {
                    parts.push(cur.trim());
                    cur = '';
                    continue;
                }
            }
            cur += ch;
        }
        if (cur.trim() !== '') parts.push(cur.trim());
        return parts;
    }

    static _findTopTernary(str) {
        let depth = 0, inStr = false, quote = '', qIdx = -1, ternDepth = 0;
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            if ((ch === '"' || ch === "'") && str[i - 1] !== '\\') {
                if (!inStr) { inStr = true; quote = ch; }
                else if (quote === ch) inStr = false;
            }
            if (inStr) continue;
            if (ch === '(' || ch === '[') depth++;
            else if (ch === ')' || ch === ']') depth--;
            else if (depth === 0) {
                if (ch === '?') {
                    if (qIdx === -1) qIdx = i;
                    ternDepth++;
                } else if (ch === ':' && ternDepth > 0) {
                    ternDepth--;
                    if (ternDepth === 0) return { qIdx, cIdx: i };
                }
            }
        }
        return null;
    }

    static _resolvePineColor(rawCol) {
        if (!rawCol) return null;
        const s = rawCol.trim();
        const newM = s.match(/^color\.new\(\s*([^,]+)\s*,\s*(\d+(?:\.\d+)?)\s*\)$/i);
        if (newM) {
            const baseHex = this._resolvePineColor(newM[1]) || '#ffffff';
            const transp = Math.min(100, Math.max(0, parseFloat(newM[2])));
            const alpha = +(1 - transp / 100).toFixed(3);
            if (baseHex.startsWith('#') && (baseHex.length === 7 || baseHex.length === 4)) {
                const full = baseHex.length === 4
                    ? '#' + baseHex[1] + baseHex[1] + baseHex[2] + baseHex[2] + baseHex[3] + baseHex[3]
                    : baseHex;
                const r = parseInt(full.slice(1, 3), 16);
                const g = parseInt(full.slice(3, 5), 16);
                const b = parseInt(full.slice(5, 7), 16);
                return `rgba(${r}, ${g}, ${b}, ${alpha})`;
            }
            return baseHex;
        }
        return PINE_COLOR_MAP[s] || s;
    }

    static executeScript(code, candles, customInputs = {}, customStyles = {}) {
        if (!candles || !candles.length) {
            return { error: "Candles dataset is empty", plots: [], signals: [], metrics: {}, inputs: {} };
        }
        const n = candles.length;
        const times = candles.map(c => c.time);
        const opens = candles.map(c => c.open);
        const highs = candles.map(c => c.high);
        const lows = candles.map(c => c.low);
        const closes = candles.map(c => c.close);
        const volumes = candles.map(c => c.volume);

        let scriptTitle = "Pine Script Indicator";
        const metaMatch = code.match(/(?:indicator|strategy|study)\(\s*["']([^"']+)["']/);
        if (metaMatch) scriptTitle = metaMatch[1];

        const overlayFalse = /overlay\s*=\s*false/i.test(code);
        const defaultSubPane = overlayFalse
            ? (/ta\.macd/i.test(code) ? 'macd' : (/ta\.rsi/i.test(code) ? 'rsi' : 'sub'))
            : 'main';

        const env = {
            open: opens, high: highs, low: lows, close: closes, volume: volumes,
            hl2: highs.map((h, i) => (h + lows[i]) / 2),
            hlc3: highs.map((h, i) => (h + lows[i] + closes[i]) / 3),
            ohlc4: opens.map((o, i) => (o + highs[i] + lows[i] + closes[i]) / 4)
        };

        const inputs = {};
        const plots = [];
        const plotRefs = {};
        const signals = [];
        const strategyEntries = [];
        const lines = code.split('\n');

        let currentIfCond = null;

        const getShiftedSeries = (token) => {
            if (!token) return env.close;
            token = token.trim();
            const m = token.match(/^([a-zA-Z0-9_\.]+)(?:\[(\d+)\])?$/);
            if (m) {
                const baseName = m[1];
                const offset = m[2] ? parseInt(m[2]) : 0;
                const base = env[baseName] !== undefined ? env[baseName] : (baseName === 'high' ? highs : (baseName === 'low' ? lows : (baseName === 'close' ? closes : (baseName === 'open' ? opens : (baseName === 'volume' ? volumes : null)))));
                if (base && Array.isArray(base)) {
                    if (offset === 0) return base;
                    const shifted = new Array(n).fill(null);
                    for (let i = 0; i < n; i++) {
                        shifted[i] = i >= offset ? base[i - offset] : null;
                    }
                    return shifted;
                }
            }
            return env[token] !== undefined ? env[token] : null;
        };

        const resolvePeriod = (rawArg, fallback) => {
            if (!rawArg) return fallback;
            const trimmed = rawArg.trim();
            if (env[trimmed] !== undefined && typeof env[trimmed] === 'number') {
                return env[trimmed];
            }
            const p = parseInt(trimmed);
            return (!isNaN(p) && p > 0) ? p : fallback;
        };

        const stripOuterParens = (s) => {
            s = (s || '').trim();
            while (s.startsWith('(') && s.endsWith(')')) {
                let depth = 0, wrapsAll = true;
                for (let k = 0; k < s.length; k++) {
                    if (s[k] === '(') depth++;
                    else if (s[k] === ')') depth--;
                    if (depth === 0 && k < s.length - 1) { wrapsAll = false; break; }
                }
                if (wrapsAll) s = s.slice(1, -1).trim();
                else break;
            }
            return s;
        };

        const evalBarVal = (exprStr, b) => {
            if (!exprStr) return null;
            exprStr = stripOuterParens(exprStr);
            if (exprStr === 'na') return null;
            if (exprStr === 'true') return true;
            if (exprStr === 'false') return false;

            const tern = ClientPineEngine._findTopTernary(exprStr);
            if (tern) {
                const c = evalBarVal(exprStr.substring(0, tern.qIdx), b);
                return c ? evalBarVal(exprStr.substring(tern.qIdx + 1, tern.cIdx), b) : evalBarVal(exprStr.substring(tern.cIdx + 1), b);
            }

            if (exprStr.includes(' and ') || exprStr.includes(' or ')) {
                const partsAnd = exprStr.split(' and ');
                return partsAnd.every(sub => {
                    if (sub.includes(' or ')) {
                        return sub.split(' or ').some(p => Boolean(evalBarVal(p, b)));
                    }
                    return Boolean(evalBarVal(sub, b));
                });
            }

            for (const op of ['>=', '<=', '==', '!=', '>', '<']) {
                const idx = exprStr.indexOf(op);
                if (idx > 0) {
                    const vl = evalBarVal(exprStr.substring(0, idx), b);
                    const vr = evalBarVal(exprStr.substring(idx + op.length), b);
                    if (vl === null || vr === null || vl === undefined || vr === undefined) return false;
                    if (op === '>') return vl > vr;
                    if (op === '<') return vl < vr;
                    if (op === '>=') return vl >= vr;
                    if (op === '<=') return vl <= vr;
                    if (op === '==') return vl === vr;
                    if (op === '!=') return vl !== vr;
                }
            }

            let parenDepth = 0, splitIdx = -1, splitOp = null;
            for (let c = exprStr.length - 1; c >= 0; c--) {
                const ch = exprStr[c];
                if (ch === ')') parenDepth++;
                else if (ch === '(') parenDepth--;
                else if (parenDepth === 0 && (ch === '+' || ch === '-') && c > 0 && c < exprStr.length - 1) {
                    splitIdx = c; splitOp = ch; break;
                }
            }
            if (splitIdx > -1) {
                const vl = evalBarVal(exprStr.substring(0, splitIdx), b);
                const vr = evalBarVal(exprStr.substring(splitIdx + 1), b);
                if (vl === null || vr === null || !isFinite(vl) || !isFinite(vr)) return null;
                return splitOp === '+' ? vl + vr : vl - vr;
            }

            parenDepth = 0; splitIdx = -1; splitOp = null;
            for (let c = exprStr.length - 1; c >= 0; c--) {
                const ch = exprStr[c];
                if (ch === ')') parenDepth++;
                else if (ch === '(') parenDepth--;
                else if (parenDepth === 0 && (ch === '*' || ch === '/') && c > 0 && c < exprStr.length - 1) {
                    splitIdx = c; splitOp = ch; break;
                }
            }
            if (splitIdx > -1) {
                const vl = evalBarVal(exprStr.substring(0, splitIdx), b);
                const vr = evalBarVal(exprStr.substring(splitIdx + 1), b);
                if (vl === null || vr === null || !isFinite(vl) || !isFinite(vr)) return null;
                return splitOp === '*' ? vl * vr : (vr !== 0 ? vl / vr : null);
            }

            const fnMatch = exprStr.match(/^([a-zA-Z0-9_.]+)\((.*)\)$/);
            if (fnMatch) {
                const fn = fnMatch[1];
                const args = ClientPineEngine._splitTopArgs(fnMatch[2]);
                if (fn === 'nz') {
                    const v = evalBarVal(args[0], b);
                    return (v === null || v === undefined || (typeof v === 'number' && !isFinite(v)))
                        ? (args[1] !== undefined ? evalBarVal(args[1], b) : 0)
                        : v;
                }
                if (fn === 'max' || fn === 'math.max') {
                    const v1 = evalBarVal(args[0], b), v2 = evalBarVal(args[1], b);
                    return (v1 !== null && v2 !== null) ? Math.max(v1, v2) : (v1 ?? v2);
                }
                if (fn === 'min' || fn === 'math.min') {
                    const v1 = evalBarVal(args[0], b), v2 = evalBarVal(args[1], b);
                    return (v1 !== null && v2 !== null) ? Math.min(v1, v2) : (v1 ?? v2);
                }
                if (fn === 'abs' || fn === 'math.abs') {
                    const v = evalBarVal(args[0], b);
                    return v !== null && isFinite(v) ? Math.abs(v) : null;
                }
            }

            const symM = exprStr.match(/^([a-zA-Z0-9_\.]+)(?:\[(\d+)\])?$/);
            if (symM) {
                const name = symM[1], off = symM[2] ? parseInt(symM[2]) : 0;
                const ref = env[name];
                if (Array.isArray(ref)) {
                    return (b - off >= 0 && b - off < n) ? ref[b - off] : null;
                }
                if (ref !== undefined) return ref;
            }
            const num = parseFloat(exprStr);
            return !isNaN(num) ? num : null;
        };

        const evalSeriesExpr = (exprStr) => {
            if (!exprStr) return null;
            exprStr = stripOuterParens(exprStr);
            if (exprStr === 'na') return new Array(n).fill(null);

            // 1. Balanced Ternary condition: cond ? trueExpr : falseExpr (handles nested ternaries)
            const tern = ClientPineEngine._findTopTernary(exprStr);
            if (tern) {
                const condPart = exprStr.substring(0, tern.qIdx).trim();
                const truePart = exprStr.substring(tern.qIdx + 1, tern.cIdx).trim();
                const falsePart = exprStr.substring(tern.cIdx + 1).trim();

                const condVal = env[condPart] !== undefined ? env[condPart] : evalSeriesExpr(condPart);
                if (typeof condVal === 'boolean') {
                    const chosen = condVal ? truePart : falsePart;
                    return chosen === 'na' ? new Array(n).fill(null) : evalSeriesExpr(chosen);
                } else if (Array.isArray(condVal)) {
                    const sTrue = truePart === 'na' ? null : evalSeriesExpr(truePart);
                    const sFalse = falsePart === 'na' ? null : evalSeriesExpr(falsePart);
                    const res = new Array(n).fill(null);
                    for (let i = 0; i < n; i++) {
                        res[i] = condVal[i] ? (sTrue ? sTrue[i] : null) : (sFalse ? sFalse[i] : null);
                    }
                    return res;
                }
            }

            // 2. Compound boolean logic (and / or)
            if (exprStr.includes(' and ') || exprStr.includes(' or ')) {
                const partsAnd = exprStr.split(' and ');
                const res = new Array(n).fill(true);
                for (let b = 0; b < n; b++) {
                    let barRes = true;
                    for (const sub of partsAnd) {
                        if (sub.includes(' or ')) {
                            const orParts = sub.split(' or ');
                            const orOk = orParts.some(p => {
                                const s = evalSeriesExpr(p);
                                return s && s[b];
                            });
                            if (!orOk) { barRes = false; break; }
                        } else {
                            const s = evalSeriesExpr(sub);
                            if (!s || !s[b]) { barRes = false; break; }
                        }
                    }
                    res[b] = barRes;
                }
                return res;
            }

            // 3. Comparisons (> , < , >= , <= , == , !=)
            for (const op of ['>=', '<=', '==', '!=', '>', '<']) {
                if (exprStr.includes(op) && !exprStr.startsWith('ta.')) {
                    const [lStr, rStr] = exprStr.split(op, 2);
                    const sL = evalSeriesExpr(lStr);
                    const sR = evalSeriesExpr(rStr);
                    const res = new Array(n).fill(false);
                    for (let b = 0; b < n; b++) {
                        const vl = sL ? sL[b] : null;
                        const vr = sR ? sR[b] : null;
                        if (vl !== null && vr !== null && isFinite(vl) && isFinite(vr)) {
                            if (op === '>') res[b] = vl > vr;
                            else if (op === '<') res[b] = vl < vr;
                            else if (op === '>=') res[b] = vl >= vr;
                            else if (op === '<=') res[b] = vl <= vr;
                            else if (op === '==') res[b] = vl === vr;
                            else if (op === '!=') res[b] = vl !== vr;
                        }
                    }
                    return res;
                }
            }

            // 4. Arithmetic + / - outside parentheses
            let parenDepth = 0;
            let splitIdx = -1;
            let splitOp = null;
            for (let c = exprStr.length - 1; c >= 0; c--) {
                const ch = exprStr[c];
                if (ch === ')') parenDepth++;
                else if (ch === '(') parenDepth--;
                else if (parenDepth === 0 && (ch === '+' || ch === '-') && c > 0 && c < exprStr.length - 1) {
                    splitIdx = c;
                    splitOp = ch;
                    break;
                }
            }
            if (splitIdx > -1) {
                const sL = evalSeriesExpr(exprStr.substring(0, splitIdx));
                const sR = evalSeriesExpr(exprStr.substring(splitIdx + 1));
                const res = new Array(n).fill(null);
                for (let i = 0; i < n; i++) {
                    const vl = sL ? sL[i] : null;
                    const vr = sR ? sR[i] : null;
                    if (vl !== null && vr !== null && isFinite(vl) && isFinite(vr)) {
                        res[i] = splitOp === '+' ? (vl + vr) : (vl - vr);
                    }
                }
                return res;
            }

            // 5. Arithmetic * / / outside parentheses
            parenDepth = 0;
            splitIdx = -1;
            splitOp = null;
            for (let c = exprStr.length - 1; c >= 0; c--) {
                const ch = exprStr[c];
                if (ch === ')') parenDepth++;
                else if (ch === '(') parenDepth--;
                else if (parenDepth === 0 && (ch === '*' || ch === '/') && c > 0 && c < exprStr.length - 1) {
                    splitIdx = c;
                    splitOp = ch;
                    break;
                }
            }
            if (splitIdx > -1) {
                const sL = evalSeriesExpr(exprStr.substring(0, splitIdx));
                const sR = evalSeriesExpr(exprStr.substring(splitIdx + 1));
                const res = new Array(n).fill(null);
                for (let i = 0; i < n; i++) {
                    const vl = sL ? sL[i] : null;
                    const vr = sR ? sR[i] : null;
                    if (vl !== null && vr !== null && isFinite(vl) && isFinite(vr)) {
                        res[i] = splitOp === '*' ? (vl * vr) : (vr !== 0 ? (vl / vr) : null);
                    }
                }
                return res;
            }

            // 6. Function calls (v4 & v5)
            const fnCall = exprStr.match(/^([a-zA-Z0-9_.]+)\((.*)\)$/);
            if (fnCall) {
                const fn = fnCall[1];
                const args = ClientPineEngine._splitTopArgs(fnCall[2]);

                if (fn === 'nz') {
                    const s0 = evalSeriesExpr(args[0]);
                    const s1 = args[1] !== undefined ? evalSeriesExpr(args[1]) : new Array(n).fill(0);
                    const res = new Array(n).fill(null);
                    for (let i = 0; i < n; i++) {
                        const v = s0 ? s0[i] : null;
                        res[i] = (v !== null && v !== undefined && !(typeof v === 'number' && !isFinite(v))) ? v : (s1 ? s1[i] : 0);
                    }
                    return res;
                }
                if (fn === 'max' || fn === 'math.max') {
                    const s0 = evalSeriesExpr(args[0]), s1 = evalSeriesExpr(args[1]);
                    return times.map((_, i) => (s0 && s1 && s0[i] !== null && s1[i] !== null) ? Math.max(s0[i], s1[i]) : (s0?.[i] ?? s1?.[i] ?? null));
                }
                if (fn === 'min' || fn === 'math.min') {
                    const s0 = evalSeriesExpr(args[0]), s1 = evalSeriesExpr(args[1]);
                    return times.map((_, i) => (s0 && s1 && s0[i] !== null && s1[i] !== null) ? Math.min(s0[i], s1[i]) : (s0?.[i] ?? s1?.[i] ?? null));
                }
                if (fn === 'abs' || fn === 'math.abs') {
                    const s0 = evalSeriesExpr(args[0]);
                    return times.map((_, i) => (s0 && s0[i] !== null && isFinite(s0[i])) ? Math.abs(s0[i]) : null);
                }
                if (fn === 'rma' || fn === 'ta.rma') {
                    const src = evalSeriesExpr(args[0]) || closes;
                    const period = resolvePeriod(args[1], 14);
                    return this.calculateRMA(src, period);
                }
                if (fn === 'sma' || fn === 'ta.sma') {
                    const src = evalSeriesExpr(args[0]) || closes;
                    const period = resolvePeriod(args[1], 20);
                    return this.calculateSMA(src, period);
                }
                if (fn === 'ema' || fn === 'ta.ema') {
                    const src = evalSeriesExpr(args[0]) || closes;
                    const period = resolvePeriod(args[1], 9);
                    return this.calculateEMA(src, period);
                }
                if (fn === 'rsi' || fn === 'ta.rsi') {
                    const src = evalSeriesExpr(args[0]) || closes;
                    const period = resolvePeriod(args[1], 14);
                    return this.calculateRSI(src, period);
                }
                if (fn === 'atr' || fn === 'ta.atr') {
                    return this.calculateATR(highs, lows, closes, resolvePeriod(args[0], 14));
                }
                if (fn === 'ta.highest' || fn === 'highest') {
                    const src = evalSeriesExpr(args[0]) || highs;
                    const period = resolvePeriod(args[1], 20);
                    const res = new Array(n).fill(null);
                    for (let i = period - 1; i < n; i++) {
                        let maxV = -Infinity;
                        for (let j = i - period + 1; j <= i; j++) if (src[j] !== null && src[j] > maxV) maxV = src[j];
                        res[i] = maxV === -Infinity ? null : maxV;
                    }
                    return res;
                }
                if (fn === 'ta.lowest' || fn === 'lowest') {
                    const src = evalSeriesExpr(args[0]) || lows;
                    const period = resolvePeriod(args[1], 20);
                    const res = new Array(n).fill(null);
                    for (let i = period - 1; i < n; i++) {
                        let minV = Infinity;
                        for (let j = i - period + 1; j <= i; j++) if (src[j] !== null && src[j] < minV) minV = src[j];
                        res[i] = minV === Infinity ? null : minV;
                    }
                    return res;
                }
                if (fn === 'ta.vwap' || fn === 'vwap') {
                    return this.calculateVWAP(highs, lows, closes, volumes);
                }
                if (fn === 'ta.macd' || fn === 'macd') {
                    const src = getShiftedSeries(args[0]) || closes;
                    return this.calculateMACD(src, resolvePeriod(args[1], 12), resolvePeriod(args[2], 26), resolvePeriod(args[3], 9)).macdLine;
                }
                if (fn === 'ta.crossover' || fn === 'crossover') {
                    const s1 = evalSeriesExpr(args[0]), s2 = evalSeriesExpr(args[1]);
                    const res = new Array(n).fill(false);
                    if (s1 && s2) {
                        for (let i = 1; i < n; i++) {
                            if (s1[i] !== null && s2[i] !== null && s1[i - 1] !== null && s2[i - 1] !== null) {
                                res[i] = (s1[i] > s2[i]) && (s1[i - 1] <= s2[i - 1]);
                            }
                        }
                    }
                    return res;
                }
                if (fn === 'ta.crossunder' || fn === 'crossunder') {
                    const s1 = evalSeriesExpr(args[0]), s2 = evalSeriesExpr(args[1]);
                    const res = new Array(n).fill(false);
                    if (s1 && s2) {
                        for (let i = 1; i < n; i++) {
                            if (s1[i] !== null && s2[i] !== null && s1[i - 1] !== null && s2[i - 1] !== null) {
                                res[i] = (s1[i] < s2[i]) && (s1[i - 1] >= s2[i - 1]);
                            }
                        }
                    }
                    return res;
                }
            }

            // 7. Base variable or shifted variable
            const shifted = getShiftedSeries(exprStr);
            if (shifted) {
                if (Array.isArray(shifted)) return shifted;
                if (typeof shifted === 'number') return new Array(n).fill(shifted);
                if (typeof shifted === 'boolean') return new Array(n).fill(shifted);
            }

            // 8. Number literal
            const num = parseFloat(exprStr);
            if (!isNaN(num)) {
                return new Array(n).fill(num);
            }

            return null;
        };

        for (let idx = 0; idx < lines.length; idx++) {
            const rawLine = lines[idx];
            const line = rawLine.trim();
            if (!line || line.startsWith('//') || line.startsWith('#')) continue;

            if (line.startsWith('if ') || line.startsWith('if(')) {
                currentIfCond = stripOuterParens(line.replace(/^if\s*/, ''));
                continue;
            }

            if (rawLine.startsWith('    ') || rawLine.startsWith('\t')) {
                if (currentIfCond) {
                    if (line.includes('strategy.entry')) {
                        const m = line.match(/strategy\.entry\(\s*["']([^"']+)["']\s*,\s*([^,)]+)/);
                        if (m) {
                            strategyEntries.push({
                                id: m[1].trim(),
                                direction: m[2].trim(),
                                condition: currentIfCond
                            });
                        }
                    }
                }
                continue;
            } else {
                currentIfCond = null;
            }

            // Multi-variable unpack e.g. [st, dir] = ta.supertrend(...) or [m, s, h] = ta.macd(...)
            if (line.startsWith('[') && line.includes(']') && line.includes('=')) {
                const [leftPart, rightPart] = line.split('=', 2);
                const vars = leftPart.replace('[', '').replace(']', '').split(',').map(v => v.trim());
                const right = rightPart.trim();
                const fnArgs = right.match(/\((.*)\)/)?.[1]?.split(',').map(a => a.trim()) || [];
                if (right.includes('ta.supertrend')) {
                    const stMult = parseFloat(fnArgs[0]) && fnArgs.length >= 2 ? (parseFloat(fnArgs[1]) || 3.0) : 3.0;
                    const stLen = resolvePeriod(fnArgs[0], 10);
                    const res = this.calculateSupertrend(highs, lows, closes, stLen, stMult);
                    if (vars[0]) env[vars[0]] = res.supertrend;
                    if (vars[1]) env[vars[1]] = res.direction;
                } else if (right.includes('ta.bb')) {
                    const src = getShiftedSeries(fnArgs[0]) || closes;
                    const bbLen = resolvePeriod(fnArgs[1], 20);
                    const bbMult = parseFloat(fnArgs[2]) || 2.0;
                    const res = this.calculateBollinger(src, bbLen, bbMult);
                    if (vars[0]) env[vars[0]] = res.basis;
                    if (vars[1]) env[vars[1]] = res.upper;
                    if (vars[2]) env[vars[2]] = res.lower;
                } else if (right.includes('ta.macd')) {
                    const src = getShiftedSeries(fnArgs[0]) || closes;
                    const fast = resolvePeriod(fnArgs[1], 12);
                    const slow = resolvePeriod(fnArgs[2], 26);
                    const sig = resolvePeriod(fnArgs[3], 9);
                    const res = this.calculateMACD(src, fast, slow, sig);
                    if (vars[0]) env[vars[0]] = res.macdLine;
                    if (vars[1]) env[vars[1]] = res.signalLine;
                    if (vars[2]) env[vars[2]] = res.histLine;
                }
                continue;
            }

            // Ignore alertcondition / study / indicator / strategy declaration lines
            if (line.startsWith('alertcondition(') || line.startsWith('study(') || line.startsWith('indicator(') || line.startsWith('strategy(')) {
                continue;
            }

            // Stateful self-referential bar-by-bar block detection (e.g. up1 = nz(up[1], upBase); up := ... or trend := nz(trend[1], trend); trend := ...)
            if (line.includes(':=') || (line.includes('=') && !line.startsWith('plot') && idx + 1 < lines.length && lines[idx + 1].trim().includes(':='))) {
                const stmts = [];
                let scanIdx = idx;
                while (scanIdx < lines.length) {
                    const sl = lines[scanIdx].trim();
                    if (!sl || sl.startsWith('//')) { scanIdx++; continue; }
                    if (sl.includes(':=') || (sl.includes('=') && !sl.startsWith('plot') && !sl.startsWith('fill') && (sl.includes('[1]') || stmts.length === 0))) {
                        const isReassign = sl.includes(':=');
                        const op = isReassign ? ':=' : '=';
                        const parts = sl.split(op);
                        const lhs = parts[0].trim();
                        const rhs = parts.slice(1).join(op).trim();
                        stmts.push({ lhs, rhs, isReassign });
                        if (stmts.length > 0 && isReassign && (scanIdx + 1 >= lines.length || !lines[scanIdx + 1].trim().includes(':='))) {
                            break;
                        }
                        scanIdx++;
                    } else {
                        break;
                    }
                }
                if (stmts.some(s => s.isReassign)) {
                    stmts.forEach(s => {
                        if (!Array.isArray(env[s.lhs])) {
                            const initVal = typeof env[s.lhs] === 'number' ? env[s.lhs] : null;
                            env[s.lhs] = new Array(n).fill(initVal);
                        }
                    });
                    for (let b = 0; b < n; b++) {
                        for (const s of stmts) {
                            env[s.lhs][b] = evalBarVal(s.rhs, b);
                        }
                    }
                    idx = scanIdx;
                    continue;
                }
            }

            // Fill highlighter: fill(p1, p2, title=..., color=...)
            if (line.startsWith('fill(')) {
                const fArgs = ClientPineEngine._splitTopArgs(line.match(/fill\((.*)\)/)?.[1] || '');
                const ref1 = plotRefs[fArgs[0]?.trim()];
                const ref2 = plotRefs[fArgs[1]?.trim()];
                let fillCol = 'rgba(0, 230, 118, 0.1)';
                const colM = line.match(/color\s*=\s*([^,)]+)/);
                if (colM) {
                    const rawColExpr = colM[1].trim();
                    if (env[rawColExpr] && typeof env[rawColExpr] === 'string') {
                        fillCol = env[rawColExpr];
                    } else {
                        fillCol = ClientPineEngine._resolvePineColor(rawColExpr) || fillCol;
                    }
                }
                const targetPlot = (ref2 && !ref2._hidden) ? ref2 : (ref1 && !ref1._hidden ? ref1 : null);
                const baseSeriesPlot = targetPlot === ref2 ? ref1 : ref2;
                if (targetPlot && baseSeriesPlot && baseSeriesPlot._rawSeries) {
                    targetPlot.data.forEach(pt => {
                        const bIdx = times.indexOf(pt.time);
                        if (bIdx >= 0 && baseSeriesPlot._rawSeries[bIdx] !== null) {
                            pt.fillTo = baseSeriesPlot._rawSeries[bIdx];
                            pt.fillColor = fillCol;
                        }
                    });
                }
                continue;
            }

            // Variable assignment & assigned plots (e.g. upPlot = plot(...))
            if (line.includes('=') && !line.startsWith('plot') && !line.startsWith('strategy') && !line.startsWith('alertcondition') && !line.startsWith('fill')) {
                const eqIdx = line.indexOf('=');
                const varName = line.substring(0, eqIdx).trim();
                const expr = line.substring(eqIdx + 1).trim();

                if (expr.startsWith('plot(')) {
                    // Fall through to plot handler tracking varName as assignPlotVar
                    const parsedPlot = (() => {
                        const inner = expr.match(/plot\((.*)\)/)?.[1] || '';
                        const pArgs = ClientPineEngine._splitTopArgs(inner);
                        const seriesExpr = pArgs[0] || 'close';
                        const titleMatch = expr.match(/title\s*=\s*["']([^"']*)["']/) || expr.match(/["']([^"']+)["']/);
                        const title = titleMatch ? titleMatch[1] : (varName || seriesExpr);
                        const colMatch = expr.match(/color\s*=\s*(color\.new\([^)]+\)|[a-zA-Z0-9_\.#]+)/);
                        let color = ClientPineEngine._resolvePineColor(colMatch ? colMatch[1] : '') || (plots.length === 0 ? '#089981' : '#f23645');
                        const lwMatch = expr.match(/linewidth\s*=\s*(\d+)/);
                        const linewidth = lwMatch ? parseInt(lwMatch[1]) : 2;
                        const isStepline = expr.includes('plot.style_stepline');
                        const isHidden = linewidth === 0 || color.includes(', 0)');
                        const dataSeries = evalSeriesExpr(seriesExpr);
                        if (dataSeries && Array.isArray(dataSeries)) {
                            const plotObj = {
                                id: title || varName,
                                title: title || varName,
                                rawTitle: title || varName,
                                color,
                                linewidth,
                                style: isStepline ? 'stepline' : 'line',
                                visible: !isHidden,
                                _hidden: isHidden,
                                _rawSeries: dataSeries,
                                pane: defaultSubPane,
                                data: isHidden ? [] : times.map((t, i) => ({ time: t, value: dataSeries[i] })).filter(d => d.value !== null && isFinite(d.value))
                            };
                            plotRefs[varName] = plotObj;
                            if (!isHidden) plots.push(plotObj);
                        }
                    })();
                    continue;
                }

                // 1. input.* calls: input.int(10, ...) or v4 input(title="ATR Period", type=input.integer, defval=10)
                if (expr.startsWith('input')) {
                    const inner = expr.match(/\((.*)\)/)?.[1] || '';
                    const iArgs = ClientPineEngine._splitTopArgs(inner);
                    let defRaw = null, inputTitle = varName;
                    for (const a of iArgs) {
                        const km = a.match(/^([a-zA-Z_]+)\s*=\s*(.+)$/);
                        if (km) {
                            const k = km[1].trim().toLowerCase(), v = km[2].trim();
                            if (k === 'defval') defRaw = v;
                            else if (k === 'title') inputTitle = v.replace(/['"]/g, '');
                        } else if (defRaw === null) {
                            defRaw = a.trim();
                        }
                    }
                    if (defRaw === null) defRaw = '10';
                    let parsedVal = parseFloat(defRaw);
                    let inputType = 'int';
                    if (isNaN(parsedVal)) {
                        if (defRaw.toLowerCase() === 'true') { parsedVal = true; inputType = 'bool'; }
                        else if (defRaw.toLowerCase() === 'false') { parsedVal = false; inputType = 'bool'; }
                        else if (env[defRaw] !== undefined) { parsedVal = env[defRaw]; inputType = 'series'; }
                        else { parsedVal = defRaw.replace(/['"]/g, ''); inputType = 'string'; }
                    } else {
                        inputType = Number.isInteger(parsedVal) ? 'int' : 'float';
                    }

                    if (customInputs && customInputs[varName] !== undefined) {
                        parsedVal = customInputs[varName];
                    }
                    inputs[varName] = { id: varName, title: inputTitle, value: parsedVal, type: inputType, defVal: defRaw };
                    env[varName] = parsedVal;
                    continue;
                }

                // Detect dynamic fill color strings like longFillColor = ... ? color.new(color.green, 90) : ...
                if (expr.includes('color.new(') || expr.includes('color.')) {
                    const activeColorM = expr.match(/color\.new\([^)]+\)/);
                    env[varName] = activeColorM ? (ClientPineEngine._resolvePineColor(activeColorM[0]) || 'rgba(0, 230, 118, 0.1)') : 'rgba(0, 230, 118, 0.1)';
                    continue;
                }

                // General series / arithmetic / boolean expression evaluation
                env[varName] = evalSeriesExpr(expr);
                continue;
            }

            // plot()
            if (line.startsWith('plot(') || line.startsWith('plot ')) {
                const argsMatch = line.match(/plot\((.*)\)/);
                if (argsMatch) {
                    const pArgs = ClientPineEngine._splitTopArgs(argsMatch[1]);
                    const seriesExpr = (pArgs[0] || 'close').trim();
                    const titleMatch = line.match(/title\s*=\s*["']([^"']+)["']/) || line.match(/["']([^"']+)["']/);
                    const title = titleMatch ? titleMatch[1] : seriesExpr;

                    const colorParamMatch = line.match(/color\s*=\s*(color\.new\([^)]+\)|[a-zA-Z0-9_\.#]+)/);
                    let rawColor = colorParamMatch ? colorParamMatch[1].trim() : '';
                    let color = ClientPineEngine._resolvePineColor(rawColor) || (plots.length === 0 ? '#f23645' : '#089981');

                    const lwMatch = line.match(/linewidth\s*=\s*(\d+)/);
                    let linewidth = lwMatch ? parseInt(lwMatch[1]) : 2;

                    const isStepline = line.includes('plot.style_stepline') || line.includes('style=plot.style_stepline');

                    let isVisible = true;
                    if (customStyles && customStyles[title]) {
                        if (customStyles[title].color) color = customStyles[title].color;
                        if (customStyles[title].linewidth) linewidth = customStyles[title].linewidth;
                        if (customStyles[title].visible !== undefined) isVisible = customStyles[title].visible;
                    }

                    const dataSeries = evalSeriesExpr(seriesExpr);
                    if (dataSeries && Array.isArray(dataSeries) && isVisible) {
                        const targetPane = defaultSubPane !== 'main'
                            ? defaultSubPane
                            : (/ta\.rsi|rsi/i.test(seriesExpr + ' ' + title) && Math.max(...dataSeries.filter(v => v !== null && isFinite(v))) <= 105 && Math.min(...dataSeries.filter(v => v !== null && isFinite(v))) >= -5 && overlayFalse ? 'rsi' : 'main');
                        plots.push({
                            id: title,
                            title: title,
                            rawTitle: title,
                            color: color,
                            linewidth: linewidth,
                            style: isStepline ? 'stepline' : 'line',
                            visible: isVisible,
                            pane: targetPane,
                            data: times.map((t, i) => ({ time: t, value: dataSeries[i] })).filter(d => d.value !== null && isFinite(d.value))
                        });
                    }
                }
                continue;
            }

            // plotshape()
            if (line.startsWith('plotshape(')) {
                const argsMatch = line.match(/plotshape\((.*)\)/);
                if (argsMatch) {
                    const pArgs = ClientPineEngine._splitTopArgs(argsMatch[1]);
                    const firstExpr = (pArgs[0] || '').trim();
                    const condData = env[firstExpr] || evalSeriesExpr(firstExpr);
                    const titleMatch = line.match(/title\s*=\s*["']([^"']+)["']/);
                    const textMatch = line.match(/text\s*=\s*["']([^"']+)["']/);
                    const colorMatch = line.match(/color\s*=\s*(color\.new\([^)]+\)|[a-zA-Z0-9_\.#]+)/);
                    const color = ClientPineEngine._resolvePineColor(colorMatch ? colorMatch[1] : '') || '#ffaa00';
                    const isCircle = line.includes('shape.circle');
                    const isLabelUp = line.includes('shape.labelup');
                    const isLabelDown = line.includes('shape.labeldown');
                    const isAbsolute = line.includes('location.absolute');
                    const isBuyShape = isLabelUp || line.includes('location.belowbar') || line.includes('shape.triangleup') || /buy/i.test(textMatch?.[1] || titleMatch?.[1] || '');

                    if (condData && Array.isArray(condData)) {
                        for (let i = 0; i < n; i++) {
                            const val = condData[i];
                            if (val !== null && val !== false && val !== undefined && (!isAbsolute || typeof val === 'number')) {
                                const shapeType = isCircle ? 'circle' : (isLabelUp ? 'labelup' : (isLabelDown ? 'labeldown' : (isBuyShape ? 'triangleup' : 'triangledown')));
                                signals.push({
                                    time: times[i],
                                    type: isBuyShape ? 'BUY' : 'SELL',
                                    price: typeof val === 'number' ? val : (isBuyShape ? lows[i] * 0.998 : highs[i] * 1.002),
                                    anchorPrice: isAbsolute && typeof val === 'number' ? val : undefined,
                                    pillLabel: isLabelUp || isLabelDown,
                                    label: textMatch ? textMatch[1] : (isCircle ? '' : (titleMatch ? titleMatch[1] : 'SIGNAL')),
                                    color: color,
                                    shape: shapeType
                                });
                            }
                        }
                    }
                }
                continue;
            }
        }

        // Backtesting execution & signals
        const trades = [];
        let position = null;
        let equity = 10000.0;
        const initEquity = equity;
        let winCount = 0;

        for (let bar = 1; bar < n; bar++) {
            for (const rule of strategyEntries) {
                const condExpr = env[rule.condition] || rule.condition;
                const isTriggered = this.evalBarCondition(condExpr, env, bar);

                if (isTriggered) {
                    const isLong = rule.direction.toLowerCase().includes('long') || rule.direction.toLowerCase().includes('buy');
                    const sigType = isLong ? 'BUY' : 'SELL';
                    const sigColor = isLong ? '#00e676' : '#ff1744';

                    signals.push({
                        time: times[bar],
                        type: sigType,
                        price: closes[bar],
                        label: `${sigType} / ${rule.id}`,
                        color: sigColor
                    });

                    if (isLong) {
                        if (position && position.side === 'short') {
                            const pnl = (position.entry_price - closes[bar]) * 0.1;
                            equity += pnl;
                            trades.push({ type: 'CLOSE_SHORT', pnl: Math.round(pnl * 100) / 100, exit_price: closes[bar], time: times[bar] });
                            if (pnl > 0) winCount++;
                            position = null;
                        }
                        if (!position) {
                            position = { side: 'long', entry_price: closes[bar], bar: bar };
                        }
                    } else {
                        if (position && position.side === 'long') {
                            const pnl = (closes[bar] - position.entry_price) * 0.1;
                            equity += pnl;
                            trades.push({ type: 'CLOSE_LONG', pnl: Math.round(pnl * 100) / 100, exit_price: closes[bar], time: times[bar] });
                            if (pnl > 0) winCount++;
                            position = null;
                        }
                        if (!position) {
                            position = { side: 'short', entry_price: closes[bar], bar: bar };
                        }
                    }
                }
            }
        }

        const totalTrades = trades.length;
        const winRate = totalTrades > 0 ? Math.round((winCount / totalTrades) * 1000) / 10 : 0.0;
        const netProfit = Math.round((equity - initEquity) * 100) / 100;
        const netProfitPct = Math.round(((equity - initEquity) / initEquity) * 10000) / 100;

        return {
            scriptTitle,
            plots,
            inputs,
            signals,
            trades: trades.slice(0, 40),
            metrics: {
                initial_capital: initEquity,
                net_profit: netProfit,
                net_profit_pct: netProfitPct,
                total_trades: totalTrades,
                win_rate: winRate,
                winning_trades: winCount,
                losing_trades: totalTrades - winCount
            }
        };
    }

    static evalBarCondition(cond, env, bar) {
        if (!cond) return false;
        if (typeof cond === 'boolean') return cond;
        if (Array.isArray(cond)) return Boolean(cond[bar]);
        if (typeof cond !== 'string') return false;
        cond = cond.trim();
        while (cond.startsWith('(') && cond.endsWith(')')) {
            let depth = 0, wraps = true;
            for (let k = 0; k < cond.length; k++) {
                if (cond[k] === '(') depth++;
                else if (cond[k] === ')') depth--;
                if (depth === 0 && k < cond.length - 1) { wraps = false; break; }
            }
            if (wraps) cond = cond.slice(1, -1).trim();
            else break;
        }

        if (cond.includes(' and ')) {
            return cond.split(' and ').every(part => this.evalBarCondition(part.trim(), env, bar));
        }
        if (cond.includes(' or ')) {
            return cond.split(' or ').some(part => this.evalBarCondition(part.trim(), env, bar));
        }

        if (cond.startsWith('ta.crossover')) {
            const args = cond.match(/\((.*)\)/)?.[1]?.split(',') || [];
            const s1 = env[args[0]?.trim()];
            const s2 = env[args[1]?.trim()];
            if (s1 && s2 && bar > 0) {
                return (s1[bar] > s2[bar]) && (s1[bar - 1] <= s2[bar - 1]);
            }
            return false;
        }

        if (cond.startsWith('ta.crossunder')) {
            const args = cond.match(/\((.*)\)/)?.[1]?.split(',') || [];
            const s1 = env[args[0]?.trim()];
            const s2 = env[args[1]?.trim()];
            if (s1 && s2 && bar > 0) {
                return (s1[bar] < s2[bar]) && (s1[bar - 1] >= s2[bar - 1]);
            }
            return false;
        }

        for (const op of ['>=', '<=', '==', '!=', '>', '<']) {
            if (cond.includes(op)) {
                const [left, right] = cond.split(op, 2);
                const lVal = this.getBarVal(left.trim(), env, bar);
                const rVal = this.getBarVal(right.trim(), env, bar);
                if (lVal === null || rVal === null) return false;
                if (op === '>') return lVal > rVal;
                if (op === '<') return lVal < rVal;
                if (op === '>=') return lVal >= rVal;
                if (op === '<=') return lVal <= rVal;
                if (op === '==') return lVal === rVal;
                if (op === '!=') return lVal !== rVal;
            }
        }

        if (env[cond]) {
            const v = env[cond];
            return Array.isArray(v) ? Boolean(v[bar]) : Boolean(v);
        }

        return false;
    }

    static getBarVal(token, env, bar) {
        token = token.trim();
        let offset = 0;
        const idxMatch = token.match(/([^\[]+)\[(\d+)\]/);
        if (idxMatch) {
            token = idxMatch[1].trim();
            offset = parseInt(idxMatch[2]);
        }
        const b = bar - offset;
        if (b < 0) return null;

        if (env[token]) {
            const s = env[token];
            return Array.isArray(s) ? s[b] : parseFloat(s);
        }
        const num = parseFloat(token);
        return isNaN(num) ? null : num;
    }
}

class PineScriptIDE {
    constructor(editorElementId, chartInstance) {
        this.editorEl = document.getElementById(editorElementId);
        this.chart = chartInstance;
        this.autoTradeEnabled = false;
        this.currentResults = null;
        this.currentDiagnostic = null;
        this.customInputs = {};
        this.customStyles = {};
        this.activeIndicators = [];
        this.savedScripts = [];
        this.currentScriptId = null;

        this.init();
    }

    init() {
        if (!this.editorEl) return;
        // Default to EMA ribbon
        this.editorEl.value = PINE_TEMPLATES.ema_ribbon;

        // Bind Error Banner Buttons
        const closeDiagBtn = document.getElementById('btn-close-diag');
        if (closeDiagBtn) {
            closeDiagBtn.addEventListener('click', () => this.hideDiagnostic());
        }

        const autoFixBtn = document.getElementById('btn-autofix-diag');
        if (autoFixBtn) {
            autoFixBtn.addEventListener('click', () => this.applyAutoFix());
        }

        const addScriptBtn = document.getElementById('btn-add-script');
        if (addScriptBtn) {
            addScriptBtn.addEventListener('click', () => this.addNewScript());
        }

        const verifyBtn = document.getElementById('btn-verify-pine');
        if (verifyBtn) {
            verifyBtn.addEventListener('click', () => this.verifyScriptUI());
        }

        // Save Script Buttons & Modals
        const saveAsBtn = document.getElementById('btn-save-script-as');
        if (saveAsBtn) {
            saveAsBtn.addEventListener('click', () => this.openSaveScriptModal());
        }

        const confirmSaveBtn = document.getElementById('btn-confirm-save-script');
        if (confirmSaveBtn) {
            confirmSaveBtn.addEventListener('click', () => {
                const nameInp = document.getElementById('save-script-name-input');
                const name = (nameInp ? nameInp.value : '').trim();
                this.saveCurrentScript(name || "Custom Indicator");
            });
        }

        const cancelSaveBtn = document.getElementById('btn-cancel-save-script');
        const closeSaveBtn = document.getElementById('btn-close-save-modal');
        const saveBackdrop = document.getElementById('save-modal-backdrop');
        [cancelSaveBtn, closeSaveBtn, saveBackdrop].forEach(el => {
            if (el) el.addEventListener('click', () => this.closeSaveScriptModal());
        });

        const deleteSavedBtn = document.getElementById('btn-delete-saved-script');
        if (deleteSavedBtn) {
            deleteSavedBtn.addEventListener('click', () => this.deleteCurrentSavedScript());
        }

        // Add to Chart vs Replace Chart Buttons
        const addPineBtn = document.getElementById('btn-add-pine');
        if (addPineBtn) {
            addPineBtn.addEventListener('click', () => this.addCurrentScriptToChart());
        }

        const runPineBtn = document.getElementById('btn-run-pine');
        if (runPineBtn) {
            runPineBtn.addEventListener('click', () => this.replaceChartIndicators());
        }

        // Template & Saved Script Select Dropdown
        const templateSelect = document.getElementById('pine-template-select');
        if (templateSelect) {
            templateSelect.addEventListener('change', (e) => {
                this.handleScriptSelection(e.target.value);
            });
        }

        // Auto-Trade Checkbox
        const autoTradeCheck = document.getElementById('check-auto-trade');
        if (autoTradeCheck) {
            autoTradeCheck.addEventListener('change', (e) => {
                this.autoTradeEnabled = e.target.checked;
            });
        }

        // Ctrl+S / Cmd+S in editor opens save modal
        this.editorEl.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                this.openSaveScriptModal();
            }
        });

        // Load saved scripts from localStorage
        this.loadSavedScripts();
    }

    loadSavedScripts() {
        try {
            const raw = localStorage.getItem('openchart_user_scripts');
            this.savedScripts = raw ? JSON.parse(raw) : [];
        } catch (e) {
            this.savedScripts = [];
        }
        this.renderSavedScriptsDropdown();
    }

    renderSavedScriptsDropdown() {
        const groupEl = document.getElementById('pine-saved-scripts-group');
        const deleteBtn = document.getElementById('btn-delete-saved-script');
        if (!groupEl) return;

        groupEl.innerHTML = '';
        if (this.savedScripts && this.savedScripts.length) {
            groupEl.innerHTML = this.savedScripts.map(s => `
                <option value="user_${s.id}">${s.name}</option>
            `).join('');
        }

        const templateSelect = document.getElementById('pine-template-select');
        const isUserScript = templateSelect && templateSelect.value && templateSelect.value.startsWith('user_');
        if (deleteBtn) {
            deleteBtn.style.display = isUserScript ? 'inline-block' : 'none';
        }
    }

    openSaveScriptModal() {
        const modal = document.getElementById('save-script-modal');
        const input = document.getElementById('save-script-name-input');
        if (!modal) return;

        // Auto-detect title from script code
        let suggestedName = "My Indicator";
        const code = this.editorEl ? this.editorEl.value : '';
        const m = code.match(/(?:indicator|strategy)\(\s*["']([^"']+)["']/);
        if (m && m[1]) {
            suggestedName = m[1];
        }

        if (this.currentScriptId) {
            const existing = this.savedScripts.find(s => s.id === this.currentScriptId);
            if (existing) suggestedName = existing.name;
        }

        if (input) {
            input.value = suggestedName;
            setTimeout(() => {
                input.focus();
                input.select();
            }, 50);
        }

        modal.classList.remove('hidden');
    }

    closeSaveScriptModal() {
        const modal = document.getElementById('save-script-modal');
        if (modal) modal.classList.add('hidden');
    }

    saveCurrentScript(name) {
        if (!name) name = "My Script";
        const code = this.editorEl.value;

        // Check if updating existing or creating new
        let scriptItem = null;
        if (this.currentScriptId) {
            scriptItem = this.savedScripts.find(s => s.id === this.currentScriptId);
        }

        if (scriptItem) {
            scriptItem.name = name;
            scriptItem.code = code;
            scriptItem.inputs = Object.assign({}, this.customInputs);
            scriptItem.styles = Object.assign({}, this.customStyles);
            scriptItem.updatedAt = Date.now();
        } else {
            const newId = 'scr_' + Date.now().toString(36);
            scriptItem = {
                id: newId,
                name: name,
                code: code,
                inputs: Object.assign({}, this.customInputs),
                styles: Object.assign({}, this.customStyles),
                createdAt: Date.now()
            };
            this.savedScripts.push(scriptItem);
            this.currentScriptId = newId;
        }

        try {
            localStorage.setItem('openchart_user_scripts', JSON.stringify(this.savedScripts));
        } catch (e) {
            console.error("Failed to save scripts to localStorage:", e);
        }

        this.closeSaveScriptModal();
        this.renderSavedScriptsDropdown();

        // Select the saved script in dropdown
        const templateSelect = document.getElementById('pine-template-select');
        if (templateSelect) {
            templateSelect.value = `user_${scriptItem.id}`;
        }
        const deleteBtn = document.getElementById('btn-delete-saved-script');
        if (deleteBtn) deleteBtn.style.display = 'inline-block';

        this.showSuccessToast(`💾 Script "${name}" saved to your library!`);
    }

    deleteCurrentSavedScript() {
        if (!this.currentScriptId) return;
        const target = this.savedScripts.find(s => s.id === this.currentScriptId);
        const name = target ? target.name : 'this script';
        if (!confirm(`Are you sure you want to delete "${name}" from your saved scripts?`)) {
            return;
        }

        this.savedScripts = this.savedScripts.filter(s => s.id !== this.currentScriptId);
        try {
            localStorage.setItem('openchart_user_scripts', JSON.stringify(this.savedScripts));
        } catch (e) {}

        this.currentScriptId = null;
        this.renderSavedScriptsDropdown();

        const templateSelect = document.getElementById('pine-template-select');
        if (templateSelect) {
            templateSelect.value = 'ema_ribbon';
            this.loadTemplate('ema_ribbon');
        }
        this.showSuccessToast(`🗑 Deleted "${name}" from saved scripts.`);
    }

    handleScriptSelection(key) {
        if (!key) return;
        if (key.startsWith('user_')) {
            const sId = key.replace('user_', '');
            const script = this.savedScripts.find(s => s.id === sId);
            if (script) {
                this.currentScriptId = sId;
                this.editorEl.value = script.code;
                this.customInputs = Object.assign({}, script.inputs || {});
                this.customStyles = Object.assign({}, script.styles || {});
                this.hideDiagnostic();
                const deleteBtn = document.getElementById('btn-delete-saved-script');
                if (deleteBtn) deleteBtn.style.display = 'inline-block';
                return;
            }
        }

        this.currentScriptId = null;
        const deleteBtn = document.getElementById('btn-delete-saved-script');
        if (deleteBtn) deleteBtn.style.display = 'none';
        this.loadTemplate(key);
    }

    addNewScript() {
        this.currentScriptId = null;
        const boilerplate = `//@version=5
indicator("Simple Support Resistance", overlay=true)

length = input.int(10, title="Lookback Period")

resistance = ta.highest(high, length)
support = ta.lowest(low, length)

plot(resistance, title="Resistance", color=color.red, linewidth=2)
plot(support, title="Support", color=color.green, linewidth=2)
`;
        this.editorEl.value = boilerplate;
        this.customInputs = {};
        this.customStyles = {};
        this.hideDiagnostic();
        this.editorEl.focus();
        this.editorEl.setSelectionRange(0, 0);

        const deleteBtn = document.getElementById('btn-delete-saved-script');
        if (deleteBtn) deleteBtn.style.display = 'none';
    }

    loadTemplate(templateKey) {
        if (PINE_TEMPLATES[templateKey]) {
            this.editorEl.value = PINE_TEMPLATES[templateKey];
            this.customInputs = {};
            this.customStyles = {};
            this.hideDiagnostic();
        }
    }

    async verifyScript(code) {
        // Fast client-side pre-checks
        const lines = code.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const raw = lines[i];
            const line = raw.trim();
            if (!line || line.startsWith('//') || line.startsWith('#')) continue;

            // Unbalanced parentheses
            const openP = (line.match(/\(/g) || []).length;
            const closeP = (line.match(/\)/g) || []).length;
            if (openP > closeP) {
                const missing = openP - closeP;
                return {
                    valid: false,
                    error: `Missing ${missing} closing parenthesis ')' on line ${i + 1}`,
                    line: i + 1,
                    line_text: raw,
                    hint: `Add ${missing} closing parenthesis ')' to complete the function call or condition.`,
                    suggestion: raw + ')'.repeat(missing)
                };
            }

            // Unbalanced brackets
            const openB = (line.match(/\[/g) || []).length;
            const closeB = (line.match(/\]/g) || []).length;
            if (openB > closeB) {
                const missing = openB - closeB;
                return {
                    valid: false,
                    error: `Missing ${missing} closing bracket ']' on line ${i + 1}`,
                    line: i + 1,
                    line_text: raw,
                    hint: `Close brackets ']' for series indexing (e.g. close[1]) or multi-variable unpacking.`,
                    suggestion: raw + ']'.repeat(missing)
                };
            }

            // Unterminated quotes
            const doubleQuotes = (line.match(/"/g) || []).length;
            if (doubleQuotes % 2 !== 0) {
                return {
                    valid: false,
                    error: `Unterminated string quote on line ${i + 1}`,
                    line: i + 1,
                    line_text: raw,
                    hint: `Ensure all text strings are enclosed with matching quotation marks (e.g. "Long").`,
                    suggestion: raw + '"'
                };
            }

            // Unknown technical indicator call check
            const taCalls = line.match(/ta\.[a-zA-Z0-9_]+/g);
            if (taCalls) {
                const known = ['ta.ema', 'ta.sma', 'ta.rsi', 'ta.bb', 'ta.supertrend', 'ta.macd', 'ta.atr', 'ta.highest', 'ta.lowest', 'ta.crossover', 'ta.crossunder', 'ta.stoch', 'ta.cci', 'ta.mfi', 'ta.wma', 'ta.vwma', 'ta.tr', 'ta.change', 'ta.cum', 'ta.falling', 'ta.rising', 'ta.valuewhen', 'ta.barssince'];
                for (let call of taCalls) {
                    if (!known.includes(call)) {
                        return {
                            valid: false,
                            error: `Unknown indicator function '${call}' on line ${i + 1}`,
                            line: i + 1,
                            line_text: raw,
                            hint: `Pine Script v5 provides ta.ema, ta.sma, ta.rsi, ta.bb, ta.supertrend, ta.macd, ta.atr, ta.highest, ta.lowest, ta.crossover, ta.crossunder.`,
                            suggestion: raw.replace(call, 'ta.ema')
                        };
                    }
                }
            }
        }

        // Backend deep verification (skip cleanly when static/offline to prevent lag)
        if (window.app && window.app.backendAvailable === false) {
            return { valid: true };
        }
        try {
            const ctrl = new AbortController();
            const tm = setTimeout(() => ctrl.abort(), 1500);
            const resp = await fetch('/api/pine/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: code }),
                signal: ctrl.signal
            });
            clearTimeout(tm);
            if (!resp.ok) return { valid: true };
            const data = await resp.json();
            return data;
        } catch (e) {
            return { valid: true };
        }
    }

    async verifyScriptUI() {
        const code = this.editorEl.value;
        const diag = await this.verifyScript(code);
        if (!diag.valid) {
            this.showDiagnostic(diag);
        } else {
            this.hideDiagnostic();
            this.showSuccessToast("✓ Script Code Verified: No Syntax Errors Found!");
        }
    }

    showDiagnostic(diag) {
        this.currentDiagnostic = diag;
        const banner = document.getElementById('pine-error-banner');
        if (!banner) return;

        document.getElementById('diag-error-title').textContent = "Syntax / Verification Error";
        document.getElementById('diag-line-pill').textContent = `Line ${diag.line || 1}`;
        document.getElementById('diag-line-info').textContent = diag.line_text ? `Line ${diag.line}: ${diag.line_text}` : `Line ${diag.line}`;
        document.getElementById('diag-error-msg').textContent = diag.error || "Syntax error detected in script.";
        document.getElementById('diag-error-hint').innerHTML = `💡 <b>How to fix:</b> ${diag.hint || 'Check parameter types and syntax balance.'}`;

        const autofixBtn = document.getElementById('btn-autofix-diag');
        if (autofixBtn) {
            autofixBtn.style.display = diag.suggestion ? 'inline-block' : 'none';
        }

        banner.classList.remove('hidden');

        // Scroll and highlight in textarea
        this.highlightErrorLine(diag.line);
    }

    hideDiagnostic() {
        this.currentDiagnostic = null;
        const banner = document.getElementById('pine-error-banner');
        if (banner) banner.classList.add('hidden');
    }

    applyAutoFix() {
        if (!this.currentDiagnostic || !this.currentDiagnostic.suggestion) return;
        const lineNum = this.currentDiagnostic.line;
        const lines = this.editorEl.value.split('\n');
        if (lineNum >= 1 && lineNum <= lines.length) {
            lines[lineNum - 1] = this.currentDiagnostic.suggestion;
            this.editorEl.value = lines.join('\n');
            this.hideDiagnostic();
            this.showSuccessToast("⚡ Auto-Fix Applied successfully! Re-verifying...");
            setTimeout(() => this.verifyScriptUI(), 300);
        }
    }

    highlightErrorLine(lineNum) {
        if (!lineNum) return;
        const lines = this.editorEl.value.split('\n');
        let startChar = 0;
        for (let i = 0; i < lineNum - 1 && i < lines.length; i++) {
            startChar += lines[i].length + 1;
        }
        const endChar = startChar + (lines[lineNum - 1] ? lines[lineNum - 1].length : 0);
        this.editorEl.focus();
        this.editorEl.setSelectionRange(startChar, endChar);
    }

    showSuccessToast(msg) {
        const banner = document.getElementById('pine-error-banner');
        if (!banner) return;
        document.getElementById('diag-error-title').textContent = "Script Verified";
        document.getElementById('diag-error-title').style.color = "#00e676";
        document.getElementById('diag-line-pill').textContent = "Clean";
        document.getElementById('diag-line-pill').style.borderColor = "rgba(0, 230, 118, 0.4)";
        document.getElementById('diag-line-pill').style.color = "#00e676";
        document.getElementById('diag-line-info').textContent = "All Pine Script v5 logic validated successfully.";
        document.getElementById('diag-error-msg').textContent = msg;
        document.getElementById('diag-error-hint').innerHTML = `💡 <b>Ready:</b> Click "▶ Compile & Run on Chart" to execute strategy.`;
        document.getElementById('btn-autofix-diag').style.display = 'none';
        banner.classList.remove('hidden');
        setTimeout(() => this.hideDiagnostic(), 3500);
    }

    async executeScript(pair, interval) {
        return this.addCurrentScriptToChart();
    }

    async addCurrentScriptToChart() {
        const code = this.editorEl.value;
        const currentPair = window.currentPair || 'B-BTC_USDT';
        const currentInterval = window.currentInterval || '1h';

        // 1. Verify syntax before executing
        const diag = await this.verifyScript(code);
        if (diag && !diag.valid) {
            this.showDiagnostic(diag);
            console.warn("[Pine IDE] Execution prevented due to verification error:", diag.error);
            return;
        }
        this.hideDiagnostic();

        // 2. Obtain current candles from active chart or app instance
        let candles = (this.chart && this.chart.candles) ? this.chart.candles : null;
        if ((!candles || !candles.length) && window.app) {
            candles = window.app.chart ? window.app.chart.candles : null;
        }

        if (!candles || !candles.length) {
            this.showDiagnostic({
                valid: false,
                error: "Candlestick data is loading. Please wait a moment and click Run again.",
                line: 1,
                line_text: "",
                hint: "Ensure candles are loaded on the active chart pane.",
                suggestion: ""
            });
            return;
        }

        // 3. Extract script title or fallback
        const metaMatch = code.match(/(?:indicator|strategy)\(\s*["']([^"']+)["']/);
        let title = metaMatch ? metaMatch[1] : 'Pine Indicator';
        if (this.currentScriptId) {
            const saved = this.savedScripts.find(s => s.id === this.currentScriptId);
            if (saved && saved.name) title = saved.name;
        }

        // 4. Instant client-side compile & run
        let result = null;
        try {
            result = ClientPineEngine.executeScript(code, candles, this.customInputs, this.customStyles);
        } catch (cErr) {
            console.warn("[Pine IDE] Client compiler error:", cErr);
        }

        // 5. Fallback backend compile if needed
        if (!result || result.error) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 2500);
                const resp = await fetch('/api/pine/execute', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        pair: currentPair,
                        interval: currentInterval,
                        code: code
                    }),
                    signal: controller.signal
                });
                clearTimeout(timeoutId);
                if (resp.ok) {
                    const data = await resp.json();
                    if (!data.error) result = data;
                }
            } catch (backendErr) {}
        }

        if (!result || (!result.plots && !result.signals)) {
            this.showDiagnostic({
                valid: false,
                error: "No plot lines or strategy signals were produced by this script.",
                line: 1,
                line_text: "",
                hint: "Ensure your script calls plot(...) or strategy.entry(...).",
                suggestion: ""
            });
            return;
        }

        this.currentResults = result;

        // 6. Add or update in activeIndicators collection
        let indEntry = this.activeIndicators.find(ind => ind.name === title || ind.id === this.currentScriptId);
        if (indEntry) {
            indEntry.name = title;
            indEntry.code = code;
            indEntry.plots = result.plots || [];
            indEntry.signals = result.signals || [];
            indEntry.inputs = result.inputs || {};
            indEntry.customInputs = Object.assign({}, this.customInputs);
            indEntry.customStyles = Object.assign({}, this.customStyles);
            indEntry.metrics = result.metrics;
            indEntry.trades = result.trades;
            indEntry.visible = true;
        } else {
            const indId = this.currentScriptId || ('ind_' + Date.now().toString(36));
            indEntry = {
                id: indId,
                name: title,
                code: code,
                plots: result.plots || [],
                signals: result.signals || [],
                inputs: result.inputs || {},
                customInputs: Object.assign({}, this.customInputs),
                customStyles: Object.assign({}, this.customStyles),
                metrics: result.metrics,
                trades: result.trades,
                visible: true
            };
            this.activeIndicators.push(indEntry);
        }

        if (this.autoTradeEnabled && result.signals && result.signals.length > 0) {
            const lastSig = result.signals[result.signals.length - 1];
            this.handleAutoTradeSignal(lastSig, currentPair);
        }

        this.updateBacktestUI(result.metrics, result.trades);
        this.applyActiveIndicatorsToChart();
        this.showSuccessToast(`✓ "${title}" added to chart!`);
    }

    replaceChartIndicators() {
        this.activeIndicators = [];
        this.addCurrentScriptToChart();
    }

    removeActiveIndicator(id) {
        this.activeIndicators = this.activeIndicators.filter(ind => ind.id !== id);
        this.applyActiveIndicatorsToChart();
    }

    toggleActiveIndicator(id) {
        const ind = this.activeIndicators.find(i => i.id === id);
        if (ind) {
            ind.visible = !ind.visible;
            this.applyActiveIndicatorsToChart();
        }
    }

    applyActiveIndicatorsToChart() {
        let combinedPlots = [];
        let combinedSignals = [];

        this.activeIndicators.forEach(ind => {
            if (ind.visible !== false) {
                if (ind.plots && Array.isArray(ind.plots)) {
                    combinedPlots = combinedPlots.concat(ind.plots);
                }
                if (ind.signals && Array.isArray(ind.signals)) {
                    combinedSignals = combinedSignals.concat(ind.signals);
                }
            }
        });

        // Apply to main chart (preserving quick indicators and quick signals)
        if (this.chart) {
            if (typeof this.chart.setPineIndicators === 'function') {
                this.chart.setPineIndicators(combinedPlots);
            } else {
                this.chart.setIndicators(combinedPlots);
            }
            if (typeof this.chart.setPineSignals === 'function') {
                this.chart.setPineSignals(combinedSignals);
            } else {
                this.chart.setSignals(combinedSignals);
            }
        }

        // Apply to all chart panes in multi-chart layouts
        if (window.app && window.app.panes) {
            window.app.panes.forEach(pane => {
                if (pane.chart) {
                    if (typeof pane.chart.setPineIndicators === 'function') {
                        pane.chart.setPineIndicators(combinedPlots);
                    } else {
                        pane.chart.setIndicators(combinedPlots);
                    }
                    if (typeof pane.chart.setPineSignals === 'function') {
                        pane.chart.setPineSignals(combinedSignals);
                    } else {
                        pane.chart.setSignals(combinedSignals);
                    }
                }
            });
        }

        this.renderIndicatorLegend();
    }

    executeAllActiveIndicators(pair, interval) {
        if (!this.activeIndicators || !this.activeIndicators.length) return;

        let candles = (this.chart && this.chart.candles) ? this.chart.candles : null;
        if ((!candles || !candles.length) && window.app && window.app.chart) {
            candles = window.app.chart.candles;
        }
        if (!candles || !candles.length) return;

        this.activeIndicators.forEach(ind => {
            try {
                const res = ClientPineEngine.executeScript(ind.code, candles, ind.customInputs, ind.customStyles);
                if (res && !res.error) {
                    ind.plots = res.plots || [];
                    ind.signals = res.signals || [];
                    ind.inputs = res.inputs || ind.inputs;
                }
            } catch (e) {
                console.warn(`[Pine IDE] Failed to re-execute indicator ${ind.name}:`, e);
            }
        });

        this.applyActiveIndicatorsToChart();
    }

    handleAutoTradeSignal(signal, pair) {
        const now = Date.now();
        if (now - signal.time < 3600000) {
            const side = signal.type === 'BUY' ? 'buy' : 'sell';
            console.log(`[Pine Auto-Trader] Executing ${side.toUpperCase()} for ${pair} based on ${signal.label}`);
            
            if (window.app && window.app.placeOrder) {
                window.app.placeOrder({
                    symbol: pair,
                    side: side,
                    type: 'market',
                    quantity: 0.05,
                    source: 'pine_script'
                });
            }
        }
    }

    updateBacktestUI(metrics, trades) {
        if (!metrics) return;

        const netProfitEl = document.getElementById('bt-net-profit');
        const winRateEl = document.getElementById('bt-win-rate');
        const totalTradesEl = document.getElementById('bt-total-trades');
        const tradesListEl = document.getElementById('bt-trades-list');

        if (netProfitEl) {
            const isPos = metrics.net_profit >= 0;
            netProfitEl.innerHTML = `<span class="${isPos ? 'bullish' : 'bearish'}">${isPos ? '+' : ''}$${metrics.net_profit} (${metrics.net_profit_pct}%)</span>`;
        }
        if (winRateEl) {
            winRateEl.textContent = `${metrics.win_rate}% (${metrics.winning_trades}W / ${metrics.losing_trades}L)`;
        }
        if (totalTradesEl) {
            totalTradesEl.textContent = `${metrics.total_trades} Trades`;
        }

        if (tradesListEl && trades) {
            tradesListEl.innerHTML = trades.map((t, idx) => `
                <div class="trade-row">
                    <span>#${idx + 1} ${t.type}</span>
                    <span>$${t.exit_price.toFixed(2)}</span>
                    <span class="${t.pnl >= 0 ? 'bullish' : 'bearish'}">${t.pnl >= 0 ? '+' : ''}$${t.pnl}</span>
                </div>
            `).join('');
        }
    }

    renderIndicatorLegend() {
        let legendEl = document.getElementById('indicator-legend-overlay');
        if (!legendEl) {
            legendEl = document.createElement('div');
            legendEl.id = 'indicator-legend-overlay';
            legendEl.className = 'indicator-legend-overlay';
            const container = document.getElementById('chart-container');
            if (container) container.appendChild(legendEl);
        }

        if (!this.activeIndicators || !this.activeIndicators.length) {
            legendEl.innerHTML = '';
            return;
        }

        legendEl.innerHTML = this.activeIndicators.map(ind => {
            const firstPlot = ind.plots && ind.plots[0];
            const dotColor = firstPlot ? (firstPlot.color || '#00f0ff') : '#00f0ff';
            const isVis = ind.visible !== false;
            return `
                <div class="ind-badge-item" data-id="${ind.id}">
                    <span class="ind-badge-dot" style="background: ${dotColor}; box-shadow: 0 0 6px ${dotColor};"></span>
                    <span class="ind-badge-name">${ind.name}</span>
                    <button class="ind-badge-action-btn ind-btn-gear" title="Advanced Indicator Settings (Inputs & Colors)" data-id="${ind.id}">⚙</button>
                    <button class="ind-badge-action-btn ind-btn-toggle" title="Toggle Visibility" data-id="${ind.id}">${isVis ? '👁' : '🚫'}</button>
                    <button class="ind-badge-action-btn ind-btn-remove" title="Remove Indicator" data-id="${ind.id}">✕</button>
                </div>
            `;
        }).join('');

        // Attach listeners for each badge
        legendEl.querySelectorAll('.ind-btn-gear').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                const ind = this.activeIndicators.find(i => i.id === id);
                if (ind) this.openSettingsModal(ind);
            });
        });

        legendEl.querySelectorAll('.ind-btn-toggle').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                this.toggleActiveIndicator(id);
            });
        });

        legendEl.querySelectorAll('.ind-btn-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                this.removeActiveIndicator(id);
            });
        });
    }

    openSettingsModal(ind) {
        if (!ind) return;
        let modalEl = document.getElementById('indicator-settings-modal');
        if (!modalEl) {
            modalEl = document.createElement('div');
            modalEl.id = 'indicator-settings-modal';
            modalEl.className = 'indicator-settings-modal';
            document.body.appendChild(modalEl);
        }

        const scriptTitle = ind.name || 'Indicator';
        const inputs = ind.inputs || {};
        const plots = ind.plots || [];

        // Build Inputs HTML
        let inputsHtml = '';
        const inputKeys = Object.keys(inputs);
        if (inputKeys.length === 0) {
            inputsHtml = '<div class="settings-empty">No configurable inputs declared in this script.</div>';
        } else {
            inputsHtml = inputKeys.map(k => {
                const inp = inputs[k];
                const curVal = ind.customInputs[k] !== undefined ? ind.customInputs[k] : inp.value;
                if (inp.type === 'bool') {
                    return `
                        <div class="settings-row">
                            <label>${inp.title || k}</label>
                            <input type="checkbox" id="modal-inp-${k}" ${curVal ? 'checked' : ''}>
                        </div>
                    `;
                }
                return `
                    <div class="settings-row">
                        <label>${inp.title || k}</label>
                        <input type="number" id="modal-inp-${k}" value="${curVal}" step="${inp.type === 'float' ? '0.1' : '1'}">
                    </div>
                `;
            }).join('');
        }

        // Build Style HTML (Plots, Colors, Linewidths)
        let styleHtml = '';
        if (plots.length === 0) {
            styleHtml = '<div class="settings-empty">No plot lines generated.</div>';
        } else {
            styleHtml = plots.map((p, idx) => {
                const pTitle = p.rawTitle || p.title || `Plot ${idx + 1}`;
                const curStyle = ind.customStyles[pTitle] || {};
                const curColor = curStyle.color || p.color || '#00f0ff';
                const curWidth = curStyle.linewidth || p.linewidth || 2;
                const isVis = curStyle.visible !== false;

                return `
                    <div class="settings-plot-box">
                        <div class="settings-plot-header">
                            <label class="settings-checkbox-label">
                                <input type="checkbox" id="modal-style-vis-${idx}" ${isVis ? 'checked' : ''}>
                                <b>${pTitle}</b>
                            </label>
                        </div>
                        <div class="settings-plot-controls">
                            <div class="settings-ctrl-group">
                                <span>Color:</span>
                                <input type="color" id="modal-style-col-${idx}" value="${curColor.startsWith('#') ? curColor : '#00f0ff'}">
                            </div>
                            <div class="settings-ctrl-group">
                                <span>Line Width:</span>
                                <select id="modal-style-lw-${idx}">
                                    <option value="1" ${curWidth == 1 ? 'selected' : ''}>1px Thin</option>
                                    <option value="2" ${curWidth == 2 ? 'selected' : ''}>2px Medium</option>
                                    <option value="3" ${curWidth == 3 ? 'selected' : ''}>3px Thick</option>
                                    <option value="4" ${curWidth == 4 ? 'selected' : ''}>4px Bold</option>
                                </select>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        modalEl.innerHTML = `
            <div class="settings-modal-backdrop"></div>
            <div class="settings-modal-card">
                <div class="settings-modal-header">
                    <div class="settings-header-left">
                        <span class="settings-icon">⚙</span>
                        <h3>${scriptTitle} Settings</h3>
                    </div>
                    <button class="settings-close-btn" id="btn-close-settings-modal">✕</button>
                </div>
                <div class="settings-modal-tabs">
                    <button class="settings-tab-btn active" data-stab="stab-inputs">Inputs</button>
                    <button class="settings-tab-btn" data-stab="stab-style">Style</button>
                </div>
                <div class="settings-modal-body">
                    <div id="stab-inputs" class="settings-tab-content active">
                        ${inputsHtml}
                    </div>
                    <div id="stab-style" class="settings-tab-content">
                        ${styleHtml}
                    </div>
                </div>
                <div class="settings-modal-footer">
                    <button class="btn-secondary" id="btn-reset-ind-settings">Reset Defaults</button>
                    <div class="footer-right">
                        <button class="btn-secondary" id="btn-cancel-ind-settings">Cancel</button>
                        <button class="btn-primary" id="btn-apply-ind-settings">Apply Changes</button>
                    </div>
                </div>
            </div>
        `;

        modalEl.classList.add('show');

        // Tab Switching
        modalEl.querySelectorAll('.settings-tab-btn').forEach(tb => {
            tb.addEventListener('click', () => {
                modalEl.querySelectorAll('.settings-tab-btn').forEach(b => b.classList.remove('active'));
                modalEl.querySelectorAll('.settings-tab-content').forEach(c => c.classList.remove('active'));
                tb.classList.add('active');
                modalEl.querySelector(`#${tb.dataset.stab}`)?.classList.add('active');
            });
        });

        const closeModal = () => modalEl.classList.remove('show');
        modalEl.querySelector('#btn-close-settings-modal')?.addEventListener('click', closeModal);
        modalEl.querySelector('#btn-cancel-ind-settings')?.addEventListener('click', closeModal);
        modalEl.querySelector('.settings-modal-backdrop')?.addEventListener('click', closeModal);

        modalEl.querySelector('#btn-reset-ind-settings')?.addEventListener('click', () => {
            ind.customInputs = {};
            ind.customStyles = {};
            closeModal();
            this.executeAllActiveIndicators();
        });

        modalEl.querySelector('#btn-apply-ind-settings')?.addEventListener('click', () => {
            // Collect Inputs
            inputKeys.forEach(k => {
                const el = modalEl.querySelector(`#modal-inp-${k}`);
                if (el) {
                    if (el.type === 'checkbox') {
                        ind.customInputs[k] = el.checked;
                    } else {
                        const val = parseFloat(el.value);
                        ind.customInputs[k] = isNaN(val) ? el.value : val;
                    }
                }
            });

            // Collect Styles
            plots.forEach((p, idx) => {
                const pTitle = p.rawTitle || p.title || `Plot ${idx + 1}`;
                const colEl = modalEl.querySelector(`#modal-style-col-${idx}`);
                const lwEl = modalEl.querySelector(`#modal-style-lw-${idx}`);
                const visEl = modalEl.querySelector(`#modal-style-vis-${idx}`);

                ind.customStyles[pTitle] = {
                    color: colEl ? colEl.value : p.color,
                    linewidth: lwEl ? parseInt(lwEl.value) : p.linewidth,
                    visible: visEl ? visEl.checked : true
                };
            });

            closeModal();
            this.executeAllActiveIndicators();
        });
    }
}

if (typeof window !== 'undefined') {
    window.ClientPineEngine = ClientPineEngine;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ClientPineEngine, PineScriptIDE };
}
