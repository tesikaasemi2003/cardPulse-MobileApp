import AppButton from "@/components/AppButton"
import { useAuth } from "@/context/AuthContext"
import { Alert, StyleSheet, Text, View } from "react-native"

export default function Settings() {
  const { user, logout } = useAuth()

  const confirmLogout = () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => logout() }
    ])
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Signed in as</Text>
        <Text style={styles.name}>{user?.displayName ?? "CardPulse user"}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>
      <AppButton title="Log out" onPress={confirmLogout} variant="danger" />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 24, backgroundColor: "#F3F4F6" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    gap: 4
  },
  label: { fontSize: 13, color: "#6B7280" },
  name: { fontSize: 20, fontWeight: "700", color: "#111827" },
  email: { fontSize: 15, color: "#374151" }
})