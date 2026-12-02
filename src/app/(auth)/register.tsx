import { Link } from "expo-router"
import { Text, View } from "react-native"

export default function Register() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 12 }}>
      <Text style={{ fontSize: 22, fontWeight: "600" }}>Register</Text>
      <Link href="/login">Already have an account?</Link>
    </View>
  )
}