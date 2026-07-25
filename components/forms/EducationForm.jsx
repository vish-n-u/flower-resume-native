import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Plus, Trash2, ChevronDown, Calendar } from 'lucide-react-native'
import { useState } from 'react'
import FormField from './FormField'

const EMPTY_ENTRY = { institution: '', degree: '', field_of_study: '', start_date: '', end_date: '', gpa: '' }

export default function EducationForm({ data, onChange }) {
  const entries = data?.education || []
  const [expanded, setExpanded] = useState(0)

  const update = (index, field, value) => {
    onChange({ education: entries.map((e, i) => i === index ? { ...e, [field]: value } : e) })
  }

  const add = () => {
    onChange({ education: [...entries, { ...EMPTY_ENTRY, id: Date.now() }] })
    setExpanded(entries.length)
  }

  const remove = (index) => {
    onChange({ education: entries.filter((_, i) => i !== index) })
    if (expanded === index) setExpanded(-1)
    else if (expanded > index) setExpanded(expanded - 1)
  }

  const dateLabel = (entry) => {
    const start = entry.start_date || 'Start'
    const end = entry.end_date || 'End'
    return `${start} — ${end}`
  }

  return (
    <View>
      {entries.length === 0 && (
        <Text style={s.emptyText}>No education added yet</Text>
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
                  {entry.degree || 'Degree'}
                </Text>
                <Text style={s.cardSub} numberOfLines={1}>
                  {entry.institution || 'Institution'}{entry.start_date ? ` · ${entry.start_date}` : ''}
                </Text>
              </View>
              <ChevronDown color="#94a3b8" size={18} />
            </TouchableOpacity>
          )
        }

        return (
          <View key={entry.id || index} style={s.expandedCard}>
            {/* Card header */}
            <View style={s.entryTopRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.cardTitle} numberOfLines={1}>
                  {entry.degree || 'Degree'}
                </Text>
                <Text style={s.cardSub} numberOfLines={1}>
                  {entry.institution || 'Institution'}
                </Text>
              </View>
              <View style={s.dateChip}>
                <Calendar color="#0f172a" size={12} />
                <Text style={s.dateChipText}>{dateLabel(entry)}</Text>
              </View>
            </View>

            {/* Edit fields */}
            <View style={{ marginTop: 14 }}>
              <FormField label="Institution" value={entry.institution} onChangeText={v => update(index, 'institution', v)} placeholder="MIT" />
              <FormField label="Degree" value={entry.degree} onChangeText={v => update(index, 'degree', v)} placeholder="Bachelor of Science" />
              <FormField label="Field of Study" value={entry.field_of_study} onChangeText={v => update(index, 'field_of_study', v)} placeholder="Computer Science" />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <FormField label="Start" value={entry.start_date} onChangeText={v => update(index, 'start_date', v)} placeholder="2018" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormField label="End" value={entry.end_date} onChangeText={v => update(index, 'end_date', v)} placeholder="2022" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormField label="GPA" value={entry.gpa} onChangeText={v => update(index, 'gpa', v)} placeholder="3.8" keyboardType="decimal-pad" />
                </View>
              </View>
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
        <Text style={s.addCtaText}>Add education</Text>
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
  entryTopRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    justifyContent: 'space-between', gap: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardSub: { fontSize: 13, color: '#64748b', marginTop: 2 },
  dateChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 6, paddingHorizontal: 10,
    borderRadius: 999, backgroundColor: '#f1f5f9',
    flexShrink: 0,
  },
  dateChipText: { fontSize: 12.5, fontWeight: '500', color: '#0f172a' },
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
