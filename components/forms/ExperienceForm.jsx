import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Plus, Trash2, ChevronDown, Calendar } from 'lucide-react-native'
import { useState } from 'react'
import FormField from './FormField'
import RichTextInput from './RichTextInput'

const EMPTY_ENTRY = {
  company: '', position: '', start_date: '', end_date: '',
  is_current: false, description: '',
}

export default function ExperienceForm({ data, onChange }) {
  const entries = data?.experience || []
  const [expanded, setExpanded] = useState(0)

  const update = (index, field, value) => {
    const updated = entries.map((e, i) => i === index ? { ...e, [field]: value } : e)
    onChange({ experience: updated })
  }

  const add = () => {
    onChange({ experience: [...entries, { ...EMPTY_ENTRY, id: Date.now() }] })
    setExpanded(entries.length)
  }

  const remove = (index) => {
    onChange({ experience: entries.filter((_, i) => i !== index) })
    if (expanded === index) setExpanded(-1)
    else if (expanded > index) setExpanded(expanded - 1)
  }

  const dateLabel = (entry) => {
    const start = entry.start_date || 'Start'
    const end = entry.is_current ? 'Present' : (entry.end_date || 'End')
    return `${start} — ${end}`
  }

  return (
    <View>
      {entries.length === 0 && (
        <Text style={s.emptyText}>No experience added yet</Text>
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
                <Text style={s.cardCompany} numberOfLines={1}>
                  {entry.company || 'Company'}
                </Text>
                <Text style={s.cardRole} numberOfLines={1}>
                  {entry.position || 'Position'}{entry.start_date ? ` · ${entry.start_date}` : ''}
                </Text>
              </View>
              <ChevronDown color="#94a3b8" size={18} />
            </TouchableOpacity>
          )
        }

        return (
          <View key={entry.id || index} style={s.expandedCard}>
            {/* Card header: company + role + date chip */}
            <View style={s.entryTopRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.cardCompany} numberOfLines={1}>
                  {entry.company || 'Company Name'}
                </Text>
                <Text style={s.cardRole} numberOfLines={1}>
                  {entry.position || 'Role'}
                </Text>
              </View>
              <View style={s.dateChip}>
                <Calendar color="#0f172a" size={12} />
                <Text style={s.dateChipText}>{dateLabel(entry)}</Text>
              </View>
            </View>

            {/* Edit fields */}
            <View style={{ marginTop: 14 }}>
              <FormField
                label="Company"
                value={entry.company}
                onChangeText={v => update(index, 'company', v)}
                placeholder="Acme Corp"
              />
              <FormField
                label="Position"
                value={entry.position}
                onChangeText={v => update(index, 'position', v)}
                placeholder="Software Engineer"
              />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <FormField
                    label="Start Date"
                    value={entry.start_date}
                    onChangeText={v => update(index, 'start_date', v)}
                    placeholder="Jan 2022"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <FormField
                    label="End Date"
                    value={entry.end_date}
                    onChangeText={v => update(index, 'end_date', v)}
                    placeholder="Present"
                  />
                </View>
              </View>
              <RichTextInput
                value={entry.description}
                onChange={v => update(index, 'description', v)}
                placeholder="Describe your responsibilities and achievements..."
              />
            </View>

            {/* Footer: remove + collapse */}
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

      {/* Add CTA */}
      <TouchableOpacity style={s.addCta} onPress={add}>
        <Plus color="#475569" size={14} />
        <Text style={s.addCtaText}>Add experience</Text>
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
  cardCompany: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardRole: { fontSize: 13, color: '#64748b', marginTop: 2 },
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
