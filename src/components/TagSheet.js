import React, { useState } from 'react';
import {
  Modal, View, Text, TouchableOpacity, TextInput,
  StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { C, CATEGORIES } from '../theme';

export default function TagSheet({ visible, txn, onConfirm, onNotExpense, onClose }) {
  const [selected, setSelected] = useState(null);
  const [note, setNote]         = useState('');

  const handleConfirm = () => {
    if (!selected) return;
    onConfirm(selected, note);
    setSelected(null);
    setNote('');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={s.container}
      >
        <View style={s.sheet}>
          <View style={s.handle} />

          <Text style={s.title}>What was this for?</Text>
          {txn && (
            <Text style={s.sub}>
              {txn.merchant} · ₹{txn.amount}
            </Text>
          )}

          <View style={s.catGrid}>
            {Object.entries(CATEGORIES).map(([name, info]) => (
              <TouchableOpacity
                key={name}
                style={[
                  s.catBtn,
                  selected === name && {
                    borderColor:     info.color,
                    backgroundColor: info.dark,
                  },
                ]}
                onPress={() => setSelected(name)}
              >
                <View style={[s.catDot, { backgroundColor: info.color }]} />
                <Text style={s.catBtnText}>{name}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={s.addCatBtn}>
              <Text style={s.addCatText}>+ New category</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={s.noteInput}
            placeholder="Add a note — e.g. dinner at Saravana Bhavan"
            placeholderTextColor={C.textMute}
            value={note}
            onChangeText={setNote}
            multiline
          />

          <TouchableOpacity onPress={onNotExpense}>
            <Text style={s.notExpense}>Not an expense — remove from total</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.confirmBtn, !selected && { opacity: 0.4 }]}
            onPress={handleConfirm}
            disabled={!selected}
          >
            <Text style={s.confirmText}>Confirm</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay:     { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.65)' },
  container:   { position: 'absolute', bottom: 0, left: 0, right: 0 },
  sheet:       { backgroundColor: C.surf1, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 36 },
  handle:      { width: 36, height: 3, backgroundColor: '#3A3A38', borderRadius: 99, alignSelf: 'center', marginBottom: 14 },
  title:       { fontSize: 15, fontWeight: '500', color: C.text, marginBottom: 4 },
  sub:         { fontSize: 11, color: C.textSec, marginBottom: 12 },
  catGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  catBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: C.surf2 },
  catDot:      { width: 6, height: 6, borderRadius: 3 },
  catBtnText:  { fontSize: 12, color: C.text, fontWeight: '500' },
  addCatBtn:   { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.2)', borderStyle: 'dashed' },
  addCatText:  { fontSize: 12, color: C.textSec },
  noteInput:   { backgroundColor: C.surf2, borderWidth: 0.5, borderColor: C.border, borderRadius: 8, color: C.text, fontSize: 12, padding: 10, minHeight: 44, marginBottom: 12, textAlignVertical: 'top' },
  notExpense:  { textAlign: 'center', fontSize: 12, color: C.textSec, marginBottom: 12, textDecorationLine: 'underline' },
  confirmBtn:  { backgroundColor: C.green, borderRadius: 10, padding: 14, alignItems: 'center' },
  confirmText: { fontSize: 14, fontWeight: '500', color: '#fff' },
});