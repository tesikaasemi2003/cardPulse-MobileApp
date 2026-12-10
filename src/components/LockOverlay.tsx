import AppButton from "@/components/AppButton"
import { useAuth } from "@/context/AuthContext"
import { useLock } from "@/context/LockContext"
import MaterialIcons from "@react-native-vector-icons/material-icons"
import { useEffect, useRef, useState } from "react"
import { AppState, Pressable, StyleSheet, Text, View } from "react-native"

// Full-screen cover shown while the vault is locked.
export default function LockOverlay() {
  const { user, logout } = useAuth()
  const { ready, enabled, locked, unlock } = useLock()
  const [appState, setAppState] = useState(AppState.currentState)
  const prompted = useRef(false)

  useEffect(() => {
    const sub = AppState.addEventListener("change", setAppState)
    return () => sub.remove()
  }, [])

  const signedIn = Boolean(user)
  const needsUnlock = signedIn && ready && enabled && locked

  // Open the system prompt automatically, but only while the app is in the foreground
  useEffect(() => {
    if (appState === "background") prompted.current = false
    if (!needsUnlock) {
      prompted.current = false
      return
    }
    if (appState !== "active" || prompted.current) return
    prompted.current = true
    unlock()
  }, [needsUnlock, appState, unlock])

  // Hide the screen until the saved setting has been read, so nothing flashes
  const covering = signedIn && (!ready || needsUnlock)
  if (!covering) return null

  return (
    <View style={styles.overlay}>
      {needsUnlock && (
        <View style={styles.content}>
          <MaterialIcons name="lock" size={64} color="#208AEF" />
          <Text style={styles.title}>CardPulse is locked</Text>
          <Text style={styles.subtitle}>Verify it is you to open your documents.</Text>
          <View style={styles.button}>
            <AppButton title="Unlock" onPress={() => unlock()} />
          </View>
          <Pressable onPress={() => logout()}>
            <Text style={styles.link}>Log out instead</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    ...(StyleSheet.absoluteFill as object),
    zIndex: 200,
    elevation: 200,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center"
  },
  content: { alignItems: "center", gap: 12, padding: 32, width: "100%" },
  title: { fontSize: 22, fontWeight: "700", color: "#111827" },
  subtitle: { fontSize: 15, color: "#6B7280", textAlign: "center" },
  button: { width: "100%", marginTop: 12 },
  link: { color: "#6B7280", fontSize: 15, marginTop: 8 }
})