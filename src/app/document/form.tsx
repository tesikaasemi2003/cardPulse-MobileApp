import AppButton from "@/components/AppButton"
import AppInput from "@/components/AppInput"
import CameraModal from "@/components/CameraModal"
import DateField from "@/components/DateField"
import { useDocuments } from "@/context/DocumentsContext"
import { extractDocumentInfo } from "@/services/ocrService"
import { DocumentType } from "@/types/document"
import { formatDate, fromISODate, toISODate } from "@/utils/dates"
import { DOCUMENT_TYPES, getTypeLabel } from "@/utils/documentTypes"
import { compressToDataUri } from "@/utils/imageUtils"
import { Stack, useLocalSearchParams, useRouter } from "expo-router"
import { useMemo, useState } from "react"
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View
} from "react-native"

export default function DocumentForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const router = useRouter()
  const { documents, addDocument, updateDocument, removeDocument } = useDocuments()

  const isEdit = Boolean(id)
  const existing = useMemo(() => documents.find((d) => d.id === id), [documents, id])

  const [title, setTitle] = useState(existing?.title ?? "")
  const [type, setType] = useState<DocumentType>(existing?.type ?? "license")
  const [expiry, setExpiry] = useState<Date>(
    existing ? fromISODate(existing.expiryDate) : new Date()
  )
  const [notes, setNotes] = useState(existing?.notes ?? "")
  const [photo, setPhoto] = useState<string | null>(existing?.photoUri ?? null)
  const [addToCalendar, setAddToCalendar] = useState(Boolean(existing?.calendarEventId))
  const [cameraOpen, setCameraOpen] = useState(false)
  const [extracting, setExtracting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const handleCapture = async (uri: string) => {
    try {
      const dataUri = await compressToDataUri(uri)
      setPhoto(dataUri)
      setCameraOpen(false)
    } catch (e) {
      setCameraOpen(false)
      setError((e as Error).message)
      Alert.alert("Photo error", (e as Error).message)
    }
  }

  // OCR: read the document photo with AI and fill the form
  const runAutoFill = async () => {
    if (!photo) return
    setExtracting(true)
    setError("")
    try {
      const info = await extractDocumentInfo(photo)
      const found: string[] = []

      if (info.title && !title.trim()) {
        setTitle(info.title)
        found.push(`Title: ${info.title}`)
      }
      if (info.type) {
        setType(info.type)
        found.push(`Type: ${getTypeLabel(info.type)}`)
      }
      if (info.expiryDate) {
        setExpiry(fromISODate(info.expiryDate))
        found.push(`Expiry date: ${formatDate(info.expiryDate)}`)
      }

      if (found.length === 0 || !info.expiryDate) {
        Alert.alert(
          "Couldn't read the expiry date",
          (found.length ? found.join("\n") + "\n\n" : "") +
            "Please enter the expiry date yourself, or retake the photo with better light."
        )
      } else {
        Alert.alert("Filled from the photo", found.join("\n") + "\n\nPlease check before saving.")
      }
    } catch (e) {
      Alert.alert("Auto-fill failed", (e as Error).message)
    } finally {
      setExtracting(false)
    }
  }

  const handleAutoFill = () => {
    if (!photo || extracting) return
    Alert.alert(
      "Read the document with AI?",
      "The photo will be sent to Google's Gemini AI to read the expiry date.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Continue", onPress: runAutoFill }
      ]
    )
  }

  const handleSave = async () => {
    setError("")
    if (!title.trim()) {
      setError("Please enter a title.")
      return
    }
    setSaving(true)
    try {
      const data = {
        title: title.trim(),
        type,
        expiryDate: toISODate(expiry),
        notes: notes.trim(),
        photoUri: photo
      }
      if (isEdit && id) {
        await updateDocument(id, data, { addToCalendar })
      } else {
        await addDocument(data, { addToCalendar })
      }
      router.back()
    } catch (e) {
      const message = (e as Error).message ?? ""
      console.warn("[save error]", e)
      setError(message.length > 0 ? message : "Couldn't save the document. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = () => {
    if (!id) return
    Alert.alert("Delete document", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await removeDocument(id)
            router.back()
          } catch {
            setError("Couldn't delete the document. Please try again.")
          }
        }
      }
    ])
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen
        options={{
          title: isEdit ? "Edit document" : "Add document",
          headerLeft: () => (
            <Pressable onPress={() => router.back()}>
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
          )
        }}
      />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.group}>
          <Text style={styles.label}>Document photo</Text>
          {photo ? (
            <View style={styles.photoBox}>
              <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />
              <View style={styles.photoActions}>
                <Pressable onPress={() => setCameraOpen(true)} disabled={extracting}>
                  <Text style={styles.photoAction}>Retake</Text>
                </Pressable>
                <Pressable onPress={() => setPhoto(null)} disabled={extracting}>
                  <Text style={[styles.photoAction, styles.remove]}>Remove</Text>
                </Pressable>
              </View>
              <Pressable
                style={[styles.autoFill, extracting && styles.autoFillBusy]}
                onPress={handleAutoFill}
                disabled={extracting}
              >
                {extracting ? (
                  <View style={styles.autoFillRow}>
                    <ActivityIndicator color="#208AEF" />
                    <Text style={styles.autoFillText}>Reading the document...</Text>
                  </View>
                ) : (
                  <Text style={styles.autoFillText}>Auto-fill from photo (AI)</Text>
                )}
              </Pressable>
            </View>
          ) : (
            <Pressable style={styles.photoEmpty} onPress={() => setCameraOpen(true)}>
              <Text style={styles.photoEmptyText}>Tap to scan with the camera</Text>
            </Pressable>
          )}
        </View>

        <AppInput
          label="Title"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. My driving license"
          maxLength={60}
        />

        <View style={styles.group}>
          <Text style={styles.label}>Type</Text>
          <View style={styles.chips}>
            {DOCUMENT_TYPES.map((t) => (
              <Pressable
                key={t.value}
                onPress={() => setType(t.value)}
                style={[styles.chip, type === t.value && styles.chipActive]}
              >
                <Text style={[styles.chipText, type === t.value && styles.chipTextActive]}>
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <DateField label="Expiry date" value={expiry} onChange={setExpiry} />

        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.label}>Add to calendar</Text>
            <Text style={styles.hint}>
              Adds an all-day event on the expiry date to your phone calendar.
            </Text>
          </View>
          <Switch value={addToCalendar} onValueChange={setAddToCalendar} />
        </View>

        <AppInput
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Document number, where to renew..."
          multiline
          numberOfLines={3}
          style={styles.notes}
          maxLength={300}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <AppButton
          title={isEdit ? "Save changes" : "Add document"}
          onPress={handleSave}
          loading={saving}
        />
        {isEdit && <AppButton title="Delete document" onPress={handleDelete} variant="danger" />}
      </ScrollView>

      <CameraModal
        visible={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCapture}
      />
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#F3F4F6" },
  container: { padding: 20, gap: 18 },
  cancel: { color: "#208AEF", fontSize: 16 },
  group: { gap: 8 },
  label: { fontSize: 14, fontWeight: "600", color: "#374151" },
  hint: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  switchText: { flex: 1 },
  photoBox: { gap: 10 },
  photo: { width: "100%", height: 200, borderRadius: 12, backgroundColor: "#E5E7EB" },
  photoActions: { flexDirection: "row", gap: 24 },
  photoAction: { color: "#208AEF", fontSize: 15, fontWeight: "600" },
  remove: { color: "#DC2626" },
  autoFill: {
    borderWidth: 1.5,
    borderColor: "#208AEF",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#EFF6FF"
  },
  autoFillBusy: { opacity: 0.8 },
  autoFillRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  autoFillText: { color: "#208AEF", fontSize: 15, fontWeight: "600" },
  photoEmpty: {
    height: 120,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#9CA3AF",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF"
  },
  photoEmptyText: { color: "#6B7280", fontSize: 15 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB"
  },
  chipActive: { backgroundColor: "#208AEF", borderColor: "#208AEF" },
  chipText: { fontSize: 14, color: "#374151" },
  chipTextActive: { color: "#FFFFFF", fontWeight: "600" },
  notes: { minHeight: 80, textAlignVertical: "top" },
  error: { color: "#DC2626", fontSize: 14 }
})