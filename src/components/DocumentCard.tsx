import { DocItem } from "@/types/document"
import { describeExpiry, ExpiryStatus, formatDate, getExpiryStatus } from "@/utils/dates"
import { getTypeLabel } from "@/utils/documentTypes"
import MaterialIcons from "@react-native-vector-icons/material-icons"
import { memo } from "react"
import { Image, Pressable, StyleSheet, Text, View } from "react-native"

const STATUS_COLORS: Record<ExpiryStatus, { bg: string; fg: string }> = {
  expired: { bg: "#FEE2E2", fg: "#DC2626" },
  soon: { bg: "#FEF3C7", fg: "#B45309" },
  ok: { bg: "#DCFCE7", fg: "#15803D" }
}

interface Props {
  doc: DocItem
  onPress: (id: string) => void
  onDelete: (doc: DocItem) => void
}

// memo: a card only re-renders when its own document changes
function DocumentCard({ doc, onPress, onDelete }: Props) {
  const status = getExpiryStatus(doc.expiryDate)
  const colors = STATUS_COLORS[status]

  return (
    <Pressable
      onPress={() => onPress(doc.id)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {doc.photoUri ? (
        <Image source={{ uri: doc.photoUri }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbEmpty]}>
          <MaterialIcons name="description" size={28} color="#9CA3AF" />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {doc.title}
        </Text>
        <Text style={styles.type}>{getTypeLabel(doc.type)}</Text>
        <Text style={styles.date}>{formatDate(doc.expiryDate)}</Text>
        <View style={[styles.badge, { backgroundColor: colors.bg }]}>
          <Text style={[styles.badgeText, { color: colors.fg }]}>
            {describeExpiry(doc.expiryDate)}
          </Text>
        </View>
      </View>
      <Pressable onPress={() => onDelete(doc)} hitSlop={12} style={styles.delete}>
        <MaterialIcons name="delete" size={24} color="#9CA3AF" />
      </Pressable>
    </Pressable>
  )
}

export default memo(DocumentCard)

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14
  },
  pressed: { opacity: 0.8 },
  thumb: { width: 64, height: 64, borderRadius: 10 },
  thumbEmpty: {
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center"
  },
  info: { flex: 1, gap: 4 },
  title: { fontSize: 17, fontWeight: "700", color: "#111827" },
  type: { fontSize: 13, color: "#6B7280" },
  date: { fontSize: 14, color: "#374151" },
  badge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4
  },
  badgeText: { fontSize: 12, fontWeight: "600" },
  delete: { padding: 4 }
})