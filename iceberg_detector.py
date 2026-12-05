"""
Institutional Iceberg Order & Volume Absorption Detector for Open Chart.
Analyzes OHLCV footprint compression, wick rejection, and Level-2 Order Book depth
across All Indian Indices (NSE/BSE), Indian Equities, Gold/FX Crypto, and Spot/Perp Crypto
to surface exact Iceberg Price Levels, CALL / PUT trade setups, Option Strikes, and TP/SL profit plans.
"""

from concurrent.futures import ThreadPoolExecutor
from typing import Dict, Any, List, Optional

from pine_engine import PineEngine
from indian_market import indian_market, INDIAN_INDICES, INDIAN_EQUITIES
from greeks import calculate_greeks


def _price_precision(p: float) -> int:
    if p < 0.001:
        return 8
    if p < 0.1:
        return 6
    if p < 10:
        return 4
    return 2


def _build_option_rec(symbol: str, spot: float, is_call: bool) -> Optional[Dict[str, Any]]:
    clean_sym = symbol.upper()
    cfg = INDIAN_INDICES.get(clean_sym)
    if cfg:
        step = cfg["strike_step"]
        lot_size = cfg.get("lot_size", 25)
    else:
        eq = next((e for e in INDIAN_EQUITIES if e["symbol"] == clean_sym), None)
        if not eq:
            return None
        step = eq.get("strike_step", 10)
        lot_size = eq.get("lot_size", 1)

    atm_strike = round(spot / step) * step
    opt_side = "CE" if is_call else "PE"
    g = calculate_greeks(spot=spot, strike=atm_strike, days_to_expiry=4, iv=0.15, option_type=opt_side)
    opt_ltp = round(max(1.0, g["price"]), 2)
    strike_fmt = int(atm_strike) if atm_strike == int(atm_strike) else atm_strike
    return {
        "contract": f"{clean_sym} {strike_fmt} {opt_side}",
        "strike": atm_strike,
        "type": opt_side,
        "ltp": opt_ltp,
        "tp": round(opt_ltp + max(12.0, opt_ltp * 0.28), 2),
        "sl": round(max(0.5, opt_ltp - max(8.0, opt_ltp * 0.14)), 2),
        "lot_size": lot_size,
    }


def detect_icebergs_for_candles(
    symbol: str,
    display_name: str,
    candles: List[Dict[str, Any]],
    market_type: str = "crypto",
    orderbook: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Detect Bid (BUY CALL) and Ask (BUY PUT) Iceberg absorption zones + live L2 walls.
    Returns both `best` summary setup and `zones` (for overlay plotting on the graph).
    """
    if not candles or len(candles) < 20:
        return {"best": None, "zones": []}

    n = len(candles)
    closes = [float(c["close"]) for c in candles]
    opens = [float(c["open"]) for c in candles]
    highs = [float(c["high"]) for c in candles]
    lows = [float(c["low"]) for c in candles]
    vols = [max(0.0, float(c.get("volume", 0) or 0)) for c in candles]
    times = [int(c["time"]) for c in candles]

    cur_p = closes[-1]
    if cur_p <= 0:
        return {"best": None, "zones": []}

    prec = _price_precision(cur_p)
    atr_list = PineEngine.calculate_atr(highs, lows, closes, 14)
    cur_atr = atr_list[-1] if (atr_list[-1] is not None and atr_list[-1] > 0) else cur_p * 0.008

    # VWAP anchor
    cum_pv = 0.0
    cum_v = 0.0
    for i in range(max(0, n - 45), n):
        tp = (highs[i] + lows[i] + closes[i]) / 3.0
        v = max(1.0, vols[i])
        cum_pv += tp * v
        cum_v += v
    vwap_val = cum_pv / cum_v if cum_v > 0 else cur_p

    detected_zones: List[Dict[str, Any]] = []
    start_idx = max(15, n - 35)

    for i in range(start_idx, n):
        win_v = vols[max(0, i - 20):i]
        win_r = [(highs[k] - lows[k]) for k in range(max(0, i - 20), i)]
        avg_v = sum(win_v) / max(1, len(win_v))
        avg_r = sum(win_r) / max(1, len(win_r))

        v_ratio = (vols[i] / avg_v) if avg_v > 0 else 1.0
        rng = max(1e-10, highs[i] - lows[i])
        r_ratio = (rng / avg_r) if avg_r > 0 else 1.0
        body = abs(closes[i] - opens[i])
        body_ratio = body / rng
        lower_wick = min(opens[i], closes[i]) - lows[i]
        upper_wick = highs[i] - max(opens[i], closes[i])
        lw_ratio = lower_wick / rng
        uw_ratio = upper_wick / rng

        # Absorption condition: elevated volume with tight body/compression or deep wick defense
        is_absorption = (v_ratio >= 1.38 and (body_ratio <= 0.58 or r_ratio <= 1.15 or max(lw_ratio, uw_ratio) >= 0.42))
        if not is_absorption and i < n - 3:
            continue

        bid_score = (v_ratio * 24.0) + (lw_ratio * 42.0) + ((1.0 - body_ratio) * 18.0) + (10.0 if closes[i] >= opens[i] else 0.0)
        ask_score = (v_ratio * 24.0) + (uw_ratio * 42.0) + ((1.0 - body_ratio) * 18.0) + (10.0 if closes[i] <= opens[i] else 0.0)

        is_call = bid_score >= ask_score
        ice_price_raw = ((lows[i] + min(opens[i], closes[i])) / 2.0) if is_call else ((highs[i] + max(opens[i], closes[i])) / 2.0)
        ice_price = round(ice_price_raw, prec)

        dist_pct = ((cur_p - ice_price) / ice_price) * 100.0 if ice_price > 0 else 0.0
        recency_bonus = max(0.0, 12.0 - (n - 1 - i) * 0.4)
        conf = int(min(97, max(54, round((bid_score if is_call else ask_score) + recency_bonus))))

        # Profit Plan anchored around the detected Iceberg price wall
        sl_pad = max(cur_atr * 0.85, abs(cur_p - ice_price) + cur_atr * 0.45, cur_p * 0.0025)
        if is_call:
            stop_loss = round(max(1e-8, ice_price - cur_atr * 0.65), prec)
            risk = max(cur_atr * 0.8, cur_p - stop_loss)
            target = round(cur_p + max(cur_atr * 2.2, risk * 2.25), prec)
            rr_val = round((target - cur_p) / max(1e-9, (cur_p - stop_loss)), 1)
        else:
            stop_loss = round(ice_price + cur_atr * 0.65, prec)
            risk = max(cur_atr * 0.8, stop_loss - cur_p)
            target = round(max(1e-8, cur_p - max(cur_atr * 2.2, risk * 2.25)), prec)
            rr_val = round((cur_p - target) / max(1e-9, (stop_loss - cur_p)), 1)

        if abs(dist_pct) <= 0.45:
            zone_status = "RETESTING WALL"
        elif (is_call and cur_p > ice_price) or ((not is_call) and cur_p < ice_price):
            zone_status = "DEFENDED FLOOR" if is_call else "DEFENDED CEILING"
        else:
            zone_status = "SWEPT / ACTIVE"

        ice_type = "BID ICEBERG (BUY WALL)" if is_call else "ASK ICEBERG (SELL WALL)"
        reason = (
            f"{v_ratio:.1f}x Vol absorbed @ {ice_price} ({'lower' if is_call else 'upper'} wick defense)"
            if v_ratio >= 1.38
            else f"VWAP/Cluster {'support' if is_call else 'resistance'} wall @ {ice_price}"
        )

        option_rec = _build_option_rec(symbol, cur_p, is_call) if market_type == "ind" else None

        detected_zones.append({
            "symbol": symbol,
            "display_name": display_name,
            "market_type": market_type,
            "iceberg_type": ice_type,
            "source": "OHLCV Absorption",
            "signal": "CALL" if is_call else "PUT",
            "action": "BUY CALL" if is_call else "BUY PUT",
            "iceberg_price": ice_price,
            "spot_price": round(cur_p, prec),
            "vwap": round(vwap_val, prec),
            "dist_pct": round(dist_pct, 2),
            "vol_ratio": round(v_ratio, 2),
            "absorption_pct": int(min(99, max(45, round((1.0 - body_ratio * 0.6) * 100)))),
            "confidence": conf,
            "status": zone_status,
            "entry": round(cur_p, prec),
            "target": target,
            "stop_loss": stop_loss,
            "rr": f"{max(1.2, min(5.0, rr_val))} : 1",
            "reason": reason,
            "time": times[i],
            "bars_ago": (n - 1 - i),
            "option_rec": option_rec,
        })

    # Overlay Level-2 Order Book Iceberg Wall Clusters if available
    if orderbook and isinstance(orderbook, dict):
        for book_side, is_call in [("bids", True), ("asks", False)]:
            levels = orderbook.get(book_side) or []
            if len(levels) >= 4:
                qtys = sorted(float(lv[1]) for lv in levels if len(lv) >= 2 and float(lv[1]) > 0)
                med_q = qtys[len(qtys) // 2] if qtys else 1.0
                top_lv = max(levels, key=lambda lv: float(lv[1]) if len(lv) >= 2 else 0.0)
                wall_p = float(top_lv[0])
                wall_q = float(top_lv[1])
                if med_q > 0 and wall_p > 0 and abs(wall_p - cur_p) / cur_p <= 0.035:
                    wall_mult = round(wall_q / med_q, 2)
                    if wall_mult >= 1.9:
                        wp = round(wall_p, prec)
                        sl = round(max(1e-8, wp - cur_atr * 0.7), prec) if is_call else round(wp + cur_atr * 0.7, prec)
                        tp = round(cur_p + max(cur_atr * 2.3, abs(cur_p - sl) * 2.2), prec) if is_call else round(max(1e-8, cur_p - max(cur_atr * 2.3, abs(sl - cur_p) * 2.2)), prec)
                        detected_zones.append({
                            "symbol": symbol,
                            "display_name": display_name,
                            "market_type": market_type,
                            "iceberg_type": "L2 BID WALL (CALL)" if is_call else "L2 ASK WALL (PUT)",
                            "source": "L2 Orderbook Depth",
                            "signal": "CALL" if is_call else "PUT",
                            "action": "BUY CALL" if is_call else "BUY PUT",
                            "iceberg_price": wp,
                            "spot_price": round(cur_p, prec),
                            "vwap": round(vwap_val, prec),
                            "dist_pct": round(((cur_p - wp) / wp) * 100.0, 2),
                            "vol_ratio": wall_mult,
                            "absorption_pct": int(min(98, round(60 + wall_mult * 6))),
                            "confidence": int(min(96, round(66 + wall_mult * 6))),
                            "status": "LIVE L2 WALL" if abs(cur_p - wp) / wp <= 0.008 else "RESTING CLUSTER",
                            "entry": round(cur_p, prec),
                            "target": tp,
                            "stop_loss": sl,
                            "rr": "2.2 : 1",
                            "reason": f"L2 Depth Cluster {wall_mult:.1f}x avg size resting @ {wp}",
                            "time": times[-1],
                            "bars_ago": 0,
                            "option_rec": _build_option_rec(symbol, cur_p, is_call) if market_type == "ind" else None,
                        })

    # Rank zones by confidence & closeness to current price
    detected_zones.sort(
        key=lambda z: (z["confidence"] - min(20.0, abs(z["dist_pct"]) * 4.0) - z["bars_ago"] * 0.4),
        reverse=True,
    )

    # Deduplicate nearby price levels (within 0.25%) so chart stays clean
    unique_zones: List[Dict[str, Any]] = []
    for z in detected_zones:
        if any(
            abs(z["iceberg_price"] - uz["iceberg_price"]) / max(1e-9, uz["iceberg_price"]) < 0.0025
            and z["signal"] == uz["signal"]
            for uz in unique_zones
        ):
            continue
        unique_zones.append(z)
        if len(unique_zones) >= 5:
            break

    best = unique_zones[0] if unique_zones else None
    return {"best": best, "zones": unique_zones}


def scan_all_icebergs(
    feed,
    scope: str = "all",
    interval: str = "15m",
    current_pair: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Scan All Indian Indices + Top Equities AND Crypto Markets for Iceberg walls.
    Returns ranked cross-market rows + zones specifically for `current_pair`.
    """
    results: List[Dict[str, Any]] = []
    active_zones: List[Dict[str, Any]] = []

    norm_scope = (scope or "all").lower()
    active_clean = (current_pair or "").replace("B-", "").replace("_USDT", "").replace("USDT", "").strip().upper()

    ind_targets: List[tuple] = []
    if norm_scope in ("all", "ind"):
        indian_market.refresh_live_quotes()
        for sym, cfg in INDIAN_INDICES.items():
            if sym != "INDIA VIX":
                ind_targets.append((sym, cfg["display_name"]))
        for eq in INDIAN_EQUITIES[:10]:
            ind_targets.append((eq["symbol"], eq["name"]))

    crypto_targets: List[tuple] = []
    if norm_scope in ("all", "crypto"):
        markets = feed.get_market_list()
        seen_c = set()
        # Prioritize benchmark crypto + Gold tokens + active pair first
        priority_pairs = ["B-BTC_USDT", "B-ETH_USDT", "B-SOL_USDT", "B-XAUT_USDT", "B-PAXG_USDT"]
        if current_pair and current_pair not in priority_pairs and not any(current_pair.upper() == k for k in INDIAN_INDICES):
            priority_pairs.insert(0, feed.normalize_pair(current_pair))
        for p in priority_pairs:
            m = next((x for x in markets if x["symbol"] == p), None)
            nm = m["name"] if m else f"{feed.get_base_symbol(p)} / USDT"
            crypto_targets.append((p, nm))
            seen_c.add(p)
        for m in markets:
            if m["symbol"] not in seen_c:
                crypto_targets.append((m["symbol"], m["name"]))
                seen_c.add(m["symbol"])
            if len(crypto_targets) >= 16:
                break

    def _scan_ind(item):
        sym, nm = item
        candles = indian_market.get_candles(sym, interval=interval, limit=90)
        ob = indian_market.get_orderbook(sym, depth=15)
        return (sym, detect_icebergs_for_candles(sym, nm, candles, market_type="ind", orderbook=ob))

    def _scan_crypto(item):
        sym, nm = item
        candles = feed.fetch_candles(sym, interval=interval, limit=90)
        ob = feed.fetch_orderbook(sym, depth=15)
        return (sym, detect_icebergs_for_candles(sym, nm, candles, market_type="crypto", orderbook=ob))

    with ThreadPoolExecutor(max_workers=10) as pool:
        if ind_targets:
            for sym, out in pool.map(_scan_ind, ind_targets):
                if out["best"]:
                    results.append(out["best"])
                if active_clean and sym.upper() == active_clean:
                    active_zones = out["zones"]
        if crypto_targets:
            for sym, out in pool.map(_scan_crypto, crypto_targets):
                if out["best"]:
                    results.append(out["best"])
                c_clean = sym.replace("B-", "").replace("_USDT", "").replace("USDT", "").strip().upper()
                if active_clean and c_clean == active_clean:
                    active_zones = out["zones"]

    results.sort(key=lambda r: (r["confidence"], -abs(r["dist_pct"]), r["vol_ratio"]), reverse=True)
    return {
        "status": "success",
        "scope": norm_scope,
        "interval": interval,
        "count": len(results),
        "signals": results,
        "active_zones": active_zones,
    }
