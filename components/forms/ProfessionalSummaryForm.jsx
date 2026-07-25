import { View, Text } from 'react-native'
import RichTextInput from './RichTextInput'

export default function ProfessionalSummaryForm({ data, onChange }) {
  return (
    <View>
      <RichTextInput
        value={data?.professional_summary}
        onChange={v => onChange({ professional_summary: v })}
        placeholder="Write a brief summary about yourself, your experience, and what you bring to the table..."
      />
      <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 8 }}>
        Tip: Keep it to 2-4 sentences. Focus on your strongest skills and value.
      </Text>
    </View>
  )
}
