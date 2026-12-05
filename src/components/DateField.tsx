import { formatDate, toISODate } from "@/utils/dates"
import DateTimePicker from "@react-native-community/datetimepicker"
import { useState } from "react"
import { Platform, Pressable, StyleSheet, Text, View } from "react-native"

interface Props {
  label: string
  value: Date
  onChange: (date: Date) => void
}

export default function DateField({ label, value, onChange }: Props) {
  const [showAndroid, setShowAndroid] = useState(false)

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>

      {Platform.OS === "ios" ? (
        // iOS shows a compact inline picker
        <View style={styles.iosRow}>
          <DateTimePicker
            value={value}
            mode="date"
            display="default"
            onChange={(_, date) => date && onChange(date)}
          />
        </View>
      ) : (
        // Android opens the picker as a dialog
        <>
          <Pressable style={styles.androidButton} onPress={() => setShowAndroid(true)}>
            <Text style={styles.androidText}>{formatDate(toISODate(value))}</Text>
          </Pressable>
          {showAndroid && (
            <DateTimePicker
              value={value}
              mode="date"
              onChange={(event, date) => {
                setShowAndroid(false)
                if (event.type === "set" && date) onChange(date)
              }}
            />
          )}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600", color: "#374151" },
  iosRow: { flexDirection: "row", alignItems: "center" },
  androidButton: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF"
  },
  androidText: { fontSize: 16, color: "#111827" }
})