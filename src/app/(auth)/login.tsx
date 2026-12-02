import { Link } from "expo-router"
import { Text, View } from "react-native"

export default function Login() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 12 }}>
      <Text style={{ fontSize: 22, fontWeight: "600" }}>Login</Text>
      <Link href="/register">Create an account</Link>
    </View>
  )
}