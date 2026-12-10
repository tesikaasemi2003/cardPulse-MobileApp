import "@/services/firebase"
import "@/services/notificationService"
import LockOverlay from "@/components/LockOverlay"
import { AuthProvider, useAuth } from "@/context/AuthContext"
import { DocumentsProvider } from "@/context/DocumentsContext"
import { LockProvider } from "@/context/LockContext"
import { Stack, useRouter, useSegments } from "expo-router"
import { useEffect } from "react"
import { ActivityIndicator, StyleSheet, View } from "react-native"

function AuthGate() {
  const { user, initializing } = useAuth()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (initializing) return
    const inAuthGroup = segments[0] === "(auth)"

    if (!user && !inAuthGroup) {
      router.replace("/login")
    } else if (user && inAuthGroup) {
      router.replace("/")
    }
  }, [user, initializing, segments, router])

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        {/* A normal pushed screen (not a native modal) so the lock overlay always covers it */}
        <Stack.Screen name="document/form" options={{ headerShown: true }} />
      </Stack>
      <LockOverlay />
      {initializing && (
        <View style={styles.splash}>
          <ActivityIndicator size="large" color="#208AEF" />
        </View>
      )}
    </>
  )
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <LockProvider>
        <DocumentsProvider>
          <AuthGate />
        </DocumentsProvider>
      </LockProvider>
    </AuthProvider>
  )
}

const styles = StyleSheet.create({
  splash: {
    ...(StyleSheet.absoluteFill as object),
    zIndex: 300,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF"
  }
})