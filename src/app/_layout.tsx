import "@/services/notificationService"
import "@/services/firebase"
import { AuthProvider, useAuth } from "@/context/AuthContext"
import { DocumentsProvider } from "@/context/DocumentsContext"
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
      <Stack screenOptions={{ headerShown: false }}><Stack.Screen name="document/form" options={{ presentation: "modal", headerShown: true }} /></Stack>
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
      <DocumentsProvider>
        <AuthGate />
      </DocumentsProvider>
    </AuthProvider>
  )
}

const styles = StyleSheet.create({
  splash: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF"
  }
})