import AppButton from "@/components/AppButton"
import { useAuth } from "@/context/AuthContext"
import { useLock } from "@/context/LockContext"
import { countScheduledReminders, sendTestNotification } from "@/services/notificationService"
import { useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { Alert, StyleSheet, Switch, Text, View } from "react-native"

export default function Settings() {
  const { user, logout } = useAuth()
  const { ready, enabled, setLockEnabled } = useLock()
  const [reminderCount, setReminderCount] = useState<number | null>(null)

  // Refresh the count every time this tab is opened
  useFocusEffect(
    useCallback(() => {
      countScheduledReminders()
        .then(setReminderCount)
        .catch(() => setReminderCount(null))
    }, [])
  )

  const handleToggleLock = async (value: boolean) => {
    try {
      const message = await setLockEnabled(value)
      if (message) Alert.alert("Biometric lock", message)
    } catch (e) {
      Alert.alert("Biometric lock", (e as Error).message)
    }
  }

  const handleTest = async () => {
    try {
      const ok = await sendTestNotification()
      if (ok) {
        Alert.alert("Test scheduled", "A notification will appear in about 5 seconds.")
      } else {
        Alert.alert(
          "Notifications are off",
          "Allow notifications for this app in your phone Settings."
        )
      }
    } catch (e) {
      Alert.alert("Notification error", (e as Error).message)
    }
  }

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

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Biometric lock</Text>
            <Text style={styles.hint}>
              Ask for Face ID / fingerprint every time CardPulse is opened.
            </Text>
          </View>
          <Switch value={enabled} onValueChange={handleToggleLock} disabled={!ready} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Scheduled reminders on this device</Text>
        <Text style={styles.name}>{reminderCount ?? "-"}</Text>
        <Text style={styles.hint}>
          Each document gets reminders 30, 7 and 1 day before it expires.
        </Text>
      </View>

      <AppButton title="Send a test notification" onPress={handleTest} />
      <AppButton title="Log out" onPress={confirmLogout} variant="danger" />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16, backgroundColor: "#F3F4F6" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    gap: 4
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 17, fontWeight: "700", color: "#111827" },
  label: { fontSize: 13, color: "#6B7280" },
  name: { fontSize: 20, fontWeight: "700", color: "#111827" },
  email: { fontSize: 15, color: "#374151" },
  hint: { fontSize: 13, color: "#6B7280", marginTop: 4 }
})