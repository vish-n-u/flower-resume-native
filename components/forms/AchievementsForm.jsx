import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Plus, Trash2, ChevronDown } from 'lucide-react-native'
import { useState } from 'react'
import FormField from './FormField'

const EMPTY = { title: '', description: '', date: '' }

export default function AchievementsForm({ data, onChange }) {
  const entries = data?.achievements || []
  const [expanded, setExpanded] = useState(0)

  const update = (i, field, value) =>
    onChange({ achievements: entries.map((e, idx) => idx === i ? { ...e, [field]: value } : e) })

  const add = () => {
    onChange({ achievements: [...entries, { ...EMPTY, id: Date.now() }] })
    setExpanded(entries.length)
  }

  const remove = (i) => {
    onChange({ achievements: entries.filter((_, idx) => idx !== i) })
    if (expanded === i) setExpanded(-1)
    else if (expanded > i) setExpanded(expanded - 1)
  }

  return (
    <View>
      {entries.length === 0 && (
        <Text style={s.emptyText}>No achievements added yet</Text>
      )}

      {entries.map((entry, index) => {
        const isExpanded = expanded === index

        if (!isExpanded) {
          return (
            <TouchableOpacity
              key={entry.id || index}
              style={s.collapsedCard}
              onPress={() => setExpanded(index)}
              activeOpacity={0.7}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle} numberOfLines={1}>
                  {entry.title || 'Achievement'}
                </Text>
                {entry.date ? (
                  <Text style={s.cardSub} numberOfLines={1}>{entry.date}</Text>
                ) : null}
              </View>
              <ChevronDown color="#94a3b8" size={18} />
            </TouchableOpacity>
          )
        }

        return (
          <View key={entry.id || index} style={s.expandedCard}>
            {/* Card header */}
            <View>
              <Text style={s.cardTitle} numberOfLines={1}>
                {entry.title || 'Achievement Title'}
              </Text>
              {entry.date ? (
                <Text style={s.cardSub}>{entry.date}</Text>
              ) : null}
            </View>

            {/* Edit fields */}
            <View style={{ marginTop: 14 }}>
              <FormField label="Title" value={entry.title} onChangeText={v => update(index, 'title', v)} placeholder="Best Developer Award" />
              <FormField label="Date" value={entry.date} onChangeText={v => update(index, 'date', v)} placeholder="2023" />
              <FormField label="Description" value={entry.description} onChangeText={v => update(index, 'description', v)} placeholder="Brief description..." multiline numberOfLines={3} />
            </View>

            {/* Footer */}
            <View style={s.cardFooter}>
              <TouchableOpacity style={s.deleteBtn} onPress={() => remove(index)}>
                <Trash2 color="#ef4444" size={15} />
                <Text style={s.deleteBtnText}>Remove</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setExpanded(-1)}>
                <Text style={s.collapseText}>Collapse</Text>
              </TouchableOpacity>
            </View>
          </View>
        )
      })}

      <TouchableOpacity style={s.addCta} onPress={add}>
        <Plus color="#475569" size={14} />
        <Text style={s.addCtaText}>Add achievement</Text>
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  emptyText: {
    color: '#94a3b8', fontSize: 14, textAlign: 'center', paddingVertical: 32,
  },
  collapsedCard: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 12, paddingVertical: 14, paddingHorizontal: 16,
    borderWidth: 1, borderColor: '#e8ebf0', borderRadius: 14,
    backgroundColor: '#fff',
  },
  expandedCard: {
    marginTop: 14, padding: 16,
    borderWidth: 1, borderColor: '#e8ebf0', borderRadius: 14,
    backgroundColor: '#fff',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardSub: { fontSize: 13, color: '#64748b', marginTop: 2 },
  cardFooter: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 12, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: '#f1f5f9',
  },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  deleteBtnText: { fontSize: 13, color: '#ef4444', fontWeight: '500' },
  collapseText: { fontSize: 13, color: '#94a3b8', fontWeight: '500' },
  addCta: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    alignSelf: 'flex-start',
    marginTop: 14, paddingVertical: 10, paddingHorizontal: 14,
    borderRadius: 999, borderWidth: 1, borderColor: '#cbd5e1',
    borderStyle: 'dashed', backgroundColor: '#fff',
  },
  addCtaText: { fontSize: 13.5, fontWeight: '500', color: '#475569' },
})
