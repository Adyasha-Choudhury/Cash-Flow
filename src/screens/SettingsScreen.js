import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Switch,
  TextInput, StyleSheet, Modal, KeyboardAvoidingView,
  Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import {
  getSettings, saveSettings,
  getCategoryThresholds, saveCategoryThresholds,
  getCategories,
} from '../db/queries';

// ─── Styles ───────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: C.bg },
  heading:    { fontSize: 20, fontWeight: '500', color: C.text, padding: 20, paddingBottom: 10 },
  sec:        { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 5, fontSize: 11, color: C.textMute, letterSpacing: 0.5 },
  card:       { marginHorizontal: 16, backgroundColor: C.surf1, borderWidth: 0.5, borderColor: C.border, borderRadius: 12, overflow: 'hidden' },
  row:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 13 },
  rowBorder:  { borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.05)' },
  lbl:        { fontSize: 13, color: C.text },
  sub:        { fontSize: 11, color: C.textSec, marginTop: 2 },
  val:        { fontSize: 13, color: C.textSec },
  valRow:     { flexDirection: 'row', alignItems: 'center', gap: 5 },
  modeOpt:    { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  modeOptSel: { backgroundColor: '#0F3D2A60' },
  radio:      { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: C.textMute, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  radioSel:   { borderColor: C.green, backgroundColor: C.green },
  radioInner: { width: 7, height: 7, borderRadius: 99, backgroundColor: '#fff' },
  catLeft:    { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot:        { width: 8, height: 8, borderRadius: 4 },
  pillWrap:   { flexDirection: 'row', flexWrap: 'wrap', padding: 10 },
  pill:       { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 99, borderWidth: 0.5, borderColor: C.border, margin: 3 },
  pillTxt:    { fontSize: 12, fontWeight: '500', color: C.text },
  addPill:    { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 99, borderWidth: 0.5, borderColor: 'rgba(55,138,221,0.4)', borderStyle: 'dashed', margin: 3 },
  addPillTxt: { fontSize: 12, color: C.blue },
});

const em = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' },
  wrap:    { flex: 1, justifyContent: 'center', paddingHorizontal: 32 },
  box:     { backgroundColor: C.surf1, borderRadius: 14, padding: 20, borderWidth: 0.5, borderColor: C.border },
  label:   { fontSize: 13, color: C.textSec, marginBottom: 10 },
  input:   { backgroundColor: C.surf2, borderRadius: 8, padding: 12, fontSize: 18, color: C.text, fontWeight: '500', marginBottom: 16 },
  btns:    { flexDirection: 'row', gap: 10 },
  cancel:  { flex: 1, padding: 12, borderRadius: 8, backgroundColor: C.surf2, alignItems: 'center' },
  save:    { flex: 1, padding: 12, borderRadius: 8, backgroundColor: C.green, alignItems: 'center' },
});

// ─── Unified edit modal — handles both text and number fields ─────────────────
function EditModal({ visible, label, value, keyboardType, onSave, onClose }) {
  const [val, setVal] = useState('');

  React.useEffect(() => {
    if (visible) setVal(String(value ?? ''));
  }, [visible, value]);

  function handleSave() {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (keyboardType === 'numeric') {
      const num = parseFloat(trimmed);
      if (!isNaN(num)) onSave(num);
    } else {
      onSave(trimmed);
    }
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={em.overlay} activeOpacity={1} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={em.wrap}
        pointerEvents="box-none"
      >
        <View style={em.box}>
          <Text style={em.label}>{label}</Text>
          <TextInput
            style={em.input}
            value={val}
            onChangeText={setVal}
            keyboardType={keyboardType ?? 'default'}
            autoFocus
            selectTextOnFocus
            placeholderTextColor={C.textMute}
            onSubmitEditing={handleSave}
            returnKeyType="done"
          />
          <View style={em.btns}>
            <TouchableOpacity style={em.cancel} onPress={onClose}>
              <Text style={{ color: C.textSec, fontSize: 14 }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={em.save} onPress={handleSave}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '500' }}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function SettingsScreen() {
  const [settings,       setSettings]       = useState({
    userName: '', mode: 'automatic',
    stipend: 0, savings: 0, dailyTarget: 500, monthlyThreshold: 10000,
  });
  const [thresholds,     setThresholds]     = useState({});
  const [categories,     setCategories]     = useState([]);
  const [untaggedNotif,  setUntaggedNotif]  = useState(true);
  const [thresholdNotif, setThresholdNotif] = useState(true);
  const [editModal,      setEditModal]      = useState(null);
  // editModal shape: { label, key, value, keyboardType, type }
  // type: 'settings' | 'threshold' | 'name'

  useFocusEffect(
    useCallback(() => { loadData(); }, [])
  );

  async function loadData() {
    try {
      const [s, t, cats] = await Promise.all([
        getSettings(),
        getCategoryThresholds(),
        getCategories(),
      ]);
      if (s) setSettings(s);
      setThresholds(t);
      setCategories(cats);
    } catch (e) {
      console.error('Error loading settings:', e);
    }
  }

  function openEdit(label, key, value, keyboardType, type) {
    setEditModal({ label, key, value, keyboardType, type });
  }

  async function handleSave(val) {
    if (!editModal) return;
    try {
      if (editModal.type === 'name') {
        setSettings(prev => ({ ...prev, userName: val }));
        await saveSettings({ userName: val });
      } else if (editModal.type === 'settings') {
        setSettings(prev => ({ ...prev, [editModal.key]: val }));
        await saveSettings({ [editModal.key]: val });
      } else if (editModal.type === 'threshold') {
        const updated = { ...thresholds, [editModal.key]: val };
        setThresholds(updated);
        await saveCategoryThresholds(updated);
      }
    } catch (e) {
      console.error('Error saving:', e);
      Alert.alert('Error', 'Could not save. Please try again.');
    }
  }

  async function handleMode(mode) {
    try {
      setSettings(prev => ({ ...prev, mode }));
      await saveSettings({ mode });
    } catch (e) {
      console.error('Error saving mode:', e);
    }
  }

  const BUDGET_ROWS = [
    { key: 'monthlyThreshold', label: 'Monthly spend threshold' },
    { key: 'savings',          label: 'Savings target' },
    { key: 'dailyTarget',      label: 'Daily spend target' },
    { key: 'stipend',          label: 'Monthly stipend' },
  ];

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={st.heading}>Settings</Text>

        {/* ── Profile ───────────────────────────────────────────────── */}
        <Text style={st.sec}>PROFILE</Text>
        <View style={st.card}>
          <TouchableOpacity
            style={st.row}
            onPress={() => openEdit('Your name', 'userName', settings.userName, 'default', 'name')}
          >
            <Text style={st.lbl}>Your name</Text>
            <View style={st.valRow}>
              <Text style={st.val}>{settings.userName || 'Tap to set'}</Text>
              <Ionicons name="pencil-outline" size={12} color={C.textMute} />
            </View>
          </TouchableOpacity>
        </View>

        {/* ── Tracking mode ─────────────────────────────────────────── */}
        <Text style={st.sec}>TRACKING MODE</Text>
        <View style={st.card}>
          {[
            { id: 'automatic', label: 'Automatic',   sub: 'SMS parsed + manual entry for gaps' },
            { id: 'manual',    label: 'Manual only', sub: 'Log every transaction yourself' },
          ].map((opt, i, arr) => (
            <TouchableOpacity
              key={opt.id}
              style={[
                st.modeOpt,
                i < arr.length - 1 && st.rowBorder,
                settings.mode === opt.id && st.modeOptSel,
              ]}
              onPress={() => handleMode(opt.id)}
            >
              <View style={[st.radio, settings.mode === opt.id && st.radioSel]}>
                {settings.mode === opt.id && <View style={st.radioInner} />}
              </View>
              <View>
                <Text style={st.lbl}>{opt.label}</Text>
                <Text style={st.sub}>{opt.sub}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Budget & thresholds ───────────────────────────────────── */}
        <Text style={st.sec}>BUDGET & THRESHOLDS</Text>
        <View style={st.card}>
          {BUDGET_ROWS.map((item, i, arr) => (
            <TouchableOpacity
              key={item.key}
              style={[st.row, i < arr.length - 1 && st.rowBorder]}
              onPress={() => openEdit(item.label, item.key, settings[item.key], 'numeric', 'settings')}
            >
              <Text style={st.lbl}>{item.label}</Text>
              <View style={st.valRow}>
                <Text style={st.val}>₹{(settings[item.key] ?? 0).toLocaleString('en-IN')}</Text>
                <Ionicons name="pencil-outline" size={12} color={C.textMute} />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Category thresholds ───────────────────────────────────── */}
        <Text style={st.sec}>CATEGORY THRESHOLDS</Text>
        <View style={st.card}>
          {categories.map((cat, i) => (
            <TouchableOpacity
              key={cat.name}
              style={[st.row, i < categories.length - 1 && st.rowBorder]}
              onPress={() => openEdit(`${cat.name} threshold`, cat.name, thresholds[cat.name], 'numeric', 'threshold')}
            >
              <View style={st.catLeft}>
                <View style={[st.dot, { backgroundColor: cat.color }]} />
                <Text style={st.lbl}>{cat.name}</Text>
              </View>
              <View style={st.valRow}>
                <Text style={st.val}>₹{(thresholds[cat.name] ?? 0).toLocaleString('en-IN')}</Text>
                <Ionicons name="pencil-outline" size={12} color={C.textMute} />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Categories ────────────────────────────────────────────── */}
        <Text style={st.sec}>CATEGORIES</Text>
        <View style={st.card}>
          <View style={st.pillWrap}>
            {categories.map(cat => (
              <View key={cat.name} style={st.pill}>
                <View style={[st.dot, { backgroundColor: cat.color }]} />
                <Text style={st.pillTxt}>{cat.name}</Text>
              </View>
            ))}
            <TouchableOpacity style={st.addPill}>
              <Ionicons name="add" size={13} color={C.blue} />
              <Text style={st.addPillTxt}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Notifications ─────────────────────────────────────────── */}
        <Text style={st.sec}>NOTIFICATIONS</Text>
        <View style={st.card}>
          {[
            { label: 'Untagged banner',  sub: 'Show in-app when tagging is needed',    val: untaggedNotif,  set: setUntaggedNotif  },
            { label: 'Threshold alerts', sub: 'Notify at 80% of a category threshold', val: thresholdNotif, set: setThresholdNotif },
          ].map((item, i, arr) => (
            <View key={item.label} style={[st.row, i < arr.length - 1 && st.rowBorder]}>
              <View style={{ flex: 1 }}>
                <Text style={st.lbl}>{item.label}</Text>
                <Text style={st.sub}>{item.sub}</Text>
              </View>
              <Switch
                value={item.val}
                onValueChange={item.set}
                trackColor={{ false: C.surf2, true: C.green }}
                thumbColor="#fff"
              />
            </View>
          ))}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      <EditModal
        visible={!!editModal}
        label={editModal?.label ?? ''}
        value={editModal?.value ?? ''}
        keyboardType={editModal?.keyboardType ?? 'default'}
        onSave={handleSave}
        onClose={() => setEditModal(null)}
      />
    </SafeAreaView>
  );
}