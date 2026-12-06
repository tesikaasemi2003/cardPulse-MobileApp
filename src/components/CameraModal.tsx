import * as ImagePicker from "expo-image-picker"
import { useEffect, useRef } from "react"
import { Alert, Linking } from "react-native"

interface Props {
  visible: boolean
  onClose: () => void
  onCapture: (uri: string) => Promise<void> | void
}

// Opens the phone's own camera screen when `visible` becomes true.
// It renders nothing itself, so there is no overlay or modal to go wrong.
export default function CameraModal({ visible, onClose, onCapture }: Props) {
  const launching = useRef(false)

  useEffect(() => {
    if (!visible || launching.current) return
    launching.current = true

    ;(async () => {
      try {
        const permission = await ImagePicker.requestCameraPermissionsAsync()
        if (!permission.granted) {
          onClose()
          Alert.alert(
            "Camera access needed",
            "Allow camera access in Settings to scan your documents.",
            [
              { text: "Cancel", style: "cancel" },
              { text: "Open Settings", onPress: () => Linking.openSettings() }
            ]
          )
          return
        }

        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          quality: 0.7
        })

        if (result.canceled) {
          onClose()
          return
        }
        await onCapture(result.assets[0].uri)
      } catch (e) {
        onClose()
        Alert.alert("Camera error", (e as Error).message)
      } finally {
        launching.current = false
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  return null
}