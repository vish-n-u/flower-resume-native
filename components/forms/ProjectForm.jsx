import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Plus, Trash2, ChevronDown } from 'lucide-react-native'
import { useState } from 'react'
import FormField from './FormField'
import RichTextInput from './RichTextInput'

const EMPTY = { title: '', description: '', tech_stack: '', link: '' }

export default function ProjectForm({ data, onChange }) {
  const entries = data?.project || []
  const [expanded, setExpanded] = useState(0)

  const update = (i, field, value) =>
    onChange({ project: entries.map((e, idx) => idx === i ? { ...e, [field]: value } : e) })

  const add = () => {
    onChange({ project: [...entries, { ...EMPTY, id: Date.now() }] })
    setExpanded(entries.length)
  }

  const remove = (i) => {
    onChange({ project: entries.filter((_, idx) => idx !== i) })
    if (expanded === i) setExpanded(-1)
    else if (expanded > i) setExpanded(expanded - 1)
  }

  return (
    <View>
      {entries.length === 0 && (
        <Text style={s.emptyText}>No projects added yet</Text>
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
                  {entry.title || 'Project'}
                </Text>
                {entry.tech_stack ? (
                  <Text style={s.cardSub} numberOfLines={1}>{entry.tech_stack}</Text>
                ) : null}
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
                  {entry.title || 'Project Title'}
                </Text>
                {entry.tech_stack ? (
                  <Text style={s.cardSub} numberOfLines={1}>{entry.tech_stack}</Text>
                ) : null}
              </View>
            </View>

            {/* Edit fields */}
            <View style={{ marginTop: 14 }}>
              <FormField
                label="Project Title"
                value={entry.title}
                onChangeText={v => update(index, 'title', v)}
                placeholder="My Awesome App"
              />
              <FormField
                label="Tech Stack"
                value={entry.tech_stack}
                onChangeText={v => update(index, 'tech_stack', v)}
                placeholder="React Native, Node.js, MongoDB"
              />
              <FormField
                label="Link"
                value={entry.link}
                onChangeText={v => update(index, 'link', v)}
                placeholder="github.com/you/project"
              />
              <RichTextInput
                value={entry.description}
                onChange={v => update(index, 'description', v)}
                placeholder="What does this project do?"
              />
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

      {/* Add CTA */}
      <TouchableOpacity style={s.addCta} onPress={add}>
        <Plus color="#475569" size={14} />
        <Text style={s.addCtaText}>Add project</Text>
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
