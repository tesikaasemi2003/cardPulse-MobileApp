import DocumentCard from "@/components/DocumentCard"
import { useDocuments } from "@/context/DocumentsContext"
import { DocItem } from "@/types/document"
import { getExpiryStatus } from "@/utils/dates"
import MaterialIcons from "@react-native-vector-icons/material-icons"
import { useRouter } from "expo-router"
import { useCallback, useMemo } from "react"
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native"

export default function Documents() {
  const router = useRouter()
  const { documents, loading, error, removeDocument } = useDocuments()

  const attentionCount = useMemo(
    () => documents.filter((d) => getExpiryStatus(d.expiryDate) !== "ok").length,
    [documents]
  )

  const openEdit = useCallback(
    (id: string) => router.push({ pathname: "/document/form", params: { id } }),
    [router]
  )

  const confirmDelete = useCallback(
    (doc: DocItem) => {
      Alert.alert("Delete document", `Delete "${doc.title}"? This cannot be undone.`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            removeDocument(doc.id).catch(() =>
              Alert.alert("Error", "Couldn't delete the document. Please try again.")
            )
        }
      ])
    },
    [removeDocument]
  )

  const renderItem = useCallback(
    ({ item }: { item: DocItem }) => (
      <DocumentCard doc={item} onPress={openEdit} onDelete={confirmDelete} />
    ),
    [openEdit, confirmDelete]
  )

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#208AEF" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {documents.length > 0 && (
        <Text style={styles.summary}>
          {documents.length} document{documents.length === 1 ? "" : "s"}
          {attentionCount > 0 ? ` · ${attentionCount} need attention` : ""}
        </Text>
      )}

      <FlatList
        data={documents}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialIcons name="description" size={56} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No documents yet</Text>
            <Text style={styles.emptyText}>
              Tap the + button to add your first license, passport or insurance.
            </Text>
          </View>
        }
      />

      <Pressable style={styles.fab} onPress={() => router.push("/document/form")}>
        <MaterialIcons name="add" size={30} color="#FFFFFF" />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: 16, gap: 12, paddingBottom: 100, flexGrow: 1 },
  summary: { paddingHorizontal: 16, paddingTop: 12, color: "#6B7280", fontSize: 14 },
  error: { margin: 16, color: "#DC2626", fontSize: 14 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: "#374151" },
  emptyText: { fontSize: 14, color: "#6B7280", textAlign: "center" },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#208AEF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 }
  }
})