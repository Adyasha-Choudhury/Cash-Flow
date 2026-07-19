import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { C, CATEGORIES } from '../theme';
import TagSheet       from '../components/TagSheet';
import TransactionRow from '../components/TransactionRow';
import {
  getTodayTransactions,
  tagTransaction,
  removeTransaction,
  getSettings,
} from '../db/queries';

// ─── Styles ───────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: C.bg },
  header:       { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  date:         { fontSize: 12, color: C.textMute, marginBottom: 14 },
  greeting:     { fontSize: 36, fontWeight: '700', color: C.textSec, lineHeight: 40 },
  greetingName: { fontSize: 36, fontWeight: '700', color: C.text,    lineHeight: 44, marginBottom: 18 },
  divider:      { height: 0.5, backgroundColor: 'rgba(255,255,255,0.07)', marginBottom: 18 },
  totalLabel:   { fontSize: 12, color: C.textMute, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  total:        { fontSize: 48, fontWeight: '600', color: C.text, letterSpacing: -1.5, lineHeight: 54 },
  sub:          { fontSize: 12, color: C.textMute, marginTop: 6, marginBottom: 12 },
  progBg:       { height: 4, backgroundColor: C.surf2, borderRadius: 99, overflow: 'hidden' },
  progFill:     { height: '100%', borderRadius: 99 },
  banner:       { marginHorizontal: 16, marginBottom: 10, backgroundColor: '#1E1A0E', borderWidth: 0.5, borderColor: '#6B4A1A', borderRadius: 10, padding: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bannerL:      { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bannerTxt:    { fontSize: 12, color: C.amber },
  bannerAction: { fontSize: 11, color: C.blue },
  chipsInner:   { paddingHorizontal: 16, gap: 6, flexDirection: 'row' },
  chip:         { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 99, backgroundColor: C.surf1, borderWidth: 0.5, borderColor: C.border },
  chipDot:      { width: 6, height: 6, borderRadius: 3 },
  chipTxt:      { fontSize: 11, fontWeight: '500', color: C.text },
  txnSection:   { paddingHorizontal: 16, paddingBottom: 20 },
  secLbl:       { fontSize: 11, color: C.textMute, paddingVertical: 8, letterSpacing: 0.5 },
  emptyTxt:     { color: C.textMute, fontSize: 13, paddingVertical: 12 },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function TodayScreen() {
  const [transactions, setTransactions] = useState([]);
  const [settings,     setSettings]     = useState({ userName: 'You', dailyTarget: 500 });
  const [sheetVisible, setSheetVisible] = useState(false);
  const [activeTxn,    setActiveTxn]    = useState(null);

  // Reload every time this tab comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    const [txns, s] = await Promise.all([
      getTodayTransactions(),
      getSettings(),
    ]);
    setTransactions(txns ?? []);
    if (s) setSettings(s);
  }

  // ── Derived values ──────────────────────────────────────────────────────────
  const tagged     = transactions.filter(t => !t.needsTagging);
  const untagged   = transactions.filter(t =>  t.needsTagging);
  const total      = tagged.reduce((sum, t) => sum + t.amount, 0);
  const target     = settings.dailyTarget || 500;
  const remaining  = target - total;
  const progPct    = Math.min((total / target) * 100, 100);
  const overBudget = total > target;

  const byCategory = {};
  tagged.forEach(t => {
    if (t.category) byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
  });

  const dateStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  // ── Sheet handlers ──────────────────────────────────────────────────────────
  const openSheet  = (txn) => { setActiveTxn(txn); setSheetVisible(true); };
  const closeSheet = ()    => { setSheetVisible(false); setActiveTxn(null); };

  async function handleConfirm(category, note) {
    await tagTransaction(activeTxn.id, category, note);
    closeSheet();
    loadData();
  }

  async function handleNotExpense() {
    await removeTransaction(activeTxn.id);
    closeSheet();
    loadData();
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Hero header */}
        <View style={st.header}>
          <Text style={st.date}>{dateStr}</Text>
          <Text style={st.greeting}>Hello,</Text>
          <Text style={st.greetingName}>{settings.userName} 👋</Text>
          <View style={st.divider} />
          <Text style={st.totalLabel}>spent today</Text>
          <Text style={st.total}>₹{total.toLocaleString('en-IN')}</Text>
          <Text style={st.sub}>
            {overBudget
              ? `₹${Math.abs(remaining).toLocaleString('en-IN')} over your daily target`
              : `₹${remaining.toLocaleString('en-IN')} left of ₹${target.toLocaleString('en-IN')} target`}
          </Text>
          <View style={st.progBg}>
            <View style={[
              st.progFill,
              { width: `${progPct}%`, backgroundColor: overBudget ? C.red : C.green },
            ]} />
          </View>
        </View>

        {/* Untagged banner */}
        {untagged.length > 0 && (
          <TouchableOpacity style={st.banner} onPress={() => openSheet(untagged[0])}>
            <View style={st.bannerL}>
              <Ionicons name="alert-circle" size={14} color={C.amber} />
              <Text style={st.bannerTxt}>
                {untagged.length} transaction{untagged.length > 1 ? 's' : ''} need tagging
              </Text>
            </View>
            <Text style={st.bannerAction}>Review</Text>
          </TouchableOpacity>
        )}

        {/* Category chips */}
        {Object.keys(byCategory).length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 10 }}
            contentContainerStyle={st.chipsInner}
          >
            {Object.entries(byCategory).map(([cat, amt]) => (
              <View key={cat} style={st.chip}>
                <View style={[st.chipDot, { backgroundColor: CATEGORIES[cat]?.color ?? C.textSec }]} />
                <Text style={st.chipTxt}>{cat}  ₹{amt}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Transaction list */}
        <View style={st.txnSection}>
          <Text style={st.secLbl}>TODAY</Text>
          {transactions.length === 0 ? (
            <Text style={st.emptyTxt}>No transactions yet today.</Text>
          ) : (
            transactions.map(txn => (
              <TransactionRow
                key={txn.id}
                txn={txn}
                onTagPress={() => openSheet(txn)}
              />
            ))
          )}
        </View>

      </ScrollView>

      <TagSheet
        visible={sheetVisible}
        txn={activeTxn}
        onConfirm={handleConfirm}
        onNotExpense={handleNotExpense}
        onClose={closeSheet}
      />
    </SafeAreaView>
  );
}