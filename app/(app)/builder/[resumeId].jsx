import { useState, useEffect, useRef } from 'react'
import {
  View, Text, TouchableOpacity, ScrollView, TextInput,
  ActivityIndicator, Modal, Share, KeyboardAvoidingView,
  Platform, StyleSheet
} from 'react-native'
import * as Print from 'expo-print'
import * as FileSystem from 'expo-file-system'
import { router, useLocalSearchParams } from 'expo-router'
import { useSelector } from 'react-redux'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import Toast from 'react-native-toast-message'
import {
  ArrowLeft, User, Briefcase, GraduationCap, FolderOpen,
  Wrench, Award, Trophy, Eye, EyeOff, Palette, Settings,
  Share2, Sparkles, Globe, Lock, X, FileText, CheckCircle,
  AlertCircle, Clock, MapPin, Download, MoreHorizontal,
  LayoutDashboard
} from 'lucide-react-native'
import api, { API_BASE_URL } from '@configs/api'
import generateResumeHTML from '@utils/generateResumeHTML'
import ResumeWebView from '@components/resume/ResumeWebView'
import PersonalInfoForm from '@components/forms/PersonalInfoForm'
import ExperienceForm from '@components/forms/ExperienceForm'
import EducationForm from '@components/forms/EducationForm'
import ProjectForm from '@components/forms/ProjectForm'
import SkillsForm from '@components/forms/SkillsForm'
import CertificationsForm from '@components/forms/CertificationsForm'
import AchievementsForm from '@components/forms/AchievementsForm'
import ProfessionalSummaryForm from '@components/forms/ProfessionalSummaryForm'
import TemplateSelector from '@components/ui/TemplateSelector'
import ColorPicker from '@components/ui/ColorPicker'

const VISIBILITY_KEY = {
  personal: null,
  summary: 'summary',
  experience: 'experience',
  education: 'education',
  projects: 'projects',
  skills: 'skills',
  certs: 'certifications',
  achievements: 'achievements',
}

const SECTIONS = [
  { key: 'personal',     label: 'Personal',    icon: User },
  { key: 'summary',      label: 'Summary',     icon: FileText },
  { key: 'experience',   label: 'Experience',  icon: Briefcase },
  { key: 'education',    label: 'Education',   icon: GraduationCap },
  { key: 'projects',     label: 'Projects',    icon: FolderOpen },
  { key: 'skills',       label: 'Skills',      icon: Wrench },
  { key: 'certs',        label: 'Certs',       icon: Award },
  { key: 'achievements', label: 'Awards',      icon: Trophy },
]

const AI_SECTION_CHIPS = [
  { key: 'all',          label: 'Whole resume' },
  { key: 'summary',      label: 'Summary' },
  { key: 'experience',   label: 'Experience' },
  { key: 'projects',     label: 'Projects' },
  { key: 'skills',       label: 'Skills' },
  { key: 'education',    label: 'Education' },
  { key: 'certs',        label: 'Certs' },
  { key: 'achievements', label: 'Awards' },
]

const AI_QUICK_PROMPTS = [
  'Tighten Experience bullets to one line each',
  'Rewrite Summary in confident first person',
  'Tailor whole resume to a pasted job description',
  'Add measurable impact / metrics to bullets',
  'Make tone more senior / leadership-oriented',
]

const DEFAULT_VISIBILITY = {
  summary: true, experience: true, education: true,
  projects: true, skills: true, certifications: true, achievements: true,
}

export default function ResumeBuilder() {
  const { resumeId } = useLocalSearchParams()
  const { token } = useSelector(state => state.auth)
  const insets = useSafeAreaInsets()

  const [resumeData, setResumeData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [autoSaveStatus, setAutoSaveStatus] = useState('') // '' | 'saving' | 'saved'
  const [activeSection, setActiveSection] = useState('personal')

  // Modals
  const [previewVisible, setPreviewVisible] = useState(false)
  const [templatePickerVisible, setTemplatePickerVisible] = useState(false)
  const [colorPickerVisible, setColorPickerVisible] = useState(false)
  const [aiSheetOpen, setAiSheetOpen] = useState(false)
  const [overflowVisible, setOverflowVisible] = useState(false)
  const [jobReqVisible, setJobReqVisible] = useState(false)

  // AI state
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTargetSection, setAiTargetSection] = useState('all')

  // Job Requirements state
  const [jobReqLoading, setJobReqLoading] = useState(false)
  const [jobRequirements, setJobRequirements] = useState(null)
  const [checkedItems, setCheckedItems] = useState({})

  const saveTimer = useRef(null)
  const isInitialLoad = useRef(true)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  // ─── Load resume ───────────────────────────────────────────────────────────
  const fetchResume = async () => {
    try {
      const { data } = await api.get(`/api/resumes/get/${resumeId}`, {
        headers: { Authorization: token },
      })
      const resume = {
        ...data.resume,
        sectionVisibility: data.resume.sectionVisibility || DEFAULT_VISIBILITY,
      }
      setResumeData(resume)
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load resume' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchResume() }, [resumeId])

  // ─── Auto-save ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isInitialLoad.current) { isInitialLoad.current = false; return }
    if (!resumeData?._id) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => autoSave(), 3000)
    return () => clearTimeout(saveTimer.current)
  }, [resumeData])

  const autoSave = async () => {
    setAutoSaveStatus('saving')
    try {
      const formData = new FormData()
      formData.append('resumeId', resumeId)
      formData.append('resumeData', JSON.stringify(resumeData))
      await api.put('/api/resumes/update', formData, {
        headers: { Authorization: token, 'Content-Type': 'multipart/form-data' },
      })
      setAutoSaveStatus('saved')
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      setTimeout(() => setAutoSaveStatus(''), 3000)
    } catch {
      setAutoSaveStatus('')
    }
  }

  const updateResumeData = (updates) => {
    setResumeData(prev => ({ ...prev, ...updates }))
  }

  // ─── Section visibility ────────────────────────────────────────────────────
  const toggleSectionVisibility = (visKey) => {
    if (!visKey) return
    Haptics.selectionAsync()
    updateResumeData({
      sectionVisibility: {
        ...resumeData.sectionVisibility,
        [visKey]: !resumeData.sectionVisibility?.[visKey],
      },
    })
  }

  const activeSectionVisKey = VISIBILITY_KEY[activeSection]
  const activeSectionVisible = activeSectionVisKey
    ? resumeData?.sectionVisibility?.[activeSectionVisKey] !== false
    : true

  // ─── Public / private ──────────────────────────────────────────────────────
  const togglePublic = async () => {
    Haptics.selectionAsync()
    setOverflowVisible(false)
    try {
      const newPublic = !resumeData.public
      const formData = new FormData()
      formData.append('resumeId', resumeId)
      formData.append('resumeData', JSON.stringify({ public: newPublic }))
      await api.put('/api/resumes/update', formData, {
        headers: { Authorization: token, 'Content-Type': 'multipart/form-data' },
      })
      setResumeData(prev => ({ ...prev, public: newPublic }))
      Toast.show({ type: 'success', text1: newPublic ? 'Resume is now public' : 'Resume set to private' })
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to update visibility' })
    }
  }

  // ─── Share ─────────────────────────────────────────────────────────────────
  const handleShare = async () => {
    setOverflowVisible(false)
    try {
      await Share.share({ url: `${API_BASE_URL}/view/${resumeId}` })
    } catch {}
  }

  // ─── PDF Download ──────────────────────────────────────────────────────────
  const downloadPDF = async () => {
    if (downloadingPdf) return
    setDownloadingPdf(true)
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    try {
      const html = generateResumeHTML(resumeData)
      const { uri } = await Print.printToFileAsync({ html, base64: false })
      const fileName = `${resumeData?.title || 'Resume'}.pdf`

      if (Platform.OS === 'android') {
        const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync()
        if (!permissions.granted) return
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        })
        const savedUri = await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri, fileName, 'application/pdf'
        )
        await FileSystem.writeAsStringAsync(savedUri, base64, {
          encoding: FileSystem.EncodingType.Base64,
        })
      } else {
        const destUri = `${FileSystem.documentDirectory}${fileName}`
        const info = await FileSystem.getInfoAsync(destUri)
        if (info.exists) await FileSystem.deleteAsync(destUri)
        await FileSystem.copyAsync({ from: uri, to: destUri })
      }

      Toast.show({ type: 'success', text1: 'PDF saved!' })
    } catch (err) {
      Toast.show({ type: 'error', text1: 'PDF save failed', text2: err?.message })
    } finally {
      setDownloadingPdf(false)
    }
  }

  // ─── AI Prompt ─────────────────────────────────────────────────────────────
  const handleAiPrompt = async () => {
    if (!aiPrompt.trim()) {
      Toast.show({ type: 'error', text1: 'Enter a prompt first' })
      return
    }
    setAiLoading(true)
    const scopedPrompt = aiTargetSection !== 'all'
      ? `[Focus on ${aiTargetSection} section] ${aiPrompt}`
      : aiPrompt
    try {
      const { data } = await api.post(
        '/api/ai/custom-prompt',
        { userPrompt: scopedPrompt, currentResumeData: resumeData },
        { headers: { Authorization: token } }
      )
      if (data.supported === false) {
        Toast.show({ type: 'error', text1: data.reason || 'Request not supported', visibilityTime: 5000 })
        return
      }
      setResumeData(prev => ({ ...prev, ...data.generatedData }))
      Toast.show({ type: 'success', text1: 'Resume updated!' })
      setAiPrompt('')
      setAiSheetOpen(false)
    } catch (error) {
      Toast.show({ type: 'error', text1: error?.response?.data?.message || 'AI generation failed' })
    } finally {
      setAiLoading(false)
    }
  }

  const openAiSheet = () => {
    setAiTargetSection(activeSection === 'personal' ? 'all' : activeSection)
    setAiSheetOpen(true)
  }

  // ─── Job Requirements ──────────────────────────────────────────────────────
  const extractJobRequirements = async () => {
    if (!resumeData?.job_description?.trim()) {
      Toast.show({ type: 'info', text1: 'No job description attached to this resume' })
      return
    }
    setJobReqLoading(true)
    setJobRequirements(null)
    setCheckedItems({})
    try {
      const { data } = await api.post(
        '/api/ai/extract-job-requirements',
        { jobDescription: resumeData.job_description },
        { headers: { Authorization: token } }
      )
      if (data.success) setJobRequirements(data.requirements)
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to extract requirements' })
    } finally {
      setJobReqLoading(false)
    }
  }

  const openJobReq = () => {
    setOverflowVisible(false)
    setJobReqVisible(true)
    if (!jobRequirements) extractJobRequirements()
  }

  // ─── Render form ───────────────────────────────────────────────────────────
  const renderForm = () => {
    if (!resumeData) return null
    const props = { data: resumeData, onChange: updateResumeData }
    switch (activeSection) {
      case 'personal':     return <PersonalInfoForm {...props} />
      case 'summary':      return <ProfessionalSummaryForm {...props} />
      case 'experience':   return <ExperienceForm {...props} />
      case 'education':    return <EducationForm {...props} />
      case 'projects':     return <ProjectForm {...props} />
      case 'skills':       return <SkillsForm {...props} />
      case 'certs':        return <CertificationsForm {...props} />
      case 'achievements': return <AchievementsForm {...props} />
      default:             return null
    }
  }

  const activeSectionLabel = SECTIONS.find(s => s.key === activeSection)?.label || ''

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#6d28d9" />
      </View>
    )
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>

      {/* ── Header ── */}
      <View style={s.header}>
        <TouchableOpacity style={s.iconBtn} onPress={() => router.back()}>
          <ArrowLeft color="#374151" size={22} />
        </TouchableOpacity>

        <View style={s.titleWrap}>
          <Text style={s.titleText} numberOfLines={2}>
            {resumeData?.title || 'Resume Builder'}
          </Text>
          <View style={s.savedRow}>
            {autoSaveStatus === 'saving' ? (
              <Text style={s.savingText}>Saving...</Text>
            ) : (
              <>
                <View style={s.greenDot} />
                <Text style={s.savedText}>
                  {autoSaveStatus === 'saved' ? 'Saved just now' : 'Saved'}
                </Text>
              </>
            )}
          </View>
        </View>

        <TouchableOpacity style={s.aiBtn} onPress={openAiSheet}>
          <Sparkles color="#6d28d9" size={18} />
        </TouchableOpacity>

        <TouchableOpacity style={s.iconBtn} onPress={() => setOverflowVisible(true)}>
          <MoreHorizontal color="#374151" size={22} />
        </TouchableOpacity>

        <TouchableOpacity style={s.previewBtn} onPress={() => setPreviewVisible(true)}>
          <Eye color="#fff" size={14} />
          <Text style={s.previewBtnText}>Preview</Text>
        </TouchableOpacity>
      </View>

      {/* ── Tab bar ── */}
      <View style={s.tabBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.tabBar}
        >
          {SECTIONS.map(({ key, label }) => {
            const active = activeSection === key
            return (
              <TouchableOpacity
                key={key}
                onPress={() => setActiveSection(key)}
                style={[s.tab, active && s.tabActive]}
              >
                <Text style={[s.tabText, active && s.tabTextActive]}>{label}</Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {/* ── Section header ── */}
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{activeSectionLabel}</Text>
        {activeSectionVisKey && (
          <TouchableOpacity
            style={[s.visChip, !activeSectionVisible && s.visChipHidden]}
            onPress={() => toggleSectionVisibility(activeSectionVisKey)}
          >
            {activeSectionVisible
              ? <Eye color="#475569" size={13} />
              : <EyeOff color="#b91c1c" size={13} />
            }
            <Text style={[s.visChipText, !activeSectionVisible && s.visChipTextHidden]}>
              {activeSectionVisible ? 'Visible' : 'Hidden'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Form content ── */}
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: 18, paddingBottom: 80 }}>
          {renderForm()}
        </View>
      </ScrollView>

      {/* ── Preview Modal ── */}
      <Modal visible={previewVisible} animationType="slide" onRequestClose={() => setPreviewVisible(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={s.modalHeader}>
            <TouchableOpacity style={s.iconBtn} onPress={() => setPreviewVisible(false)}>
              <ArrowLeft color="#374151" size={22} />
            </TouchableOpacity>
            <Text style={s.modalHeaderTitle}>Preview</Text>
            <TouchableOpacity
              onPress={downloadPDF}
              disabled={downloadingPdf}
              style={[s.previewBtn, downloadingPdf && { backgroundColor: '#d1d5db' }]}
            >
              {downloadingPdf
                ? <ActivityIndicator color="#fff" size="small" />
                : <Download color="#fff" size={16} />
              }
              <Text style={s.previewBtnText}>
                {downloadingPdf ? 'Generating...' : 'Download PDF'}
              </Text>
            </TouchableOpacity>
          </View>
          <ResumeWebView resumeData={resumeData} />
        </SafeAreaView>
      </Modal>

      {/* ── Template Selector ── */}
      <Modal visible={templatePickerVisible} animationType="slide" transparent onRequestClose={() => setTemplatePickerVisible(false)}>
        <TemplateSelector
          current={resumeData?.template}
          onSelect={(t) => { updateResumeData({ template: t }); setTemplatePickerVisible(false) }}
          onClose={() => setTemplatePickerVisible(false)}
        />
      </Modal>

      {/* ── Color Picker ── */}
      <Modal visible={colorPickerVisible} animationType="slide" transparent onRequestClose={() => setColorPickerVisible(false)}>
        <ColorPicker
          current={resumeData?.accent_color}
          onSelect={(c) => { updateResumeData({ accent_color: c }); setColorPickerVisible(false) }}
          onClose={() => setColorPickerVisible(false)}
        />
      </Modal>

      {/* ── AI Bottom Sheet ── */}
      <Modal
        visible={aiSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => !aiLoading && setAiSheetOpen(false)}
      >
        <TouchableOpacity
          style={s.sheetScrim}
          activeOpacity={1}
          onPress={() => !aiLoading && setAiSheetOpen(false)}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={s.sheetKbWrapper}
        >
          <View style={s.sheet}>
            {/* Grabber */}
            <View style={s.sheetGrabber} />

            {/* Title */}
            <View style={s.sheetTitleRow}>
              <View style={s.sheetIcon}>
                <Sparkles color="#6d28d9" size={16} />
              </View>
              <Text style={s.sheetTitleText}>AI assistant</Text>
            </View>

            <Text style={s.sheetSub}>
              Tell the AI what to change. Pick a section first — leave blank to apply across the whole resume.
            </Text>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Apply to */}
              <Text style={s.sheetLabel}>Apply to</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: 8, marginBottom: 14 }}
                contentContainerStyle={{ gap: 8, flexDirection: 'row' }}
              >
                {AI_SECTION_CHIPS.map(({ key, label }) => {
                  const active = aiTargetSection === key
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => setAiTargetSection(key)}
                    >
                      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
                    </TouchableOpacity>
                  )
                })}
              </ScrollView>

              {/* Prompt */}
              <Text style={s.sheetLabel}>What should change?</Text>
              <View style={s.promptBox}>
                <TextInput
                  style={s.promptInput}
                  value={aiPrompt}
                  onChangeText={setAiPrompt}
                  placeholder={'Try: "use stronger verbs", "match this job description"\u2026'}
                  placeholderTextColor="#6b7280"
                  multiline
                  editable={!aiLoading}
                  textAlignVertical="top"
                />
              </View>

              {/* Quick prompts */}
              <Text style={[s.sheetLabel, { marginTop: 14 }]}>Quick prompts</Text>
              <View style={{ gap: 8, marginTop: 8, marginBottom: 16 }}>
                {AI_QUICK_PROMPTS.map((prompt, i) => (
                  <TouchableOpacity
                    key={i}
                    style={s.suggCard}
                    onPress={() => setAiPrompt(prompt)}
                  >
                    <View style={s.suggSpark}>
                      <Sparkles color="#6d28d9" size={12} />
                    </View>
                    <Text style={s.suggText}>{prompt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Generate button */}
            <TouchableOpacity
              style={[s.generateBtn, (aiLoading || !aiPrompt.trim()) && { backgroundColor: '#a78bfa' }]}
              onPress={handleAiPrompt}
              disabled={aiLoading || !aiPrompt.trim()}
            >
              {aiLoading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Sparkles color="#fff" size={16} />
              }
              <Text style={s.generateBtnText}>
                {aiLoading ? 'Generating...' : 'Generate'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Overflow menu ── */}
      <Modal
        visible={overflowVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setOverflowVisible(false)}
      >
        <TouchableOpacity
          style={s.sheetScrim}
          activeOpacity={1}
          onPress={() => setOverflowVisible(false)}
        />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={s.sheetGrabber} />
          <Text style={s.overflowTitle}>More options</Text>

          <OverflowItem
            icon={resumeData?.public ? Globe : Lock}
            iconColor={resumeData?.public ? '#10b981' : '#64748b'}
            label={resumeData?.public ? 'Make private' : 'Make public'}
            onPress={togglePublic}
          />
          <OverflowItem
            icon={Share2}
            iconColor="#0284c7"
            label="Share resume link"
            onPress={handleShare}
          />
          <OverflowItem
            icon={Palette}
            iconColor="#9333ea"
            label="Accent color"
            onPress={() => { setOverflowVisible(false); setColorPickerVisible(true) }}
          />
          <OverflowItem
            icon={Settings}
            iconColor="#374151"
            label="Change template"
            onPress={() => { setOverflowVisible(false); setTemplatePickerVisible(true) }}
          />
          <OverflowItem
            icon={Briefcase}
            iconColor="#2563eb"
            label="Job requirements"
            onPress={openJobReq}
          />
          <OverflowItem
            icon={LayoutDashboard}
            iconColor="#374151"
            label="Back to Dashboard"
            onPress={() => { setOverflowVisible(false); router.back() }}
          />
        </View>
      </Modal>

      {/* ── Job Requirements Modal ── */}
      <Modal visible={jobReqVisible} animationType="slide" onRequestClose={() => setJobReqVisible(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={[s.modalHeader, { backgroundColor: '#2563eb', borderBottomWidth: 0 }]}>
            <AlertCircle color="#fff" size={22} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '700', color: '#fff', fontSize: 16 }}>Job Requirements</Text>
              <Text style={{ color: '#bfdbfe', fontSize: 12, marginTop: 1 }}>Key details to address in your resume</Text>
            </View>
            <TouchableOpacity onPress={() => setJobReqVisible(false)}>
              <X color="#fff" size={22} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
            {!resumeData?.job_description?.trim() ? (
              <View style={{ alignItems: 'center', paddingVertical: 64 }}>
                <FileText color="#d1d5db" size={48} />
                <Text style={{ color: '#6b7280', fontSize: 16, marginTop: 16 }}>No Job Description</Text>
                <Text style={{ color: '#9ca3af', fontSize: 14, marginTop: 4, textAlign: 'center', paddingHorizontal: 32 }}>
                  Tailor your resume from the Dashboard to attach a job description.
                </Text>
              </View>
            ) : jobReqLoading ? (
              <View style={{ alignItems: 'center', paddingVertical: 64 }}>
                <ActivityIndicator size="large" color="#2563eb" />
                <Text style={{ color: '#374151', fontSize: 16, marginTop: 16 }}>Analyzing Job Description...</Text>
                <Text style={{ color: '#9ca3af', fontSize: 14, marginTop: 4 }}>AI is extracting key requirements</Text>
              </View>
            ) : jobRequirements ? (
              <View style={{ gap: 16 }}>
                <TouchableOpacity
                  style={{ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  onPress={extractJobRequirements}
                >
                  <Sparkles color="#2563eb" size={14} />
                  <Text style={{ color: '#2563eb', fontSize: 14 }}>Re-analyze JD</Text>
                </TouchableOpacity>

                {jobRequirements.workplaceLocation && (
                  <JobReqItem icon={MapPin} color="green" title="Location & Work Type"
                    content={jobRequirements.workplaceLocation}
                    itemKey="location" checked={checkedItems.location}
                    onCheck={k => setCheckedItems(p => ({ ...p, [k]: !p[k] }))} />
                )}
                {jobRequirements.requiredSkills && (
                  <JobReqItem icon={CheckCircle} color="blue" title="Required Skills"
                    content={jobRequirements.requiredSkills} isList
                    itemKey="skills" checked={checkedItems.skills}
                    onCheck={k => setCheckedItems(p => ({ ...p, [k]: !p[k] }))} />
                )}
                {jobRequirements.requiredCertifications && (
                  <JobReqItem icon={Award} color="purple" title="Required Certifications"
                    content={jobRequirements.requiredCertifications} isList
                    itemKey="certifications" checked={checkedItems.certifications}
                    onCheck={k => setCheckedItems(p => ({ ...p, [k]: !p[k] }))} />
                )}
                {jobRequirements.experience && (
                  <JobReqItem icon={Clock} color="orange" title="Experience Required"
                    content={jobRequirements.experience}
                    itemKey="experience" checked={checkedItems.experience}
                    onCheck={k => setCheckedItems(p => ({ ...p, [k]: !p[k] }))} />
                )}
                {jobRequirements.education && (
                  <JobReqItem icon={GraduationCap} color="indigo" title="Education Required"
                    content={jobRequirements.education}
                    itemKey="education" checked={checkedItems.education}
                    onCheck={k => setCheckedItems(p => ({ ...p, [k]: !p[k] }))} />
                )}
                {jobRequirements.additionalRequirements && (
                  <View style={{ backgroundColor: '#fef2f2', borderLeftWidth: 4, borderLeftColor: '#ef4444', borderRadius: 12, padding: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                      <AlertCircle color="#dc2626" size={20} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: '600', color: '#7f1d1d', marginBottom: 4 }}>Other Important Requirements</Text>
                        <Text style={{ color: '#991b1b', fontSize: 14 }}>{jobRequirements.additionalRequirements}</Text>
                      </View>
                    </View>
                  </View>
                )}
                <View style={{ marginBottom: 32 }} />
              </View>
            ) : (
              <View style={{ alignItems: 'center', paddingVertical: 64 }}>
                <AlertCircle color="#d1d5db" size={48} />
                <Text style={{ color: '#6b7280', fontSize: 16, marginTop: 16 }}>Failed to extract requirements</Text>
                <TouchableOpacity
                  style={{ marginTop: 16, backgroundColor: '#2563eb', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 }}
                  onPress={extractJobRequirements}
                >
                  <Text style={{ color: '#fff', fontWeight: '600' }}>Try Again</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  )
}

// ─── Overflow menu item ───────────────────────────────────────────────────────
function OverflowItem({ icon: Icon, iconColor, label, onPress }) {
  return (
    <TouchableOpacity style={s.overflowItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[s.overflowIconWrap, { backgroundColor: iconColor + '18' }]}>
        <Icon color={iconColor} size={18} />
      </View>
      <Text style={s.overflowItemLabel}>{label}</Text>
    </TouchableOpacity>
  )
}

// ─── Job Requirement Item ─────────────────────────────────────────────────────
const JR_COLOR = {
  blue:   { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af', icon: '#2563eb' },
  green:  { bg: '#f0fdf4', border: '#86efac', text: '#166534', icon: '#16a34a' },
  purple: { bg: '#faf5ff', border: '#d8b4fe', text: '#581c87', icon: '#9333ea' },
  orange: { bg: '#fff7ed', border: '#fdba74', text: '#9a3412', icon: '#ea580c' },
  indigo: { bg: '#eef2ff', border: '#a5b4fc', text: '#312e81', icon: '#4f46e5' },
}

function JobReqItem({ icon: Icon, color, title, content, isList, itemKey, checked, onCheck }) {
  const c = JR_COLOR[color]
  return (
    <View style={{ backgroundColor: c.bg, borderLeftWidth: 4, borderLeftColor: c.icon, borderRadius: 12, padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <Icon color={c.icon} size={20} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ fontWeight: '600', color: c.text }}>{title}</Text>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
              onPress={() => onCheck(itemKey)}
            >
              <View style={{
                width: 20, height: 20, borderRadius: 4, borderWidth: 2,
                alignItems: 'center', justifyContent: 'center',
                borderColor: checked ? c.icon : '#d1d5db',
                backgroundColor: checked ? c.icon : '#fff',
              }}>
                {checked && <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>✓</Text>}
              </View>
              <Text style={{ fontSize: 12, color: '#6b7280' }}>Covered</Text>
            </TouchableOpacity>
          </View>
          {isList
            ? content.split('\n').filter(l => l.trim()).map((line, i) => (
                <Text key={i} style={{ fontSize: 14, marginBottom: 2, color: c.text, opacity: checked ? 0.4 : 1 }}>
                  • {line.trim()}
                </Text>
              ))
            : <Text style={{ fontSize: 14, color: c.text, opacity: checked ? 0.4 : 1 }}>{content}</Text>
          }
        </View>
      </View>
    </View>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 6,
    paddingRight: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f3',
  },
  iconBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  aiBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#f5f3ff',
  },
  titleWrap: { flex: 1, minWidth: 0 },
  titleText: {
    fontSize: 16, fontWeight: '700', color: '#0f172a', lineHeight: 20,
  },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  greenDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10b981' },
  savedText: { fontSize: 11, color: '#10b981', fontWeight: '500' },
  savingText: { fontSize: 11, color: '#94a3b8', fontWeight: '500' },
  previewBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#0f172a',
    borderRadius: 22, paddingVertical: 9, paddingHorizontal: 14,
    flexShrink: 0,
  },
  previewBtnText: { color: '#fff', fontSize: 13.5, fontWeight: '600' },

  // Tab bar
  tabBarWrap: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eef0f3',
  },
  tabBar: {
    flexDirection: 'row',
    gap: 26,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  tab: {
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#0f172a',
  },
  tabText: {
    fontSize: 14, fontWeight: '500', color: '#94a3b8',
  },
  tabTextActive: {
    fontWeight: '600', color: '#0f172a',
  },

  // Section header
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 6,
  },
  sectionTitle: {
    fontSize: 19, fontWeight: '700', color: '#0f172a', letterSpacing: -0.2,
  },
  visChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 5, paddingHorizontal: 10,
    borderRadius: 14, backgroundColor: '#f1f5f9',
  },
  visChipHidden: { backgroundColor: '#fef2f2' },
  visChipText: { fontSize: 12, fontWeight: '500', color: '#475569' },
  visChipTextHidden: { color: '#b91c1c' },

  // Modal header (shared)
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#f1f1f3',
  },
  modalHeaderTitle: {
    flex: 1, fontSize: 16, fontWeight: '600', color: '#0f172a',
  },

  // Sheet (shared for AI + overflow)
  sheetScrim: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(15,23,42,0.42)',
  },
  sheetKbWrapper: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 22, borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingBottom: 24,
    paddingTop: 8,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.18,
    shadowRadius: 30,
    elevation: 20,
    maxHeight: '90%',
  },
  sheetGrabber: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: '#e2e8f0',
    alignSelf: 'center',
    marginTop: 4, marginBottom: 12,
  },
  sheetTitleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8,
  },
  sheetIcon: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#f5f3ff',
    alignItems: 'center', justifyContent: 'center',
  },
  sheetTitleText: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  sheetSub: { fontSize: 13, color: '#64748b', lineHeight: 19, marginBottom: 14 },
  sheetLabel: {
    fontSize: 11, letterSpacing: 1, textTransform: 'uppercase',
    color: '#94a3b8', fontWeight: '700',
  },

  // AI chips
  chip: {
    paddingVertical: 7, paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
  },
  chipActive: { backgroundColor: '#0f172a' },
  chipText: { fontSize: 13, fontWeight: '500', color: '#475569' },
  chipTextActive: { color: '#fff' },

  // AI prompt box
  promptBox: {
    borderWidth: 1.5, borderColor: '#ddd6fe',
    borderRadius: 14, padding: 12,
    backgroundColor: '#faf7ff',
    minHeight: 64,
    marginTop: 8,
  },
  promptInput: {
    fontSize: 14, color: '#0f172a', minHeight: 64,
  },

  // Quick prompt suggestion cards
  suggCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: 10, borderRadius: 12,
    borderWidth: 1, borderColor: '#eef0f3',
  },
  suggSpark: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#f5f3ff',
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  suggText: { fontSize: 13, color: '#334155', lineHeight: 18, flex: 1 },

  // Generate button
  generateBtn: {
    backgroundColor: '#6d28d9',
    borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: 4,
  },
  generateBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },

  // Overflow menu
  overflowTitle: {
    fontSize: 13, fontWeight: '600', color: '#94a3b8',
    textTransform: 'uppercase', letterSpacing: 0.8,
    marginBottom: 8,
  },
  overflowItem: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: '#f1f5f9',
  },
  overflowIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  overflowItemLabel: {
    fontSize: 15, fontWeight: '500', color: '#0f172a',
  },
})
