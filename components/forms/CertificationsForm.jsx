import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Plus, Trash2, ChevronDown } from 'lucide-react-native'
import { useState } from 'react'
import FormField from './FormField'

const EMPTY = { name: '', issuer: '', date: '', credential_id: '' }

export default function CertificationsForm({ data, onChange }) {
  const entries = data?.certifications || []
  const [expanded, setExpanded] = useState(0)

  const update = (i, field, value) =>
    onChange({ certifications: entries.map((e, idx) => idx === i ? { ...e, [field]: value } : e) })

  const add = () => {
    onChange({ certifications: [...entries, { ...EMPTY, id: Date.now() }] })
    setExpanded(entries.length)
  }

  const remove = (i) => {
    onChange({ certifications: entries.filter((_, idx) => idx !== i) })
    if (expanded === i) setExpanded(-1)
    else if (expanded > i) setExpanded(expanded - 1)
  }

  return (
    <View>
      {entries.length === 0 && (
        <Text style={s.emptyText}>No certifications added yet</Text>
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
                  {entry.name || 'Certification'}
                </Text>
                <Text style={s.cardSub} numberOfLines={1}>
                  {entry.issuer || 'Issuer'}{entry.date ? ` · ${entry.date}` : ''}
                </Text>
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
                {entry.name || 'Certification Name'}
              </Text>
              <Text style={s.cardSub} numberOfLines={1}>
                {entry.issuer || 'Issuer'}{entry.date ? ` · ${entry.date}` : ''}
              </Text>
            </View>

            {/* Edit fields */}
            <View style={{ marginTop: 14 }}>
              <FormField label="Certification Name" value={entry.name} onChangeText={v => update(index, 'name', v)} placeholder="AWS Certified Developer" />
              <FormField label="Issuing Organization" value={entry.issuer} onChangeText={v => update(index, 'issuer', v)} placeholder="Amazon Web Services" />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <FormField label="Date" value={entry.date} onChangeText={v => update(index, 'date', v)} placeholder="Mar 2024" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormField label="Credential ID" value={entry.credential_id} onChangeText={v => update(index, 'credential_id', v)} placeholder="ABC123" />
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
        <Text style={s.addCtaText}>Add certification</Text>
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
