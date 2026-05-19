import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

import { calcTradeResult, useTrades } from "@/context/TradesContext";
import { useColors } from "@/hooks/useColors";
import { formatKRW } from "@/utils/format";

const ACCOUNT_COLORS = ["#00D26A", "#6699FF", "#FF9500", "#AF52DE"];
const CHART_W = 320;

function MonthlyBarChart({ data }: { data: { label: string; pnl: number }[] }) {
  const colors = useColors();
  if (data.length === 0) return null;

  const BAR_H = 180;
  const PAD_L = 64;
  const PAD_R = 12;
  const PAD_T = 16;
  const PAD_B = 32;
  const chartW = CHART_W - PAD_L - PAD_R;
  const chartH = BAR_H - PAD_T - PAD_B;

  const maxAbs = Math.max(...data.map((d) => Math.abs(d.pnl)), 1);
  const barW = Math.max(4, Math.min(24, chartW / data.length - 4));
  const zeroY = PAD_T + chartH / 2;

  const yLabels = [-maxAbs, -maxAbs / 2, 0, maxAbs / 2, maxAbs];

  return (
    <View>
      <Svg width="100%" height={BAR_H} viewBox={`0 0 ${CHART_W} ${BAR_H}`}>
        <Defs>
          <LinearGradient id="barGradPos" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.profit} stopOpacity={1} />
            <Stop offset="100%" stopColor={colors.profit} stopOpacity={0.6} />
          </LinearGradient>
          <LinearGradient id="barGradNeg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.loss} stopOpacity={0.6} />
            <Stop offset="100%" stopColor={colors.loss} stopOpacity={1} />
          </LinearGradient>
        </Defs>

        {yLabels.map((v, i) => {
          const y = PAD_T + (1 - (v + maxAbs) / (2 * maxAbs)) * chartH;
          return (
            <Line key={i} x1={PAD_L} y1={y} x2={CHART_W - PAD_R} y2={y}
              stroke={colors.border} strokeWidth={0.5} />
          );
        })}

        <Line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={PAD_T + chartH}
          stroke={colors.border} strokeWidth={0.5} />
        <Line x1={PAD_L} y1={zeroY} x2={CHART_W - PAD_R} y2={zeroY}
          stroke={colors.mutedForeground} strokeWidth={1} strokeDasharray="3,3" />

        {data.map((d, i) => {
          const x = PAD_L + (i / data.length) * chartW + (chartW / data.length - barW) / 2;
          const barH = Math.abs(d.pnl) / maxAbs * (chartH / 2);
          const y = d.pnl >= 0 ? zeroY - barH : zeroY;
          const fill = d.pnl >= 0 ? "url(#barGradPos)" : "url(#barGradNeg)";
          return (
            <Rect key={i} x={x} y={y} width={barW} height={Math.max(barH, 1)}
              fill={fill} rx={2} />
          );
        })}

        {yLabels.map((v, i) => {
          const y = PAD_T + (1 - (v + maxAbs) / (2 * maxAbs)) * chartH;
          const label = v === 0 ? "0" : (Math.abs(v) >= 1_000_000
            ? `${(v / 1_000_000).toFixed(0)}M`
            : Math.abs(v) >= 1_000
              ? `${(v / 1_000).toFixed(0)}K`
              : `${v}`);
          return (
            <SvgText key={i} x={PAD_L - 4} y={y + 3} fontSize={8}
              fill={colors.mutedForeground} textAnchor="end">
              {label}
            </SvgText>
          );
        })}

        {data.map((d, i) => {
          const x = PAD_L + (i / data.length) * chartW + (chartW / data.length) / 2;
          return (
            <SvgText key={i} x={x} y={BAR_H - PAD_B + 14} fontSize={8}
              fill={colors.mutedForeground} textAnchor="middle">
              {d.label}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

function EquityCurveChart({ data }: { data: { date: string; cumPnL: number }[] }) {
  const colors = useColors();
  if (data.length < 2) return (
    <View style={{ height: 160, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
        거래를 기록하면 수익 곡선이 표시됩니다
      </Text>
    </View>
  );

  const H = 160;
  const PAD_L = 64;
  const PAD_R = 12;
  const PAD_T = 16;
  const PAD_B = 24;
  const chartW = CHART_W - PAD_L - PAD_R;
  const chartH = H - PAD_T - PAD_B;

  const values = data.map((d) => d.cumPnL);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(0, ...values);
  const range = maxVal - minVal || 1;

  const toX = (i: number) => PAD_L + (i / (data.length - 1)) * chartW;
  const toY = (v: number) => PAD_T + chartH - ((v - minVal) / range) * chartH;

  const pts = data.map((d, i) => ({ x: toX(i), y: toY(d.cumPnL) }));
  const lastPt = pts[pts.length - 1];
  const lastVal = values[values.length - 1];
  const lineColor = lastVal >= 0 ? colors.profit : colors.loss;

  let p = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const cp1x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * 0.4;
    const cp2x = pts[i].x - (pts[i].x - pts[i - 1].x) * 0.4;
    p += ` C ${cp1x} ${pts[i - 1].y}, ${cp2x} ${pts[i].y}, ${pts[i].x} ${pts[i].y}`;
  }
  const bottom = toY(minVal);
  const gp = p + ` L ${lastPt.x} ${bottom} L ${pts[0].x} ${bottom} Z`;

  const zeroY = toY(0);
  const yLabels = [minVal, (minVal + maxVal) / 2, maxVal];

  return (
    <Svg width="100%" height={H} viewBox={`0 0 ${CHART_W} ${H}`}>
      <Defs>
        <LinearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={lineColor} stopOpacity={0.3} />
          <Stop offset="100%" stopColor={lineColor} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={PAD_T + chartH}
        stroke={colors.border} strokeWidth={0.5} />
      {minVal < 0 && maxVal > 0 && (
        <Line x1={PAD_L} y1={zeroY} x2={CHART_W - PAD_R} y2={zeroY}
          stroke={colors.mutedForeground} strokeWidth={1} strokeDasharray="3,3" />
      )}
      <Path d={gp} fill="url(#equityGrad)" />
      <Path d={p} fill="none" stroke={lineColor} strokeWidth={2.5} />
      {yLabels.map((v, i) => {
        const y = toY(v);
        const label = Math.abs(v) >= 1_000_000
          ? `${(v / 1_000_000).toFixed(1)}M`
          : Math.abs(v) >= 1_000
            ? `${(v / 1_000).toFixed(0)}K`
            : `${Math.round(v)}`;
        return (
          <SvgText key={i} x={PAD_L - 4} y={y + 3} fontSize={8}
            fill={colors.mutedForeground} textAnchor="end">
            {label}
          </SvgText>
        );
      })}
    </Svg>
  );
}

export default function ChartScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { trades, accounts } = useTrades();
  const [accountFilter, setAccountFilter] = useState<string | null>(null);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const filteredTrades = useMemo(
    () => accountFilter ? trades.filter((t) => t.accountId === accountFilter) : trades,
    [trades, accountFilter]
  );

  const { equityData, monthlyData, stats } = useMemo(() => {
    const exitEvents: { date: string; pnl: number }[] = [];
    for (const t of filteredTrades) {
      const r = calcTradeResult(t);
      for (const ex of t.exits) {
        if (!ex.date) continue;
        const exPnL = (ex.price - r.avgBuy) * ex.quantity;
        exitEvents.push({ date: ex.date, pnl: exPnL });
      }
    }
    exitEvents.sort((a, b) => a.date.localeCompare(b.date));

    let cum = 0;
    const equityData = exitEvents.map((e) => {
      cum += e.pnl;
      return { date: e.date, cumPnL: cum };
    });

    const monthMap: Record<string, number> = {};
    for (const e of exitEvents) {
      const ym = e.date.slice(0, 7);
      monthMap[ym] = (monthMap[ym] ?? 0) + e.pnl;
    }
    const monthlyData = Object.entries(monthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([ym, pnl]) => ({ label: ym.slice(5), pnl }));

    let wins = 0, losses = 0, totalPnL = 0;
    for (const t of filteredTrades) {
      const r = calcTradeResult(t);
      if (r.totalSold > 0) {
        totalPnL += r.realizedPnL;
        if (r.realizedPnL >= 0) wins++; else losses++;
      }
    }
    const total = wins + losses;
    const winRate = total > 0 ? (wins / total) * 100 : 0;

    return { equityData, monthlyData, stats: { wins, losses, total, winRate, totalPnL } };
  }, [filteredTrades]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPadding + 16, paddingBottom: bottomPadding + 100, gap: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: colors.text }]}>차트</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow} keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={() => setAccountFilter(null)}
          style={[styles.chip, { backgroundColor: accountFilter === null ? colors.primary : colors.card, borderColor: accountFilter === null ? colors.primary : colors.border }]}
        >
          <Text style={[styles.chipText, { color: accountFilter === null ? colors.primaryForeground : colors.mutedForeground }]}>전체 계좌</Text>
        </Pressable>
        {accounts.map((acc, idx) => {
          const acColor = ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length];
          const isActive = accountFilter === acc.id;
          return (
            <Pressable
              key={acc.id}
              onPress={() => setAccountFilter(isActive ? null : acc.id)}
              style={[styles.chip, { backgroundColor: isActive ? acColor + "22" : colors.card, borderColor: isActive ? acColor : colors.border }]}
            >
              <View style={[styles.chipDot, { backgroundColor: acColor }]} />
              <Text style={[styles.chipText, { color: isActive ? acColor : colors.mutedForeground }]}>{acc.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>거래 요약</Text>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>총 실현손익</Text>
            <Text style={[styles.statValue, { color: stats.totalPnL >= 0 ? colors.profit : colors.loss }]}>
              {stats.totalPnL >= 0 ? "+" : ""}{formatKRW(stats.totalPnL)}
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>승률</Text>
            <Text style={[styles.statValue, { color: stats.winRate >= 50 ? colors.profit : colors.loss }]}>
              {stats.total > 0 ? `${stats.winRate.toFixed(1)}%` : "—"}
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>종료 거래</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {stats.total}건
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>익절 / 손절</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              <Text style={{ color: colors.profit }}>{stats.wins}</Text>
              <Text style={{ color: colors.mutedForeground }}> / </Text>
              <Text style={{ color: colors.loss }}>{stats.losses}</Text>
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>누적 손익 곡선</Text>
          {equityData.length > 0 && (
            <Text style={[styles.cardSub, { color: stats.totalPnL >= 0 ? colors.profit : colors.loss }]}>
              {stats.totalPnL >= 0 ? "+" : ""}{formatKRW(stats.totalPnL)}
            </Text>
          )}
        </View>
        <EquityCurveChart data={equityData} />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>월별 손익</Text>
          <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>최근 12개월</Text>
        </View>
        {monthlyData.length === 0 ? (
          <View style={styles.emptyChart}>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              거래를 기록하면 월별 손익이 표시됩니다
            </Text>
          </View>
        ) : (
          <>
            <MonthlyBarChart data={monthlyData} />
            <View style={styles.monthList}>
              {[...monthlyData].reverse().map((d, i) => (
                <View key={i} style={[styles.monthRow, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.monthLabel, { color: colors.mutedForeground }]}>{d.label}월</Text>
                  <Text style={[styles.monthPnL, { color: d.pnl >= 0 ? colors.profit : colors.loss }]}>
                    {d.pnl >= 0 ? "+" : ""}{formatKRW(d.pnl)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 28, fontWeight: "700" as const, letterSpacing: -0.5, paddingHorizontal: 20 },
  chipRow: { flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingVertical: 2 },
  chip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  chipText: { fontSize: 12, fontWeight: "600" as const },
  card: { marginHorizontal: 20, borderRadius: 20, borderWidth: 1, padding: 16, gap: 12 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardTitle: { fontSize: 16, fontWeight: "700" as const },
  cardSub: { fontSize: 13, fontWeight: "600" as const },
  statsRow: { flexDirection: "row", alignItems: "center" },
  statItem: { flex: 1, alignItems: "center", gap: 4 },
  statDivider: { width: 1, height: 36 },
  statLabel: { fontSize: 10, fontWeight: "500" as const, textAlign: "center" },
  statValue: { fontSize: 13, fontWeight: "700" as const, textAlign: "center" },
  emptyChart: { height: 120, alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 13, textAlign: "center" },
  monthList: { gap: 0, marginTop: 4 },
  monthRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  monthLabel: { fontSize: 13 },
  monthPnL: { fontSize: 13, fontWeight: "700" as const },
});
