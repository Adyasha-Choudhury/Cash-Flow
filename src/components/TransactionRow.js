import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, CATEGORIES } from '../theme';

export default function TransactionRow({ txn, onTagPress }) {
  const catInfo = txn.category ? CATEGORIES[txn.category] : null;

  return (
    <View style={s.row}>
      <View style={[s.ico, { backgroundColor: catInfo?.dark ?? C.surf2 }]}>
        {txn.needsTagging
          ? <Ionicons name="person-outline" size={16} color={C.textSec} />
          : <Text style={s.emoji}>{catInfo?.icon ?? '💳'}</Text>
        }
      </View>

      <View style={s.mid}>
        <Text style={s.name}>{txn.merchant}</Text>
        {txn.needsTagging ? (
          <View style={s.flagRow}>
            <View style={s.flag}>
              <Ionicons name="help-circle-outline" size={10} color={C.amber} />
              <Text style={s.flagText}> Needs tagging</Text>
            </View>
            <TouchableOpacity onPress={onTagPress}>
              <Text style={s.tagBtn}>Tag it</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[s.catTag, { backgroundColor: catInfo?.dark }]}>
            <Text style={[s.catText, { color: catInfo?.color }]}>
              {txn.category}
            </Text>
          </View>
        )}
      </View>

      <Text style={s.amt}>₹{txn.amount.toLocaleString('en-IN')}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  row:      { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.05)' },
  ico:      { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  emoji:    { fontSize: 16 },
  mid:      { flex: 1 },
  name:     { fontSize: 13, fontWeight: '500', color: C.text },
  flagRow:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  flag:     { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1A0E', borderWidth: 0.5, borderColor: '#6B4A1A', borderRadius: 99, paddingHorizontal: 7, paddingVertical: 2 },
  flagText: { fontSize: 10, color: C.amber },
  tagBtn:   { fontSize: 10, color: C.blue },
  catTag:   { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, marginTop: 3 },
  catText:  { fontSize: 10 },
  amt:      { fontSize: 14, fontWeight: '500', color: C.red },
});