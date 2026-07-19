import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path, Circle, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { C, CATEGORIES } from '../theme';
import { getWeekTransactions } from '../db/queries';

const ALL_CATS = [
  { name: 'Food',      color: C.green  },
  { name: 'Transport', color: C.blue   },
  { name: 'Utilities', color: C.amber  },
  { name: 'Wants',     color: C.pink   },
  { name: 'Groceries', color: C.purple },
];

// ─── Styles ───────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: C.bg },
  weekNav:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  weekLbl:    { fontSize: 15, fontWeight: '500', color: C.text },
  weekBtn:    { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: C.surf1, borderWidth: 0.5, borderColor: C.border, borderRadius: 8, paddingVertical: 5, paddingHorizontal: 10 },
  weekBtnOff: { opacity: 0.3 },
  weekBtnTxt: { fontSize: 12, color: C.text },
  chartWrap:  { alignItems: 'center', paddingVertical: 4 },
  tapHint:    { fontSize: 11, color: C.textMute, marginTop: 2, marginBottom: 8 },
  days:       { paddingHorizontal: 16, paddingBottom: 20 },
  dayHdr:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderTopWidth: 0.5, borderTopColor: 'rgba(255,255,255,0.05)' },
  dayLeft:    { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dayDate:    { fontSize: 12, color: C.textMute, textTransform: 'uppercase', letterSpacing: 0.3 },
  todayBadge: { backgroundColor: C.greenDark, borderRadius: 99, paddingHorizontal: 6, paddingVertical: 1 },
  todayTxt:   { fontSize: 10, color: C.green },
  dayTotal:   { fontSize: 12, fontWeight: '500', color: C.textSec },
  emptyDay:   { fontSize: 11, color: C.textMute, paddingBottom: 8 },
  txnRow:     { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.05)' },
  ico:        { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  txnName:    { fontSize: 13, fontWeight: '500', color: C.text },
  catTag:     { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99, marginTop: 2 },
  catTxt:     { fontSize: 10 },
  txnAmt:     { fontSize: 13, fontWeight: '500', color: C.red },
});

// ─── Arc helpers ──────────────────────────────────────────────────────────────
function polar(cx, cy, r, deg) {
  const rad = (deg - 90) * (Math.PI / 180);
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx, cy, outerR, innerR, startDeg, endDeg) {
  const end   = Math.min(endDeg, startDeg + 359.99);
  const large = end - startDeg > 180 ? 1 : 0;
  const o1 = polar(cx, cy, outerR, startDeg);
  const o2 = polar(cx, cy, outerR, end);
  const i2 = polar(cx, cy, innerR, end);
  const i1 = polar(cx, cy, innerR, startDeg);
  return [
    `M ${o1.x.toFixed(2)} ${o1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${large} 1 ${o2.x.toFixed(2)} ${o2.y.toFixed(2)}`,
    `L ${i2.x.toFixed(2)} ${i2.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${i1.x.toFixed(2)} ${i1.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

// ─── Donut chart ──────────────────────────────────────────────────────────────
function DonutChart({ cats, total }) {
  const [selected, setSelected] = useState(null);

  const SIZE  = 260;
  const CX    = SIZE / 2;
  const CY    = SIZE / 2;
  const OUTER = 108;
  const INNER = 80;
  const GAP   = 2;

  const spendCats  = cats.filter(c => c.amount > 0);
  const grandTotal = spendCats.reduce((s, c) => s + c.amount, 0);

  let angle = 0;
  const segments = spendCats.map((cat, i) => {
    const pct   = grandTotal > 0 ? cat.amount / grandTotal : 0;
    const sweep = pct * 360 - GAP;
    const start = angle + GAP / 2;
    const end   = angle + sweep + GAP / 2;
    angle += pct * 360;
    return { ...cat, start, end, i };
  });

  const activeSeg   = selected !== null ? segments[selected] : null;
  const centerColor = activeSeg ? activeSeg.color : C.text;
  const centerAmt   = activeSeg ? activeSeg.amount : total;
  const centerName  = activeSeg ? activeSeg.name   : 'this week';

  return (
    <View style={st.chartWrap}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        {/* Background track */}
        <Circle
          cx={CX} cy={CY}
          r={(OUTER + INNER) / 2}
          fill="none"
          stroke={C.surf1}
          strokeWidth={OUTER - INNER}
        />

        {/* Segments — onPressIn fires instantly on touch, no delay */}
        {segments.map((seg, i) => (
          <Path
            key={seg.name}
            d={arcPath(CX, CY, OUTER, INNER, seg.start, seg.end)}
            fill={seg.color}
            opacity={selected !== null && selected !== i ? 0.25 : 1}
            onPressIn={() => setSelected(prev => prev === i ? null : i)}
          />
        ))}

        {/* ₹ symbol */}
        <SvgText
          x={CX} y={CY - 22}
          textAnchor="middle"
          fill={C.textMute}
          fontSize={13}
        >
          ₹
        </SvgText>

        {/* Amount */}
        <SvgText
          x={CX} y={CY + 12}
          textAnchor="middle"
          fill={centerColor}
          fontSize={28}
          fontWeight="600"
        >
          {centerAmt.toLocaleString('en-IN')}
        </SvgText>

        {/* Label */}
        <SvgText
          x={CX} y={CY + 32}
          textAnchor="middle"
          fill={C.textMute}
          fontSize={12}
        >
          {centerName}
        </SvgText>
      </Svg>

      <Text style={st.tapHint}>
        {selected !== null ? 'Tap again to deselect' : 'Tap a segment to see spend'}
      </Text>
    </View>
  );
}

// ─── Collapsible day row ──────────────────────────────────────────────────────
function DayRow({ day }) {
  const [open, setOpen] = useState(day.isToday);

  return (
    <View>
      <TouchableOpacity style={st.dayHdr} onPress={() => setOpen(o => !o)}>
        <View style={st.dayLeft}>
          <Text style={st.dayDate}>{day.date}</Text>
          {day.isToday && (
            <View style={st.todayBadge}>
              <Text style={st.todayTxt}>today</Text>
            </View>
          )}
        </View>
        <Text style={st.dayTotal}>
          {day.total > 0 ? `₹${day.total.toLocaleString('en-IN')}` : '—'}
        </Text>
      </TouchableOpacity>

      {open && (
        <View>
          {day.txns.length === 0 ? (
            <Text style={st.emptyDay}>No transactions</Text>
          ) : (
            day.txns.map((t, i) => {
              const info  = CATEGORIES[t.category] ?? { icon: '💳', color: C.textSec, dark: C.surf2 };
              const dark  = t.darkColor  ?? info.dark;
              const color = t.color ?? info.color;
              return (
                <View
                  key={t.id}
                  style={[st.txnRow, i === day.txns.length - 1 && { borderBottomWidth: 0 }]}
                >
                  <View style={[st.ico, { backgroundColor: dark }]}>
                    <Text style={{ fontSize: 15 }}>{t.icon ?? info.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.txnName}>{t.merchant}</Text>
                    <View style={[st.catTag, { backgroundColor: dark }]}>
                      <Text style={[st.catTxt, { color }]}>{t.category}</Text>
                    </View>
                  </View>
                  <Text style={st.txnAmt}>₹{t.amount.toLocaleString('en-IN')}</Text>
                </View>
              );
            })
          )}
        </View>
      )}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function HistoryScreen() {
  const [weekIdx,  setWeekIdx]  = useState(0);
  const [weekData, setWeekData] = useState({
    grouped: {}, catTotals: [], weekTotal: 0, start: null, end: null,
  });

  useFocusEffect(
    useCallback(() => { loadWeek(weekIdx); }, [weekIdx])
  );

  async function loadWeek(offset) {
    const data = await getWeekTransactions(offset);
    setWeekData(data);
  }

  // Build ordered day list from week start (most recent first)
  const days = [];
  if (weekData.start) {
    const startDate = new Date(weekData.start + 'T00:00:00');
    for (let i = 6; i >= 0; i--) {
      const d    = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key  = d.toISOString().split('T')[0];
      const txns = weekData.grouped[key] ?? [];
      const tot  = txns.filter(t => !t.needsTagging).reduce((s, t) => s + t.amount, 0);
      days.push({
        date:    d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
        isToday: key === new Date().toISOString().split('T')[0],
        total:   tot,
        txns,
      });
    }
  }

  // Merge DB spend into ALL_CATS so chart always shows all categories
  const cats = ALL_CATS.map(ac => {
    const match = weekData.catTotals.find(c => c.category === ac.name);
    return { ...ac, amount: match?.amount ?? 0 };
  });

  const weekLabel =
    weekIdx === 0 ? 'This week' :
    weekIdx === 1 ? 'Last week' :
    `${weekIdx} weeks ago`;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Week navigator */}
        <View style={st.weekNav}>
          <TouchableOpacity
            style={[st.weekBtn, weekIdx >= 11 && st.weekBtnOff]}
            onPress={() => setWeekIdx(i => i + 1)}
            disabled={weekIdx >= 11}
          >
            <Ionicons name="chevron-back" size={13} color={C.text} />
            <Text style={st.weekBtnTxt}>Prev</Text>
          </TouchableOpacity>

          <Text style={st.weekLbl}>{weekLabel}</Text>

          <TouchableOpacity
            style={[st.weekBtn, weekIdx <= 0 && st.weekBtnOff]}
            onPress={() => setWeekIdx(i => Math.max(i - 1, 0))}
            disabled={weekIdx <= 0}
          >
            <Text style={st.weekBtnTxt}>Next</Text>
            <Ionicons name="chevron-forward" size={13} color={C.text} />
          </TouchableOpacity>
        </View>

        {/* Donut */}
        <DonutChart cats={cats} total={weekData.weekTotal} />

        {/* Days */}
        <View style={st.days}>
          {days.map((day, i) => <DayRow key={i} day={day} />)}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}