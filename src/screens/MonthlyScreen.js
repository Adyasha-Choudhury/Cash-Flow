import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import {
  getMonthlyData,
  getCategories,
  getSettings,
  getCategoryThresholds,
} from '../db/queries';

// ─── Styles defined first so every component below can access them ─────────────
const st = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: C.bg },
  header:      { padding: 20, paddingBottom: 12 },
  monthTxt:    { fontSize: 11, color: C.textMute, marginBottom: 4 },
  totalTxt:    { fontSize: 28, fontWeight: '500', color: C.text, letterSpacing: -0.5 },
  totalSub:    { fontSize: 14, fontWeight: '400', color: C.textSec },
  subTxt:      { fontSize: 11, color: C.textMute, marginTop: 3 },
  card:        { marginHorizontal: 16, marginBottom: 6, padding: 14, borderRadius: 12, backgroundColor: C.surf1, borderWidth: 0.5, borderColor: C.border },
  cardRow:     { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  cardLbl:     { fontSize: 12, color: C.textSec },
  cardVal:     { fontSize: 12, fontWeight: '500', color: C.text },
  progBg:      { height: 5, backgroundColor: C.surf2, borderRadius: 99, overflow: 'hidden' },
  progFill:    { height: '100%', borderRadius: 99 },
  progStatus:  { fontSize: 11, marginTop: 6 },
  secLbl:      { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6, fontSize: 11, color: C.textMute, letterSpacing: 0.4 },
  catGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginBottom: 4 },
  catCard:     { width: '47.5%', backgroundColor: C.surf1, borderWidth: 0.5, borderColor: C.border, borderRadius: 12, padding: 12 },
  catTop:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  catNameRow:  { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot:         { width: 7, height: 7, borderRadius: 99 },
  catName:     { fontSize: 11, color: C.textSec },
  catAmt:      { fontSize: 18, fontWeight: '500', color: C.text },
  catBud:      { fontSize: 10, color: C.textMute, marginTop: 1 },
  miniBar:     { height: 3, backgroundColor: C.surf2, borderRadius: 99, overflow: 'hidden', marginTop: 7 },
  miniFill:    { height: '100%', borderRadius: 99 },
  merchantBox: { marginHorizontal: 16, marginBottom: 16, backgroundColor: C.surf1, borderWidth: 0.5, borderColor: C.border, borderRadius: 12, overflow: 'hidden' },
  merch:       { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.05)' },
  merIco:      { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  merInfo:     { flex: 1 },
  merName:     { fontSize: 13, fontWeight: '500', color: C.text },
  merSub:      { fontSize: 11, color: C.textSec },
  merAmt:      { fontSize: 14, fontWeight: '500', color: C.red },
  drillBack:   { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, paddingBottom: 8 },
  drillTitle:  { fontSize: 17, fontWeight: '500', color: C.text },
  drillSub:    { fontSize: 13, color: C.textSec, paddingHorizontal: 16, paddingBottom: 10 },
  emptyTxt:    { color: C.textMute, fontSize: 13, padding: 16 },
});

// ─── Category drill-down ──────────────────────────────────────────────────────
function CategoryDrill({ cat, transactions, onBack }) {
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  const month = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <TouchableOpacity style={st.drillBack} onPress={onBack}>
        <Ionicons name="arrow-back" size={20} color={C.text} />
        <Text style={st.drillTitle}>{cat.name}</Text>
      </TouchableOpacity>
      <Text style={st.drillSub}>₹{total.toLocaleString('en-IN')} · {month}</Text>
      <ScrollView style={{ paddingHorizontal: 16 }}>
        {transactions.length === 0 ? (
          <Text style={st.emptyTxt}>No transactions this month.</Text>
        ) : (
          transactions.map((t, i) => (
            <View
              key={t.id}
              style={[st.merch, i === transactions.length - 1 && { borderBottomWidth: 0 }]}
            >
              <View style={[st.merIco, { backgroundColor: cat.darkColor ?? C.surf2 }]}>
                <Text style={{ fontSize: 16 }}>{cat.icon ?? '💳'}</Text>
              </View>
              <View style={st.merInfo}>
                <Text style={st.merName}>{t.merchant}</Text>
                <Text style={st.merSub}>
                  {new Date(t.date + 'T00:00:00').toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short',
                  })}
                </Text>
              </View>
              <Text style={st.merAmt}>₹{t.amount.toLocaleString('en-IN')}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function MonthlyScreen() {
  const [data,       setData]       = useState(null);
  const [categories, setCategories] = useState([]);
  const [thresholds, setThresholds] = useState({});
  const [settings,   setSettings]   = useState({ monthlyThreshold: 10000 });
  const [drillData,  setDrillData]  = useState(null);

  useFocusEffect(
    useCallback(() => { loadData(); }, [])
  );

  async function loadData() {
    const [monthly, cats, thresh, sett] = await Promise.all([
      getMonthlyData(),
      getCategories(),
      getCategoryThresholds(),
      getSettings(),
    ]);
    setData(monthly);
    setCategories(cats);
    setThresholds(thresh);
    if (sett) setSettings(sett);
  }

  if (drillData) {
    return (
      <CategoryDrill
        cat={drillData.cat}
        transactions={drillData.transactions}
        onBack={() => setDrillData(null)}
      />
    );
  }

  if (!data) {
    return <SafeAreaView style={st.safe} edges={['top']} />;
  }

  const month      = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const threshold  = settings.monthlyThreshold || 10000;
  const pct        = Math.min(Math.round((data.total / threshold) * 100), 100);
  const left       = threshold - data.total;
  const barColor   = pct >= 90 ? C.red : pct >= 75 ? C.amber : C.green;

  // Merge all categories with their spend this month
  const catRows = categories.map(cat => {
    const spend = data.catSpend.find(c => c.category === cat.name);
    return {
      ...cat,
      spent:     spend?.spent ?? 0,
      threshold: thresholds[cat.name] ?? 0,
    };
  }).filter(c => c.spent > 0 || c.threshold > 0);

  function handleCatPress(cat) {
    const catTxns = (data.allTransactions ?? []).filter(t => t.category === cat.name);
    setDrillData({ cat, transactions: catTxns });
  }

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={st.header}>
          <Text style={st.monthTxt}>{month}</Text>
          <Text style={st.totalTxt}>
            ₹{data.total.toLocaleString('en-IN')}
            <Text style={st.totalSub}> spent</Text>
          </Text>
          <Text style={st.subTxt}>
            {data.daysIn} days in · ₹{left.toLocaleString('en-IN')} left of ₹{threshold.toLocaleString('en-IN')}
          </Text>
        </View>

        {/* Threshold card */}
        <View style={st.card}>
          <View style={st.cardRow}>
            <Text style={st.cardLbl}>Monthly threshold</Text>
            <Text style={st.cardVal}>
              ₹{data.total.toLocaleString('en-IN')} / ₹{threshold.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={st.progBg}>
            <View style={[st.progFill, { width: `${pct}%`, backgroundColor: barColor }]} />
          </View>
          <Text style={[st.progStatus, { color: barColor }]}>
            {pct}% used · {pct < 60 ? 'on track 🟢' : pct < 80 ? 'moderate ⚠️' : 'watch out 🔴'}
          </Text>
        </View>

        {/* Categories */}
        {catRows.length > 0 && (
          <>
            <Text style={st.secLbl}>BY CATEGORY — TAP TO SEE TRANSACTIONS</Text>
            <View style={st.catGrid}>
              {catRows.map(cat => {
                const p  = cat.threshold > 0 ? Math.min(Math.round((cat.spent / cat.threshold) * 100), 100) : 0;
                const fc = p >= 90 ? C.red : p >= 75 ? C.amber : cat.color;
                return (
                  <TouchableOpacity
                    key={cat.name}
                    style={st.catCard}
                    onPress={() => handleCatPress(cat)}
                  >
                    <View style={st.catTop}>
                      <View style={st.catNameRow}>
                        <View style={[st.dot, { backgroundColor: cat.color }]} />
                        <Text style={st.catName}>{cat.name}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={12} color={C.textMute} />
                    </View>
                    <Text style={st.catAmt}>₹{cat.spent.toLocaleString('en-IN')}</Text>
                    <Text style={st.catBud}>
                      {cat.threshold > 0
                        ? `Threshold ₹${cat.threshold.toLocaleString('en-IN')}`
                        : 'No threshold set'}
                    </Text>
                    {cat.threshold > 0 && (
                      <View style={st.miniBar}>
                        <View style={[st.miniFill, { width: `${p}%`, backgroundColor: fc }]} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {/* Top merchants */}
        {data.merchants.length > 0 && (
          <>
            <Text style={st.secLbl}>TOP MERCHANTS</Text>
            <View style={st.merchantBox}>
              {data.merchants.map((m, i) => (
                <View
                  key={i}
                  style={[st.merch, i === data.merchants.length - 1 && { borderBottomWidth: 0 }]}
                >
                  <View style={[st.merIco, { backgroundColor: m.darkColor ?? C.surf2 }]}>
                    <Text style={{ fontSize: 16 }}>{m.icon ?? '💳'}</Text>
                  </View>
                  <View style={st.merInfo}>
                    <Text style={st.merName}>{m.merchant}</Text>
                    <Text style={st.merSub}>
                      {m.txnCount} transaction{m.txnCount > 1 ? 's' : ''}
                    </Text>
                  </View>
                  <Text style={st.merAmt}>₹{m.total.toLocaleString('en-IN')}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}