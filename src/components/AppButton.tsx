import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native"

interface Props {
  title: string
  onPress: () => void
  loading?: boolean
  variant?: "primary" | "danger"
}

export default function AppButton({
  title,
  onPress,
  loading = false,
  variant = "primary"
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.button,
        variant === "danger" ? styles.danger : styles.primary,
        (pressed || loading) && styles.dimmed
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.text}>{title}</Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  primary: { backgroundColor: "#208AEF" },
  danger: { backgroundColor: "#DC2626" },
  dimmed: { opacity: 0.7 },
  text: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" }
})